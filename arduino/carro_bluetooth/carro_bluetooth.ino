/*
 * Carro Arduino controlado por Bluetooth
 * Compatível com o app em app/index.html
 *
 * Placa: Arduino Uno / Nano
 * Módulo Bluetooth: HC-05, HC-06 (clássico) ou HM-10 / JDY-08 (BLE) a 9600 baud
 * Driver de motor: L298N (ou L293D / TB6612 com a mesma lógica)
 *
 * PROTOCOLO (1 caractere por comando)
 *   F frente | B ré | L esquerda | R direita | S parar
 *   G frente-esq | I frente-dir | H ré-esq | J ré-dir
 *   '0'..'9' velocidade 0..90%  | 'q' 100%
 *   W/w farol | U/u lanterna | V/v buzina | X/x pisca-alerta
 *   Y/y extra (servo) | A/a modo autônomo
 * TELEMETRIA enviada ao app: "D:<cm>\n" e "V:<volts>\n"
 */

#include <SoftwareSerial.h>
#include <Servo.h>

// ---------------- Pinos ----------------
const uint8_t BT_RX = 2;     // ligar no TX do módulo
const uint8_t BT_TX = 3;     // ligar no RX do módulo (usar divisor 5V->3.3V!)

const uint8_t ENA = 5;       // PWM motor esquerdo
const uint8_t IN1 = 4;
const uint8_t IN2 = 7;
const uint8_t ENB = 6;       // PWM motor direito
const uint8_t IN3 = 8;
const uint8_t IN4 = 9;

const uint8_t TRIG = A0;     // HC-SR04
const uint8_t ECHO = A1;
const uint8_t SETA_ESQ = A2; // LED seta esquerda (pisca-alerta)
const uint8_t SETA_DIR = A3; // LED seta direita
const uint8_t BATERIA = A4;  // divisor 10k/10k da bateria (máx. 10V)

const uint8_t SERVO_PIN = 10;
const uint8_t BUZZER = 11;
const uint8_t FAROL = 12;
const uint8_t LANTERNA = 13;

// ---------------- Ajustes ----------------
const unsigned long FAILSAFE_MS   = 500;  // para se não receber comando nesse tempo
const unsigned long TELEMETRIA_MS = 300;
const float DIVISOR_BATERIA = 2.0;        // (R1+R2)/R2
const int DIST_OBSTACULO = 25;            // cm (modo autônomo)
const float FATOR_CURVA = 0.35;           // roda interna nas diagonais

SoftwareSerial bt(BT_RX, BT_TX);
Servo servoExtra;

uint8_t velocidade = 153;    // 0..255 (60%)
char movimento = 'S';
bool pisca = false, buzina = false, autonomo = false;
unsigned long ultimoCmd = 0, ultimaTelemetria = 0, ultimaLeitura = 0, ultimoPisca = 0;
bool estadoPisca = false;
int distancia = 999;

// Máquina de estados do modo autônomo
enum EstadoAuto { AUTO_FRENTE, AUTO_RE, AUTO_GIRA };
EstadoAuto estadoAuto = AUTO_FRENTE;
unsigned long inicioEstado = 0;

// ---------------- Motores ----------------
void motorEsq(int v) {               // v: -255..255
  digitalWrite(IN1, v > 0);
  digitalWrite(IN2, v < 0);
  analogWrite(ENA, abs(v));
}
void motorDir(int v) {
  digitalWrite(IN3, v > 0);
  digitalWrite(IN4, v < 0);
  analogWrite(ENB, abs(v));
}

void mover(char c) {
  int v = velocidade;
  int vc = v * FATOR_CURVA;
  switch (c) {
    case 'F': motorEsq(v);   motorDir(v);   break;
    case 'B': motorEsq(-v);  motorDir(-v);  break;
    case 'L': motorEsq(-v);  motorDir(v);   break;  // gira no próprio eixo
    case 'R': motorEsq(v);   motorDir(-v);  break;
    case 'G': motorEsq(vc);  motorDir(v);   break;
    case 'I': motorEsq(v);   motorDir(vc);  break;
    case 'H': motorEsq(-vc); motorDir(-v);  break;
    case 'J': motorEsq(-v);  motorDir(-vc); break;
    default:  motorEsq(0);   motorDir(0);   c = 'S';
  }
  movimento = c;
}

// ---------------- Sensores ----------------
int lerDistancia() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long t = pulseIn(ECHO, HIGH, 25000UL);  // ~4 m
  if (t == 0) return 999;                          // sem eco / sem sensor
  return t / 58;
}

float lerBateria() {
  return analogRead(BATERIA) * (5.0 / 1023.0) * DIVISOR_BATERIA;
}

// ---------------- Comandos ----------------
void processar(char c) {
  if (c == '\r' || c == '\n' || c == ' ') return;
  ultimoCmd = millis();

  if (c >= '0' && c <= '9') { velocidade = map(c - '0', 0, 10, 0, 255); if (!autonomo) mover(movimento); return; }
  if (c == 'q')             { velocidade = 255; if (!autonomo) mover(movimento); return; }

  switch (c) {
    case 'F': case 'B': case 'L': case 'R': case 'S':
    case 'G': case 'I': case 'H': case 'J':
      if (!autonomo) mover(c);
      break;
    case 'W': digitalWrite(FAROL, HIGH);    break;
    case 'w': digitalWrite(FAROL, LOW);     break;
    case 'U': digitalWrite(LANTERNA, HIGH); break;
    case 'u': digitalWrite(LANTERNA, LOW);  break;
    case 'V': buzina = true;  tone(BUZZER, 440); break;
    case 'v': buzina = false; noTone(BUZZER);    break;
    case 'X': pisca = true;  break;
    case 'x': pisca = false; digitalWrite(SETA_ESQ, LOW); digitalWrite(SETA_DIR, LOW); break;
    case 'Y': servoExtra.write(180); break;   // ex.: levantar braço / caçamba
    case 'y': servoExtra.write(0);   break;
    case 'A': autonomo = true; estadoAuto = AUTO_FRENTE; inicioEstado = millis(); break;
    case 'a': autonomo = false; mover('S'); break;
  }
}

// ---------------- Modo autônomo (desvio de obstáculos) ----------------
void rodarAutonomo() {
  unsigned long agora = millis();
  switch (estadoAuto) {
    case AUTO_FRENTE:
      if (distancia < DIST_OBSTACULO) {
        mover('B'); estadoAuto = AUTO_RE; inicioEstado = agora;
      } else {
        mover('F');
      }
      break;
    case AUTO_RE:
      if (agora - inicioEstado > 350) {
        mover(random(2) ? 'L' : 'R'); estadoAuto = AUTO_GIRA; inicioEstado = agora;
      }
      break;
    case AUTO_GIRA:
      if (agora - inicioEstado > 400) { estadoAuto = AUTO_FRENTE; }
      break;
  }
}

// ---------------- Setup / Loop ----------------
void setup() {
  uint8_t saidas[] = { ENA, IN1, IN2, ENB, IN3, IN4, TRIG, SETA_ESQ, SETA_DIR, BUZZER, FAROL, LANTERNA };
  for (uint8_t p : saidas) pinMode(p, OUTPUT);
  pinMode(ECHO, INPUT);

  servoExtra.attach(SERVO_PIN);
  servoExtra.write(0);

  Serial.begin(9600);   // USB (testes pelo Monitor Serial)
  bt.begin(9600);       // HC-05/HC-06/HM-10 vêm de fábrica em 9600
  randomSeed(analogRead(A5));
  mover('S');
  Serial.println(F("Carro pronto."));
}

void loop() {
  while (bt.available())     processar(bt.read());
  while (Serial.available()) processar(Serial.read());

  unsigned long agora = millis();

  // Failsafe: perdeu sinal → para (o app reenvia o movimento a cada 150 ms)
  if (!autonomo && movimento != 'S' && agora - ultimoCmd > FAILSAFE_MS) {
    mover('S');
  }

  // Pisca-alerta
  if (pisca && agora - ultimoPisca > 400) {
    ultimoPisca = agora;
    estadoPisca = !estadoPisca;
    digitalWrite(SETA_ESQ, estadoPisca);
    digitalWrite(SETA_DIR, estadoPisca);
  }

  // Leitura do sensor (mais rápida no modo autônomo)
  if (agora - ultimaLeitura > (autonomo ? 60UL : TELEMETRIA_MS)) {
    ultimaLeitura = agora;
    distancia = lerDistancia();
  }

  // Telemetria para o app
  if (agora - ultimaTelemetria > TELEMETRIA_MS) {
    ultimaTelemetria = agora;
    bt.print(F("D:")); bt.println(distancia >= 999 ? -1 : distancia);
    bt.print(F("V:")); bt.println(lerBateria(), 2);
  }

  if (autonomo) rodarAutonomo();
}
