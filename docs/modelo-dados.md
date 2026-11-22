# Modelo de dados (MongoDB)

Seis coleções. Relações um-para-um e listas pequenas ficam **embutidas**; relações que crescem ou são consultadas de dois lados ficam em coleção própria, ligadas por `ObjectId`.

```mermaid
erDiagram
    USUARIOS ||--o{ OPORTUNIDADES : "publica"
    PROGRAMAS ||--o{ OPORTUNIDADES : "classifica"
    AREAS }o--o{ OPORTUNIDADES : "etiqueta"
    OPORTUNIDADES ||--o{ CANDIDATURAS : "recebe"
    USUARIOS ||--o{ CANDIDATURAS : "envia"
    USUARIOS ||--o{ NOTIFICACOES : "recebe"
    OPORTUNIDADES |o--o{ NOTIFICACOES : "origina"
    CANDIDATURAS |o--o{ NOTIFICACOES : "origina"
    AREAS }o--o{ USUARIOS : "assinatura"
    PROGRAMAS }o--o{ USUARIOS : "assinatura"

    USUARIOS {
        ObjectId _id PK
        string nome
        string email UK
        string senhaHash
        string papel "ESTUDANTE ou PUBLICADOR"
        string curso "apenas estudante"
        string departamento "apenas publicador"
        object assinatura "embutido: modalidade, avisoSistema, avisoEmail, areaIds, programaIds"
        date criadoEm
    }

    PROGRAMAS {
        ObjectId _id PK
        string nome UK
        string categoria "PESQUISA, EXTENSAO, ENSINO ou OUTRO"
        boolean exigeEdital
        boolean ativo
    }

    AREAS {
        ObjectId _id PK
        string nome UK
    }

    OPORTUNIDADES {
        ObjectId _id PK
        string titulo
        string descricao
        string requisitos
        int cargaHorariaSemanal
        object programa "copia: id, nome, categoria"
        int edicao
        string modalidade "REMUNERADA ou VOLUNTARIA"
        decimal valorBolsa "somente se remunerada"
        int vagasTotal
        int vagasPreenchidas "contador atomico"
        date prazo
        string contatoEmail
        string editalUrl
        object orientador "nome e departamento"
        ObjectId[] areaIds
        string status "ABERTA ou ENCERRADA"
        ObjectId publicadorId FK
        date criadoEm
        date atualizadoEm
    }

    CANDIDATURAS {
        ObjectId _id PK
        ObjectId oportunidadeId FK
        ObjectId estudanteId FK
        string mensagem
        string curriculoUrl
        string status "RECEBIDA, EM_ANALISE, APROVADA, RECUSADA ou CANCELADA"
        date criadoEm
        date atualizadoEm
    }

    NOTIFICACOES {
        ObjectId _id PK
        ObjectId usuarioId FK
        string tipo "NOVA_OPORTUNIDADE, STATUS_CANDIDATURA, NOVA_CANDIDATURA, OPORTUNIDADE_ENCERRADA ou PRAZO_PROXIMO"
        string mensagem
        ObjectId oportunidadeId FK
        ObjectId candidaturaId FK
        boolean lida
        date criadoEm
    }
```

## Índices

| Coleção | Índice | Motivo |
|---|---|---|
| `usuarios` | único em `email` | RN-01 |
| `candidaturas` | único composto em `(oportunidadeId, estudanteId)` | RN-17 |
| `oportunidades` | `(status, prazo)` | Rotina de encerramento por prazo |
| `oportunidades` | `(edicao, programa.id)` | Feed com filtros |
| `oportunidades` | de texto em `titulo` e `descricao` | Busca por texto (`q`) |
| `notificacoes` | `(usuarioId, lida, criadoEm)` | Lista e contador de não lidas |

## Importante

- **Sem integridade referencial no banco.** A API valida as referências (baixo risco porque não há exclusão de oportunidades).
- **Vagas com contador atômico.** A aprovação soma 1 em `vagasPreenchidas` somente se `vagasPreenchidas < vagasTotal`, em uma única operação sobre o documento da oportunidade. Depois atualiza-se o status da candidatura; se esse passo falhar, desfaz-se o incremento.
- **Cópia do programa na oportunidade.** Evita junção ao filtrar o feed por programa e categoria. Se um programa for renomeado, a cópia fica defasada, o que é aceitável no MVP.
- **Assinatura embutida no usuário.** É uma relação um-para-um e só é lida junto com o estudante.
- **Correspondência da assinatura (RN-24 a RN-26).** Para áreas e programas, a consulta usa `$or` entre "lista vazia" e "lista que contém algum valor da oportunidade", combinado com a modalidade (`REMUNERADA` ou `AMBAS`, conforme o caso).
- **Prazo.** O fim do dia é calculado no fuso `APP_TIMEZONE` (America/Fortaleza).
- **Validações de valor** (`valorBolsa`, `vagasTotal > 0`) ficam no schema do Mongoose e na camada de entrada.
