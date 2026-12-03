// Conteúdo inicial dos cursos. As descrições e faixas etárias são sugestões:
// ajuste aqui e rode `npm run db:init` para atualizar o banco.
export const COURSES = [
  {
    slug: 'robotica-educacional',
    name: 'Robótica Educacional',
    category: 'robotica',
    short_description: 'O primeiro contato com robôs: montar, programar com blocos e ver a ideia ganhar vida.',
    description:
      'Com kits de montagem coloridos e programação em blocos, a criança constrói pequenos robôs e máquinas enquanto aprende noções de sequência, causa e efeito e trabalho em equipe. As aulas são lúdicas e cada encontro termina com um projeto funcionando.',
    age_min: 6,
    age_max: 8,
    duration_minutes: 60,
    topics: ['Montagem com peças de encaixe', 'Programação em blocos', 'Sensores e motores', 'Lógica e sequência', 'Trabalho em equipe'],
    icon: 'bi-robot',
    color: '#F1CB0B',
    sort_order: 1,
  },
  {
    slug: 'robotica-starter',
    name: 'Robótica Starter',
    category: 'robotica',
    short_description: 'Robôs que andam, desviam e reagem ao ambiente, programados pelos próprios alunos.',
    description:
      'O aluno monta robôs móveis e programa comportamentos com sensores de distância, cor e toque. É o passo seguinte para quem já brinca de montar e quer entender como as máquinas tomam decisões, com desafios em pista e pequenas competições.',
    age_min: 8,
    age_max: 10,
    duration_minutes: 60,
    topics: ['Robôs móveis', 'Sensores de distância, cor e toque', 'Condições e repetições', 'Desafios em pista', 'Resolução de problemas'],
    icon: 'bi-joystick',
    color: '#93C93D',
    sort_order: 2,
  },
  {
    slug: 'robotica-criativa',
    name: 'Robótica Criativa',
    category: 'robotica',
    short_description: 'Invenções com sucata, LEDs e motores: tecnologia e arte no mesmo projeto.',
    description:
      'Os alunos criam brinquedos, maquetes e esculturas que se movem e acendem, combinando materiais recicláveis com componentes eletrônicos e placas programáveis. O foco é a criatividade, o design e o pensamento maker.',
    age_min: 9,
    age_max: 12,
    duration_minutes: 60,
    topics: ['Cultura maker', 'Reaproveitamento de materiais', 'LEDs, motores e servos', 'Placas programáveis', 'Design de protótipos'],
    icon: 'bi-lightbulb',
    color: '#3EA9CE',
    sort_order: 3,
  },
  {
    slug: 'robotica-arduino',
    name: 'Robótica Arduino',
    category: 'robotica',
    short_description: 'Eletrônica e programação de verdade com Arduino, do LED piscando ao carrinho autônomo.',
    description:
      'Introdução à eletrônica e à programação em C/C++ com a plataforma Arduino. O aluno monta circuitos em protoboard, lê sensores, controla motores e desenvolve projetos completos, como carrinhos autônomos e sistemas de automação.',
    age_min: 12,
    age_max: 17,
    duration_minutes: 90,
    topics: ['Circuitos e protoboard', 'Programação em C/C++', 'Sensores e atuadores', 'Comunicação Bluetooth', 'Projetos de automação'],
    icon: 'bi-cpu',
    color: '#BF2131',
    sort_order: 4,
  },
  {
    slug: 'games-2d',
    name: 'Desenvolvimento de Games 2D',
    category: 'games',
    short_description: 'Crie seu primeiro jogo de plataforma com personagens, fases e pontuação.',
    description:
      'Usando ferramentas visuais de criação de jogos, o aluno desenha personagens, monta cenários e programa regras, pontuação e inimigos. Ao final de cada módulo, ele tem um jogo 2D jogável para mostrar aos amigos e à família.',
    age_min: 8,
    age_max: 12,
    duration_minutes: 60,
    topics: ['Lógica de programação', 'Personagens e animações', 'Física e colisões', 'Fases e pontuação', 'Game design'],
    icon: 'bi-controller',
    color: '#93C93D',
    sort_order: 5,
  },
  {
    slug: 'games-python',
    name: 'Desenvolvimento de Games - Python',
    category: 'games',
    short_description: 'Aprenda Python, uma linguagem usada no mercado, criando jogos clássicos.',
    description:
      'O aluno aprende a programar em Python escrevendo código de verdade e recriando mecânicas de jogos clássicos com a biblioteca Pygame. É uma ótima ponte entre a programação visual e o desenvolvimento de software profissional.',
    age_min: 11,
    age_max: 15,
    duration_minutes: 90,
    topics: ['Fundamentos de Python', 'Variáveis, laços e funções', 'Pygame', 'Eventos e animação', 'Organização de código'],
    icon: 'bi-filetype-py',
    color: '#3EA9CE',
    sort_order: 6,
  },
  {
    slug: 'games-3d',
    name: 'Desenvolvimento de Games 3D',
    category: 'games',
    short_description: 'Mundos 3D, câmeras e física: desenvolva jogos com uma engine profissional.',
    description:
      'Com uma engine de jogos profissional, o aluno modela cenários 3D, configura câmeras, luzes e física e programa a jogabilidade. O curso apresenta o fluxo de trabalho usado pelos estúdios de games e estimula a criação de um portfólio.',
    age_min: 13,
    age_max: 17,
    duration_minutes: 90,
    topics: ['Engine de jogos 3D', 'Cenários, luzes e câmeras', 'Física e colisões', 'Programação de jogabilidade', 'Publicação e portfólio'],
    icon: 'bi-box',
    color: '#BF2131',
    sort_order: 7,
  },
];

// Horários iniciais de exemplo (weekday: 0 = domingo ... 6 = sábado)
export const SAMPLE_SCHEDULES = {
  'robotica-educacional': [
    { weekday: 3, start: '14:00', end: '15:00', capacity: 6 },
    { weekday: 6, start: '09:00', end: '10:00', capacity: 8 },
  ],
  'robotica-starter': [
    { weekday: 2, start: '15:00', end: '16:00', capacity: 6 },
    { weekday: 6, start: '10:30', end: '11:30', capacity: 8 },
  ],
  'robotica-criativa': [
    { weekday: 4, start: '15:00', end: '16:00', capacity: 6 },
    { weekday: 6, start: '14:00', end: '15:00', capacity: 6 },
  ],
  'robotica-arduino': [
    { weekday: 1, start: '17:00', end: '18:30', capacity: 5 },
    { weekday: 6, start: '15:30', end: '17:00', capacity: 6 },
  ],
  'games-2d': [
    { weekday: 2, start: '14:00', end: '15:00', capacity: 8 },
    { weekday: 5, start: '15:00', end: '16:00', capacity: 8 },
  ],
  'games-python': [
    { weekday: 3, start: '16:00', end: '17:30', capacity: 6 },
    { weekday: 6, start: '09:00', end: '10:30', capacity: 6 },
  ],
  'games-3d': [
    { weekday: 4, start: '17:00', end: '18:30', capacity: 5 },
    { weekday: 6, start: '10:30', end: '12:00', capacity: 5 },
  ],
};
