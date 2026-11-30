# Frontend

Aplicação React (Vite + TypeScript) da Oportuna. Conversa com a API do diretório `backend/`.

## Como executar

```bash
npm install
npm run dev        # http://localhost:5173
```

A API precisa estar rodando em `http://localhost:3000`. Para outro endereço, copie `.env.example` para `.env` e ajuste `VITE_API_URL`. A origem do front-end precisa estar em `FRONTEND_URL` no `.env` da API, por causa do CORS.

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento com recarga automática |
| `npm test` | Testes (Vitest + Testing Library) |
| `npm run typecheck` | Verificação de tipos |
| `npm run build` | Verificação de tipos e build de produção em `dist/` |

Com Docker, o `docker-compose.yml` da raiz constrói esta pasta e serve o build com nginx na porta 5173.

## Telas

| Rota | Quem acessa | Tela |
|---|---|---|
| `/` | todos | Feed com busca, filtros (categoria, programa, modalidade, área, edição) e ordenação. Os filtros ficam na URL |
| `/oportunidades/:id` | todos | Detalhe, candidatura (estudante) e gestão (publicador dono) |
| `/entrar`, `/cadastro` | visitante | Login e cadastro. O perfil vem do domínio do e-mail (RN-01) |
| `/minhas-candidaturas` | estudante | Candidaturas com andamento e cancelamento |
| `/interesses` | estudante | Assinatura: modalidade, áreas, programas por categoria e canais |
| `/notificacoes` | autenticado | Avisos, com "marcar como lida" e "marcar todas" |
| `/minhas-vagas` | publicador | Vagas publicadas e quantas candidaturas aguardam decisão |
| `/oportunidades/nova`, `/oportunidades/:id/editar` | publicador | Formulário de oportunidade |
| `/minhas-vagas/:id/candidatos` | publicador dono | Candidatos, com "em análise", aprovar e recusar |

## Organização

```
src/
├── api/           # cliente HTTP, tipos das respostas e uma função por rota da API
├── contextos/     # sessão, catálogo (programas e áreas) e contador de notificações
├── componentes/   # cabeçalho, etiquetas, cartões, campos de formulário, avisos
├── paginas/       # uma tela por arquivo
├── utils/         # datas no fuso de Fortaleza, rótulos, formatos e o hook useRecurso
├── estilos/       # base.css (cores e tipografia) e componentes.css
└── testes/        # preparação dos testes e testes de tela com a API simulada
```

## Decisões

- **Sessão:** o token JWT fica no `localStorage`. Se a API responder 401, a sessão é encerrada e a tela de login avisa que ela expirou.
- **Prazo:** datas são exibidas e comparadas no fuso `America/Fortaleza`, como na API (RN-12). Uma oportunidade com prazo vencido já aparece como encerrada, mesmo antes da rotina do servidor rodar.
- **Validação:** os formulários conferem as regras antes de enviar, com mensagens em português. A API continua sendo a fonte da verdade, e os erros dela (com `detalhes` por campo) também aparecem na tela.
- **Ações sem volta** (cancelar candidatura, aprovar, recusar, encerrar) pedem confirmação na própria linha, sem janela modal.
- **Identidade visual:** cores, fontes e etiquetas seguem `../docs/identidade-visual.md`. As fontes vêm dos pacotes `@fontsource`, sem servidor externo.
