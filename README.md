# Voluntariado IFRS

Aplicação monolítica para organizar eventos de voluntariado, inscrições e cadastro de voluntários. O sistema tem interface React/Vite, API REST em Express e banco MySQL acessado pelo Prisma ORM.

## Funcionalidades

- Login por usuário ou voluntário, com autenticação JWT e permissões por papel.
- Dashboard com indicadores de eventos, voluntários e inscrições.
- CRUD de eventos e voluntários para administradores.
- Inscrição própria de voluntários e gestão de inscrições por administradores.
- Limite de voluntários por evento.
- Logs JSON estruturados com Winston.
- Migrations e seed de demonstração com Prisma.

## Tecnologias

- Node.js 20.19+, 22.12+ ou 24+.
- React 18, React Router e Vite.
- Express 4, Prisma ORM 7 e MySQL 8+.
- Jest para testes unitários e de integração; Supertest para a API; Selenium WebDriver para o fluxo de login no navegador.
- ESLint, Prettier e Winston.

## Preparar o banco e o back-end

Crie um banco vazio no MySQL:

```sql
CREATE DATABASE voluntariado_ifrs CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Copie `backend/.env.example` para `backend/.env` e ajuste `DATABASE_URL` com os dados do MySQL. Caracteres especiais no usuário ou na senha devem estar codificados para URL. Defina também um `JWT_SECRET` próprio antes de expor o serviço.

No PowerShell:

```powershell
cd backend
Copy-Item .env.example .env
npm install
npm run prisma:generate
npm run db:migrate:dev
npm run db:seed
npm run dev
```

O seed cria contas e dados de demonstração, e só pode ser executado fora de `NODE_ENV=production`:

```text
Administrador: admin@ifrs.edu.br / 123456
Voluntária:    ana.souza@example.com / 123456
```

Essas credenciais são somente para desenvolvimento e demonstração.

### Banco existente criado pelo SQL antigo

Faça backup e confirme que as tabelas existentes correspondem ao schema Prisma antes de marcar a migration inicial como aplicada. Esse comando não cria nem altera tabelas; ele registra o histórico da migration para um banco que já possui o schema:

```powershell
npm run db:baseline
```

Para uma instalação nova, use `db:migrate:dev` ou `db:migrate:deploy`; não execute o baseline.

### Aplicar migrations

- Desenvolvimento: `npm run db:migrate:dev` cria e aplica migrations.
- Implantação: `npm run db:migrate:deploy` aplica migrations já versionadas.
- Seed de demonstração: `npm run db:seed`.
- Alterou o schema Prisma: execute `npm run prisma:generate` e crie uma migration com `npm run db:migrate:dev`.

## Preparar o front-end

Em outro terminal:

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

A interface fica em `http://localhost:5173`. A API usa `http://localhost:3000`; ajuste `VITE_API_URL` em `frontend/.env` se os serviços estiverem em outros endereços.

## API

- Swagger UI: `http://localhost:3000/docs`
- Health check com consulta ao banco: `http://localhost:3000/health`
- OpenAPI 3.0: `backend/src/config/swagger.js`
- Exemplos HTTP: [`tests.rest`](tests.rest)

## Testes

Os testes unitários rodam sem banco:

```powershell
cd backend
npm test
```

Os testes de integração exigem um banco MySQL exclusivo cujo nome termine em `_test`. Crie o banco vazio e aplique as migrations nele antes de rodar os testes. Exemplo no PowerShell:

```powershell
$env:DATABASE_URL = "mysql://root:@localhost:3306/voluntariado_ifrs_test"
npm run db:migrate:deploy
$env:TEST_DATABASE_URL = $env:DATABASE_URL
npm run test:integration
```

O teste Selenium abre o Chrome e percorre a tela de login até o dashboard. Em um terminal, aponte a API para o banco de teste, execute o seed nesse banco e inicie o back-end:

```powershell
$env:DATABASE_URL = "mysql://root:@localhost:3306/voluntariado_ifrs_test"
npm run db:migrate:deploy
npm run db:seed
npm run dev
```

Em um segundo terminal, inicie o front-end:

```powershell
cd frontend
npm run dev
```

Com os dois serviços ativos, execute o teste em um terceiro terminal:

```powershell
cd backend
npm run test:e2e
```

O teste usa por padrão `admin@ifrs.edu.br` / `123456` e `http://localhost:5173`. Configure `E2E_LOGIN_EMAIL`, `E2E_LOGIN_PASSWORD` e `E2E_BASE_URL` para outros valores. O Chrome precisa estar instalado; o Selenium Manager localiza o driver compatível.

## Qualidade e logs

```powershell
cd backend
npm run lint
npm run format:check

cd ../frontend
npm run lint
npm run format:check
npm run build
```

O back-end emite logs JSON no console. `LOG_LEVEL` controla o nível; os registros incluem identificador da requisição, método, caminho, status e duração, sem registrar corpo, senha ou token. Nos testes automatizados, o transporte do Winston fica silencioso.

## Organização

```text
backend/
  prisma/            schema, migrations e seed
  src/
    config/           ambiente, banco, logger e Swagger
    controllers/      adaptação HTTP
    middleware/       autenticação, validação, logs e erros
    models/           persistência via Prisma
    services/         regras de negócio
    validators/       validação de entradas
  tests/              testes unitários, integração e ponta a ponta
frontend/
  src/
    api/              cliente HTTP
    components/       componentes reutilizáveis
    context/          sessão do usuário
    pages/            telas da aplicação
```
