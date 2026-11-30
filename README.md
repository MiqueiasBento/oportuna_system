# Oportuna

**A oportunidade certa, na hora certa.**

Plataforma web que centraliza a divulgação de **bolsas** e **projetos de pesquisa** e avisa automaticamente os estudantes cujo perfil de interesse combina com cada nova oportunidade.

Projeto da disciplina Desenvolvimento para Web II. Entrega final: **01/12/2026**.

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Front-end | React |
| Back-end | TypeScript + Node.js + Express |
| Banco de dados | MongoDB (Mongoose) |
| Contêineres | Docker e Docker Compose |
| Integração contínua | GitHub Actions |

## Estrutura do repositório

```
oportuna/
├── backend/                 # API Express
├── frontend/                # Aplicação React
├── docs/                    # Definições, modelo de dados e identidade visual
├── .github/workflows/       # Integração contínua
├── docker-compose.yml       # Front-end, API e MongoDB para desenvolvimento
├── .env.example             # Modelo das variáveis de ambiente
└── README.md
```

## Como executar

### Com Docker (recomendado)

```bash
cp .env.example .env         # ajuste os valores se necessário
docker compose up --build
```

- Aplicação web: http://localhost:5173
- API: http://localhost:3000
- Verificação de saúde: http://localhost:3000/health
- MongoDB: `localhost:27017`

Para ter dados de exemplo, rode o seed de demonstração dentro do contêiner da API: `docker compose exec api npm run seed:demo`. Os usuários de teste e a senha estão no comentário do topo de [backend/src/seed-demo.ts](backend/src/seed-demo.ts).

### Sem Docker

É necessário um MongoDB local ou remoto.

```bash
cd backend
cp ../.env.example .env      # aponte MONGODB_URI para o seu banco
npm install
npm run seed               # programas e áreas
npm run seed:demo          # opcional: usuários, vagas e candidaturas fictícios (senha senha1234)
npm run dev
```

Em outro terminal, o front-end:

```bash
cd frontend
npm install
npm run dev                # http://localhost:5173
```

O front-end usa a API em `http://localhost:3000`. Para outro endereço, copie `frontend/.env.example` para `frontend/.env` e ajuste `VITE_API_URL`.

### Testes

```bash
(cd backend && npm test)
(cd frontend && npm test)
```

## Estrutura sugerida do backend

```
backend/src/
├── config/          # variáveis de ambiente e conexão com o banco
├── models/          # schemas Mongoose (as 6 coleções do modelo de dados)
├── modules/         # um diretório por funcionalidade
│   ├── auth/
│   ├── oportunidades/
│   ├── candidaturas/
│   ├── assinaturas/
│   └── notificacoes/
├── middlewares/     # autenticação, autorização, validação e erros
├── jobs/            # rotina de encerramento por prazo
├── services/        # envio de e-mail e geração de notificações
├── app.ts           # configuração do Express (sem abrir porta)
└── server.ts        # conexão com o banco e início do servidor
```

`app.ts` e `server.ts` são separados de propósito: isso permite testar a API sem abrir a porta nem depender do banco.

## Documentação

- [Definições do projeto e regras de negócio](docs/definicoes.md)
- [Modelo de dados (MongoDB)](docs/modelo-dados.md)
- [Identidade visual](docs/identidade-visual.md)
- [Contratos do backend — Dev 2 (assinatura, candidaturas, notificações e rotinas)](docs/contratos-dev-2.md) e [coleção Postman](docs/colecao-dev-2.postman_collection.json)

## Convenções de trabalho

- **Ramos:** `main` é a versão estável. Cada funcionalidade em um ramo curto (`feat/<nome>`, `fix/<nome>`), integrado por pedido de integração (PR) revisado por outra pessoa.
- **Commits:** prefixos `feat:`, `fix:`, `docs:`, `test:`, `chore:`.
- **Segredos:** nunca versionar o `.env`. Apenas o `.env.example`.
- **Prioridade de implementação:** ver a seção 9 de `docs/definicoes.md`.
