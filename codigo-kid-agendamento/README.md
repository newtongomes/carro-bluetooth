# Código Kid Fortaleza: agendamento de aulas experimentais

Aplicação web para pais e alunos agendarem aulas experimentais dos cursos de **Robótica** e **Desenvolvimento de Games**. Inclui um painel administrativo para a equipe da escola.

| Parte | Tecnologia |
|---|---|
| Site público e painel | React 19 + Vite, Bootstrap 5 com AdminLTE 4 (tema na paleta da escola), Chart.js |
| API | Node.js + Express |
| Banco de dados | PostgreSQL |
| E-mails | Nodemailer (SMTP), com convite de calendário `.ics` anexado |

![Página inicial](docs/screenshots/home.png)

## Funcionalidades

### Site público

- **Página inicial**: mostra os dois grupos de cursos. Cada curso tem os botões **Agendar uma aula experimental** e **Ver mais detalhes**.
- **Página do curso**: descrição, conteúdo, faixa etária, duração, tabela de horários semanais e as próximas datas com vagas. Clicar em uma data já abre o agendamento.
- **Fluxo de agendamento** em 4 etapas:
  1. Escolha entre os 7 cursos.
  2. Calendário interativo. Só os dias com vagas podem ser clicados, e cada um mostra quantas vagas restam. Dias lotados e feriados ficam bloqueados.
  3. Formulário em pop-up: nome completo do aluno, nome do responsável, e-mail e WhatsApp (com máscara).
  4. Tela de sucesso com o código do agendamento, um link para adicionar à Google Agenda e um link para o WhatsApp.
- **E-mail automático de confirmação** com todos os detalhes e um arquivo `.ics` que adiciona a aula à agenda, com alarme um dia antes.
- Layout responsivo para celular.

| Calendário | Confirmação |
|---|---|
| ![Agendamento](docs/screenshots/agendamento.png) | ![Confirmação](docs/screenshots/confirmacao.png) |

### Painel administrativo (`/admin`)

- **Login** com e-mail e senha. A sessão usa um token que expira em 12 h, e há limite de tentativas. Cada usuário pode alterar a própria senha.
- **Dashboard**: totais de agendamentos (ativos, pendentes, confirmados e cancelados), gráfico por curso (com opção de ver como tabela), gráfico de novos agendamentos nos últimos 30 dias, lista dos agendamentos recentes e aulas dos próximos 7 dias.
- **Agendamentos**: tabela completa com busca (nome, e-mail, telefone ou código), filtros por curso, status e período, ordenação e paginação. Os filtros ficam na URL, então dá para salvar ou compartilhar uma busca. As ações rápidas de cada linha são:
  - **Confirmar**: muda o status para confirmado e, se marcado, avisa o responsável por e-mail.
  - **Lembrete**: reenvia um e-mail com os detalhes da aula e conta quantos lembretes já foram enviados.
  - **WhatsApp**: abre o WhatsApp Web com uma mensagem de lembrete pronta.
  - **Cancelar**: muda o status para cancelado, libera a vaga e, se marcado, avisa por e-mail. Um agendamento cancelado pode ser reaberto.
- **Horários**:
  - Adicionar, editar (curso, dia da semana, horário e capacidade) e remover horários semanais.
  - Pausar um horário sem apagá-lo.
  - O sistema impede horários sobrepostos no mesmo curso.
  - Antes de remover um horário, o painel avisa quantos agendamentos futuros ele tem. Remover um horário não apaga os agendamentos já feitos.
  - **Datas sem aula** (feriados e recesso) bloqueiam todos os horários do dia.

| Dashboard | Horários |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Horários](docs/screenshots/horarios.png) |

### Regras de agendamento

- O agendamento abre a partir de amanhã (`MIN_DAYS_AHEAD`) e vai até 60 dias à frente (`MAX_DAYS_AHEAD`), no fuso de Fortaleza.
- A capacidade é respeitada mesmo quando várias pessoas tentam pegar a última vaga ao mesmo tempo. Isso é garantido por uma trava no banco de dados e coberto por teste.
- O mesmo aluno não pode ser agendado duas vezes no mesmo horário.
- Agendamentos cancelados liberam a vaga.

## Como rodar em desenvolvimento

Requisitos: Node.js 20 ou mais recente e PostgreSQL 14 ou mais recente.

1. Crie o banco de dados:

   ```bash
   createdb codigokid
   ```

2. Configure a API:

   ```bash
   cp backend/.env.example backend/.env
   ```

   Edite `backend/.env` com a `DATABASE_URL`, os dados da escola e o SMTP.

3. Instale as dependências:

   ```bash
   npm run install:all
   ```

4. Em um terminal, rode a API (porta 3001):

   ```bash
   npm run dev:api
   ```

5. Em outro terminal, rode o site (porta 5173):

   ```bash
   npm run dev:web
   ```

Acesse http://localhost:5173 para o site e http://localhost:5173/admin para o painel.

Na primeira execução, a API faz o seguinte:

- cria as tabelas;
- cadastra os 7 cursos e alguns **horários de exemplo**, que você pode ajustar ou apagar no painel;
- cria o usuário administrador definido em `ADMIN_EMAIL` e `ADMIN_PASSWORD`. O padrão é `admin@codigokid.com.br` / `codigokid123`. **Troque essa senha no primeiro acesso.**

Para criar outros usuários da equipe:

```bash
npm --prefix backend run create-user -- "Nome da Pessoa" pessoa@codigokid.com.br senhaSegura123
```

### E-mails

Preencha `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` e `SMTP_PASS` no `.env`. Funciona com Gmail/Google Workspace (com senha de app), Brevo, SendGrid, Amazon SES e outros.

Sem SMTP configurado, nada é enviado: cada e-mail é salvo como HTML em `backend/outbox/` para você conferir o conteúdo.

![E-mail de confirmação](docs/screenshots/email.png)

### Testes

```bash
npm test
```

Os testes de integração da API usam um banco separado:

```bash
createdb codigokid_test
```

Se ele não estiver em `postgres://postgres:postgres@localhost:5432/codigokid_test`, defina `TEST_DATABASE_URL`.

## Como publicar (produção)

Em produção, a API também entrega o site compilado, então basta um único serviço e o banco.

### Com Docker

1. Crie o arquivo de configuração:

   ```bash
   cp backend/.env.example backend/.env
   ```

   Edite o arquivo: defina `JWT_SECRET` (gere com `openssl rand -hex 32`), configure o SMTP e mude `PUBLIC_SITE_URL` e `CORS_ORIGIN` para o domínio do site.

2. Suba os serviços:

   ```bash
   DB_PASSWORD=uma-senha-forte docker compose up -d --build
   ```

O site fica disponível na porta 3001. Coloque um proxy com HTTPS na frente (Nginx, Caddy ou o do seu provedor).

### Sem Docker

```bash
npm run install:all
```

```bash
npm run build
```

```bash
NODE_ENV=production npm start
```

## Personalização

- **Logomarca**: não encontramos a logomarca oficial da Código Kid na internet, então o projeto usa uma logo provisória nas cores da escola. Para trocar, substitua os arquivos abaixo mantendo os mesmos nomes:
  - `frontend/public/logo.svg`: logo horizontal, usada no topo do site e no login.
  - `frontend/public/logo-mark.svg`: símbolo quadrado, usado no ícone da aba, no rodapé e no painel.

  Se a logo oficial for PNG, troque também as referências `.svg` por `.png` em `PublicLayout.jsx`, `Login.jsx`, `AdminLayout.jsx` e `index.html`.
- **Textos dos cursos** (descrição, faixa etária, duração, tópicos e cor): edite `backend/src/data/courses.js` e reinicie a API. O conteúdo é sincronizado com o banco ao iniciar. As faixas etárias e descrições atuais são sugestões e devem ser revisadas pela escola.
- **Cores**: estão em `frontend/src/styles/theme.scss`. Principais: `#F1CB0B` e `#848484`. Auxiliares: `#BF2131`, `#93C93D` e `#3EA9CE`.
- **Dados da escola** (endereço, telefone, WhatsApp e e-mail): variáveis `SCHOOL_*` no `.env`. Eles aparecem no rodapé do site e nos e-mails.

## Estrutura

```
codigo-kid-agendamento/
├── backend/
│   ├── src/
│   │   ├── server.js            # inicia a API
│   │   ├── app.js               # Express, rotas e entrega do site compilado
│   │   ├── schema.sql           # tabelas do PostgreSQL
│   │   ├── data/courses.js      # conteúdo dos 7 cursos e horários de exemplo
│   │   ├── routes/public.js     # cursos, disponibilidade e agendamento
│   │   ├── routes/admin.js      # login, dashboard, agendamentos, horários e datas bloqueadas
│   │   └── lib/                 # disponibilidade, e-mails, datas e criação do banco
│   └── test/api.test.js
├── frontend/
│   ├── public/                  # logos
│   └── src/
│       ├── styles/theme.scss    # paleta da escola sobre o AdminLTE
│       ├── components/          # calendário, modal, avisos e cards
│       └── pages/site|admin/    # páginas do site e do painel
├── Dockerfile
└── docker-compose.yml
```
