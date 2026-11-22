# Oportuna — Definições do Projeto

> *A oportunidade certa, na hora certa.* · Disciplina: Desenvolvimento para Web II · Entrega final: 01/12/2026 · Versão 1.1 (22/11/2026)

## 1. Visão geral

A **Oportuna** é uma plataforma web que centraliza a divulgação de **bolsas** e **projetos de pesquisa** da universidade e **avisa automaticamente** os estudantes cujo perfil de interesse combina com cada nova oportunidade.

O foco do projeto é **divulgação e notificação**. A gestão do processo seletivo é propositalmente mínima: o estudante se candidata e acompanha o status da candidatura; o professor responsável analisa e decide.

## 2. Problema

Hoje as oportunidades ficam em uma página de "Bolsas" no site do campus, organizada por ano e por programa, com um link para o edital de cada projeto. Essa solução tem limitações:

- **Difícil de encontrar:** a página está entre dezenas de opções do menu e poucos estudantes a conhecem.
- **Sem busca nem filtros:** é preciso expandir programa por programa.
- **Sem notificação:** o estudante só descobre a vaga se procurar por conta própria.
- **Detalhes fora da página:** prazo, vagas e requisitos ficam dentro do edital.

A consequência é que vagas chegam a poucos candidatos, e projetos têm dificuldade em encontrar bolsistas ou em divulgar vagas voluntárias.

## 3. Objetivos

**Geral:** centralizar a divulgação de bolsas e projetos de pesquisa e notificar os estudantes interessados.

**Específicos:**

1. Permitir que professores e servidores publiquem oportunidades com informações estruturadas.
2. Permitir que estudantes busquem e filtrem oportunidades por programa, modalidade, área e edição.
3. Notificar automaticamente os estudantes cujos interesses combinem com uma nova oportunidade.
4. Registrar candidaturas e permitir o acompanhamento do status até a decisão.

## 4. Escopo

### 4.1 Dentro do escopo (MVP)

1. Cadastro e login com validação de e-mail institucional.
2. Publicação, edição e encerramento de oportunidades.
3. Feed com busca por texto e filtros.
4. Assinaturas de interesse com notificação (no sistema e por e-mail).
5. Candidatura simples, com acompanhamento de status.
6. Encerramento automático ao passar do prazo.
7. Telas "Minhas candidaturas" e "Minhas vagas" (esta com a lista de candidatos).

### 4.2 Fora do escopo

Chat, upload de arquivos (usa-se apenas link), ranking automático de candidatos, relatórios e gráficos, painel administrativo, integração com sistemas da universidade, notificações push e WhatsApp, pagamentos, moderação de conteúdo.

### 4.3 Premissas

- O MVP atende uma única instituição, sem suporte a múltiplos campi.
- O **edital oficial é a fonte de verdade**; a plataforma exibe um resumo e sempre remete ao edital.
- O cadastro é próprio da plataforma (sem login único da universidade).
- A seleção do bolsista é conduzida pelo professor publicador (orientador). *Hipótese a confirmar.*
- A demonstração usa dados fictícios e caixa de e-mail de teste.

## 5. Perfis de usuário

| Perfil | Quem é | O que faz |
|---|---|---|
| **Estudante** | Aluno com e-mail `@alu.ufc.br` | Busca oportunidades, define interesses, candidata-se, acompanha candidaturas e recebe notificações |
| **Publicador** | Professor ou servidor com e-mail `@ufc.br` | Publica oportunidades, gerencia as próprias vagas, analisa candidatos e recebe notificações |

*Os domínios de e-mail devem ser confirmados.*

## 6. Oportunidade

### 6.1 Classificação

- **Programa:** lista pré-cadastrada (por exemplo, iniciação científica, extensão, monitoria). Inclui a opção **"Sem programa formal"**, usada por projetos voluntários.
- **Categoria:** pesquisa, extensão, ensino ou outro. É **definida pelo programa**, não é informada pelo publicador.
- **Modalidade:** remunerada ou voluntária.
- **Edição:** o ano da oportunidade (por exemplo, 2026).

### 6.2 Campos

| Campo | Obrigatório | Observação |
|---|---|---|
| Título | Sim | |
| Descrição | Sim | |
| Requisitos | Não | |
| Carga horária semanal | Sim | |
| Programa | Sim | Define a categoria |
| Edição | Sim | Padrão: ano atual |
| Modalidade | Sim | Remunerada ou voluntária |
| Valor mensal da bolsa | Condicional | Apenas se remunerada |
| Número de vagas | Sim | Mínimo 1 |
| Prazo de inscrição | Sim | Data limite |
| Áreas ou cursos | Sim | Pelo menos uma |
| Professor orientador (nome e departamento) | Sim | Obrigatório em toda oportunidade |
| Contato | Sim | E-mail institucional |
| Link do edital | Condicional | Obrigatório se o programa exigir edital |
| Status | Sistema | Aberta ou encerrada |
| Publicador | Sistema | Quem criou a oportunidade |

## 7. Regras de negócio

### 7.1 Cadastro e acesso

| ID | Regra |
|---|---|
| RN-01 | O e-mail institucional é obrigatório e único. O domínio `@alu.ufc.br` cria um **Estudante**; o domínio `@ufc.br` cria um **Publicador**. Outros domínios são rejeitados. |
| RN-02 | O papel é definido pelo domínio do e-mail no cadastro e não pode ser escolhido pelo usuário. |
| RN-03 | O estudante informa nome, curso, e-mail e senha. O publicador informa nome, departamento, e-mail e senha. |
| RN-04 | Senhas nunca são armazenadas em texto puro. As rotas protegidas exigem autenticação. |
| RN-05 | A autorização é por recurso: só o publicador dono da oportunidade a edita, encerra, vê seus candidatos e decide as candidaturas; só o estudante dono vê e cancela a própria candidatura. |

### 7.2 Oportunidades

| ID | Regra |
|---|---|
| RN-06 | Apenas publicadores criam oportunidades. Estudantes apenas se candidatam. |
| RN-07 | Toda oportunidade tem professor orientador (nome e departamento). Por padrão, vem preenchido com os dados do publicador, e pode ser editado. |
| RN-08 | O programa é obrigatório e escolhido de uma lista pré-cadastrada. A categoria deriva do programa. |
| RN-09 | Se o programa exige edital, o link do edital é obrigatório e deve ser uma URL válida. "Sem programa formal" não exige edital. |
| RN-10 | Oportunidade remunerada exige valor mensal maior que zero. Oportunidade voluntária não tem valor. |
| RN-11 | O número de vagas é no mínimo 1 e não pode ser reduzido abaixo do número de candidatos já aprovados. |
| RN-12 | O prazo deve ser uma data futura no momento da criação e vale **até o fim do dia** (fuso de Fortaleza, UTC−3). |
| RN-13 | A oportunidade deve ter pelo menos uma área ou curso. |
| RN-14 | Não há exclusão de oportunidades no MVP. O fim do ciclo é o **encerramento**. |
| RN-15 | O feed exibe por padrão apenas oportunidades **abertas da edição atual**. Filtros: categoria, programa, modalidade, área e edição. Há busca por texto e ordenação por mais recentes ou por prazo mais próximo. |

### 7.3 Candidaturas

| ID | Regra |
|---|---|
| RN-16 | Apenas estudantes se candidatam, e somente a oportunidades abertas, dentro do prazo e com vagas restantes. |
| RN-17 | Cada estudante tem **no máximo uma candidatura por oportunidade**. |
| RN-18 | Mensagem e link de currículo são opcionais. O link, se informado, deve ser uma URL válida. |
| RN-19 | **Vagas restantes = vagas totais − candidaturas aprovadas.** Com zero vagas restantes, a oportunidade é exibida como "Vagas preenchidas", não aceita novas candidaturas, e o publicador pode encerrá-la. |
| RN-20 | A aprovação **nunca** pode ultrapassar o número de vagas, mesmo que o publicador aprove candidatos em requisições simultâneas. |
| RN-21 | O status da candidatura segue as transições da seção 7.4. |

### 7.4 Status da candidatura

| De | Para | Quem pode |
|---|---|---|
| Recebida | Em análise | Publicador dono |
| Recebida ou Em análise | Aprovada | Publicador dono |
| Recebida ou Em análise | Recusada | Publicador dono |
| Recebida ou Em análise | Cancelada | Estudante dono |

Aprovada, Recusada e Cancelada são **estados finais**. Uma candidatura cancelada não pode ser refeita.

### 7.5 Encerramento

| ID | Regra |
|---|---|
| RN-22 | Uma oportunidade é encerrada **automaticamente** quando o prazo termina ou **manualmente** pelo publicador dono. Não há reabertura no MVP. |
| RN-23 | Oportunidade encerrada não aceita candidaturas e deixa de aparecer no feed padrão, mas continua consultável. Candidaturas pendentes mantêm o status que tinham. |

### 7.6 Assinaturas e notificações

| ID | Regra |
|---|---|
| RN-24 | Cada estudante tem **uma assinatura**, com: áreas ou cursos, programas, modalidade (remunerada, voluntária ou ambas) e canais (aviso no sistema e/ou e-mail). Escolher uma categoria na interface equivale a escolher todos os seus programas. |
| RN-25 | Em áreas e programas, **lista vazia significa "qualquer"**. |
| RN-26 | Ao publicar uma oportunidade, são notificados os estudantes cuja assinatura combina com **modalidade e programa e área**, e que tenham pelo menos um canal ativo. |
| RN-27 | O envio de e-mail é feito em regime de melhor esforço: uma falha no envio **não** impede a publicação nem a candidatura e não há reenvio no MVP. |
| RN-28 | O aviso dentro do sistema tem indicação de lida ou não lida, com ação "marcar todas como lidas". |

**Eventos que geram notificação:**

| Evento | Destinatário | Canal |
|---|---|---|
| Nova oportunidade compatível publicada | Estudantes com assinatura compatível | Conforme a assinatura |
| Status da candidatura alterado | Estudante da candidatura | Sistema |
| Nova candidatura recebida | Publicador dono da oportunidade | Sistema |
| Oportunidade encerrada pelo prazo | Publicador dono da oportunidade | Sistema |
| Prazo termina em 1 dia *(desejável)* | Estudantes com assinatura compatível que ainda não se candidataram | Conforme a assinatura |

## 8. Requisitos não funcionais

- Interface responsiva (desktop e mobile), em português do Brasil.
- Validação de todas as entradas no servidor, com mensagens de erro claras.
- Acessibilidade básica: contraste, rótulos nos campos e navegação por teclado.
- Dados de demonstração coerentes com a realidade acadêmica (fictícios).

## 9. Prioridades de implementação

Em caso de aperto de prazo, o corte segue esta ordem, do primeiro item a cortar ao último:

1. Notificação por e-mail (manter apenas o aviso dentro do sistema).
2. Aviso de prazo próximo (desejável).
3. Encerramento por rotina agendada (verificar o prazo no momento da consulta).
4. Filtros secundários e acesso a edições anteriores.

**Nunca cortar:** cadastro e login, publicação, feed com filtros, candidatura com status e a regra de orientador obrigatório.

## 10. Itens em aberto

| Item | Hipótese adotada |
|---|---|
| Quem seleciona os bolsistas | O publicador (orientador) de cada projeto |
| Domínios de e-mail institucionais | `@alu.ufc.br` para estudantes e `@ufc.br` para publicadores |
| Lista real de programas e suas categorias | A definir pelo grupo a partir da página de bolsas do campus |
| Critérios de avaliação da disciplina | A confirmar com o professor |

## 11. Glossário

- **Programa:** modalidade institucional de bolsa ou projeto (por exemplo, iniciação científica).
- **Edital:** documento oficial que define as regras de uma seleção.
- **Edição:** o ano a que a oportunidade se refere.
- **Publicador:** professor ou servidor que divulga oportunidades.
- **Orientador:** professor responsável pelo projeto e pelo estudante selecionado.
- **Assinatura:** conjunto de interesses de um estudante, usado para decidir quem é notificado.
