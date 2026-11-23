# Contratos do backend — Dev 2

Complementa o contrato do Dev 1 (autenticação, catálogos e oportunidades). As convenções são as mesmas: rotas protegidas exigem `Authorization: Bearer <token>`, erros respondem `{ erro: "..." }` (com `detalhes` em falhas de validação) e corpos com campos desconhecidos são rejeitados com 400. A coleção `colecao-dev-2.postman_collection.json` desta pasta traz exemplos de todas as rotas.

## Execução

Igual ao Dev 1. Para popular dados fictícios de demonstração, rode `npm run seed:demo` dentro de `backend/` (já inclui o seed de programas e áreas). O comando pode ser repetido: o que já existe é mantido. Todos os usuários de demonstração usam a senha `senha1234`:

| Papel | E-mails |
|---|---|
| Publicador | `helena.martins@ufc.br`, `ricardo.alves@ufc.br` |
| Estudante | `ana.lima@alu.ufc.br`, `pedro.souza@alu.ufc.br`, `julia.rocha@alu.ufc.br` |

Os prazos das oportunidades de demonstração são calculados a partir da data da primeira execução. Para recomeçar, apague o banco e rode o seed de novo.

## Assinatura de interesses

| Método e rota | Acesso | Corpo |
|---|---|---|
| `GET /assinatura` | estudante | sem corpo |
| `PUT /assinatura` | estudante | `modalidade` (`REMUNERADA`, `VOLUNTARIA` ou `AMBAS`), `avisoSistema`, `avisoEmail`, `areaIds`, `programaIds` |

O `PUT` substitui a assinatura inteira; todos os campos são obrigatórios. Listas vazias significam "qualquer" (RN-25). IDs repetidos são removidos e IDs inexistentes geram 400. A assinatura padrão de um estudante novo é `AMBAS`, aviso no sistema ligado, e-mail desligado e listas vazias. Escolher uma categoria na interface equivale a enviar todos os programas dela em `programaIds` (RN-24).

## Candidaturas

| Método e rota | Acesso | Observação |
|---|---|---|
| `POST /candidaturas` | estudante | corpo `oportunidadeId`, `mensagem?` (até 2000 caracteres), `curriculoUrl?` (http/https) |
| `GET /candidaturas/minhas` | estudante | próprias candidaturas; `oportunidadeId` vem populado com título, status, prazo, programa, modalidade, edição e vagas |
| `PATCH /candidaturas/:id/cancelar` | estudante dono | sem corpo |
| `GET /oportunidades/:id/candidaturas` | publicador dono da oportunidade | `estudanteId` vem populado com `nome`, `email` e `curso` |
| `PATCH /candidaturas/:id/status` | publicador dono da oportunidade | corpo `{ status }` com `EM_ANALISE`, `APROVADA` ou `RECUSADA` |

Respostas e regras:

- `POST` responde 201. Responde 404 se a oportunidade não existe e 409 se ela não aceita candidaturas (encerrada, fora do prazo ou sem vagas restantes; RN-16, RN-19) ou se o estudante já se candidatou, mesmo que tenha cancelado depois (RN-17).
- Transições (seção 7.4): `RECEBIDA → EM_ANALISE`; `RECEBIDA | EM_ANALISE → APROVADA | RECUSADA` (publicador); `RECEBIDA | EM_ANALISE → CANCELADA` (estudante). Qualquer outra transição responde 409. Quem não é dono recebe 403.
- A aprovação reserva a vaga com um incremento condicional de `vagasPreenchidas` (`vagasPreenchidas < vagasTotal`) antes de mudar o status; sem vaga, responde 409 `"Vagas preenchidas"`. Se a mudança de status falhar, o incremento é desfeito. Aprovações simultâneas nunca ultrapassam as vagas (RN-20).
- O publicador pode decidir candidaturas pendentes mesmo depois de a oportunidade ser encerrada (RN-23).

## Notificações

| Método e rota | Acesso | Observação |
|---|---|---|
| `GET /notificacoes` | autenticado | `?lida=true|false` opcional; responde `{ notificacoes, naoLidas }`, com as 50 mais recentes |
| `PATCH /notificacoes/lidas` | autenticado | marca todas como lidas; responde `{ atualizadas }` |
| `PATCH /notificacoes/:id/lida` | dono da notificação | responde a notificação; 404 se não existir ou for de outro usuário |

Cada notificação tem `tipo`, `mensagem`, `lida`, `criadoEm` e, quando houver, `oportunidadeId` e `candidaturaId`. Eventos:

| Tipo | Quando | Destinatário | Canal |
|---|---|---|---|
| `NOVA_OPORTUNIDADE` | `POST /oportunidades` | estudantes com assinatura compatível | conforme a assinatura |
| `NOVA_CANDIDATURA` | `POST /candidaturas` | publicador dono | sistema |
| `STATUS_CANDIDATURA` | `PATCH /candidaturas/:id/status` | estudante da candidatura | sistema |
| `OPORTUNIDADE_ENCERRADA` | rotina de prazo | publicador dono | sistema |
| `PRAZO_PROXIMO` | rotina de prazo, prazo em até 24 h | estudantes compatíveis que ainda não se candidataram | conforme a assinatura |

Assinatura compatível (RN-26): a modalidade é igual à da oportunidade ou `AMBAS`, a lista de programas está vazia ou contém o programa, a lista de áreas está vazia ou contém alguma área da oportunidade, e há pelo menos um canal ativo. O cancelamento pelo estudante e o encerramento manual não geram notificação.

## E-mail

`src/services/email.ts` envia com nodemailer usando `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` e `EMAIL_FROM`. Sem `SMTP_HOST`, o envio é ignorado. O envio é de melhor esforço (RN-27): roda sem bloquear a resposta, falhas só vão para o log e não há reenvio. Para testar, use uma caixa como Mailtrap ou Ethereal.

## Rotinas de prazo

`src/jobs/prazos.ts` roda ao iniciar o servidor e a cada `ROTINA_INTERVALO_MS` (padrão 60000):

- `encerrarVencidas` muda para `ENCERRADA` as oportunidades abertas com prazo vencido e avisa o publicador (RN-22). Mesmo antes da rotina rodar, o feed já esconde vagas vencidas e `aceitaCandidaturas()` as recusa.
- `avisarPrazoProximo` avisa uma única vez por oportunidade, controlado pelo campo interno `avisoPrazoEnviado` (não aparece nas respostas). Se o publicador estender o prazo depois do aviso, não há segundo aviso.

## Testes

`npm test` agora inclui `candidaturas.test.ts`, `assinaturas-notificacoes.test.ts` e `rotinas.test.ts`. Eles usam `test/apoio.ts`, que sobe a API com um banco temporário `oportuna_test_*` e o apaga ao final.
