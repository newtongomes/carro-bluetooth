# 🚗 Carro Arduino com controle por Bluetooth

Este projeto tem duas partes:

- **`index.html`** (cópia na raiz para o GitHub Pages) e **`app/index.html`**: o app de controle. É uma página web, então não precisa instalar nada. Abra no Chrome (Android ou PC) ou no Edge.
- **`arduino/carro_bluetooth/carro_bluetooth.ino`**: o código que vai no Arduino do carro.

## Funcionalidades do app

| Recurso | Como usar |
|---|---|
| Direcional com 8 direções | Segure para andar e solte para parar |
| Joystick analógico | A distância do centro define a velocidade |
| Controle por inclinação | Usa o acelerômetro do celular |
| Teclado (PC) | Setas ou WASD, **Espaço** para parar e **H** para a buzina |
| Velocidade | Controle deslizante de 0 a 100% |
| Farol, lanterna, pisca-alerta | Botões que ligam e desligam |
| Buzina | Toca enquanto você segura o botão |
| Extra | Move um servo, que pode levantar uma caçamba, um braço etc. |
| Modo autônomo | O carro anda sozinho e desvia de obstáculos com o sensor ultrassônico |
| Telemetria | Mostra a distância até o obstáculo e a tensão da bateria |
| Segurança | O app reenvia o comando a cada 150 ms. Se o carro ficar 500 ms sem receber nada, ele para sozinho. O carro também para quando você troca de aba ou de app |

## Qual módulo Bluetooth usar?

| Módulo | Celular Android | PC (Windows/Mac/Linux) | iPhone |
|---|---|---|---|
| **HM-10 / JDY-08 / ESP32 (BLE)** | ✅ Chrome | ✅ Chrome/Edge | ✅ com o app *Bluefy* |
| **HC-05 / HC-06 (clássico)** | ❌ | ✅ Chrome/Edge: pareie antes e escolha a porta COM | ❌ |

**Recomendação:** use o **HM-10**. Ele funciona no celular sem precisar instalar nada.

> A conexão Bluetooth do navegador só funciona em **https://** ou em um arquivo local. Para usar no celular, publique a pasta `app/` no GitHub Pages ou no Netlify (os dois são gratuitos), ou copie o `index.html` para o celular e abra no Chrome.

## Ligações (Arduino Uno/Nano + L298N)

| Componente | Pino do componente | Pino do Arduino |
|---|---|---|
| Bluetooth | TX | D2 |
| Bluetooth | RX | D3 **(passe por um divisor de tensão: 1kΩ + 2kΩ)** |
| Bluetooth | VCC / GND | 5V / GND |
| L298N | ENA / IN1 / IN2 (motor esquerdo) | D5 / D4 / D7 |
| L298N | ENB / IN3 / IN4 (motor direito) | D6 / D8 / D9 |
| HC-SR04 | TRIG / ECHO | A0 / A1 |
| LED seta esquerda / direita (com resistor de 220Ω) | | A2 / A3 |
| Bateria (divisor 10k/10k) | ponto médio do divisor | A4 |
| Servo | sinal | D10 |
| Buzzer | + | D11 |
| LED farol / lanterna (com resistor de 220Ω) | | D12 / D13 |

- Tire os jumpers de ENA e ENB do L298N para conseguir controlar a velocidade.
- O GND da bateria dos motores precisa estar ligado ao GND do Arduino.
- Se o carro andar para trás quando você mandar ir para frente, inverta os fios do motor no L298N.
- Se ele virar para o lado errado, troque os fios entre o motor esquerdo e o direito.

## Passo a passo

1. Abra o `.ino` na Arduino IDE e carregue no Arduino. **Tire o fio do Bluetooth do D2 e do D3 só se o upload falhar.**
2. Ligue o carro. O LED do módulo Bluetooth deve começar a piscar.
3. Abra o `app/index.html` no Chrome, escolha o tipo de módulo e toque em **Conectar**.
4. Escolha o módulo na lista. O nome costuma ser `HC-05`, `HMSoft`, `BT05` ou `JDY-…`.

Sem o carro, dá para testar pelo **Monitor Serial** da IDE (9600 baud): digite `F`, `S`, `W` e assim por diante.

## Protocolo

Cada comando é **1 caractere**, então dá para controlar o carro por qualquer terminal Bluetooth.

```
Movimento : F frente | B ré | L esquerda | R direita | S parar
            G frente-esq | I frente-dir | H ré-esq | J ré-dir
Velocidade: '0'..'9' = 0..90%   'q' = 100%
Recursos  : W/w farol   U/u lanterna   V/v buzina   X/x pisca-alerta
            Y/y extra (servo)   A/a modo autônomo   (maiúscula = liga, minúscula = desliga)
Carro → app: "D:23\n" (distância em cm, -1 = sem leitura)   "V:7.40\n" (bateria)
```

### Como adicionar um recurso novo

1. **App:** crie um botão com `data-toggle="nome"` e inclua `nome: 'K'` em `TOGGLE_CMDS`.
2. **Arduino:** adicione `case 'K':` e `case 'k':` na função `processar()`.
