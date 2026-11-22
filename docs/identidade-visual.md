# Identidade visual — Oportuna

Base visual definida na ferramenta de design do projeto (protótipo navegável). O arquivo de design ainda exibe o nome provisório "Oportunidades UFC"; o nome oficial é **Oportuna**.

## Paleta

| Papel | Cor | Uso |
|---|---|---|
| Fundo | `#F4F7F9` | Fundo das páginas |
| Superfície | `#FFFFFF` | Cartões, formulários e painéis |
| Azul institucional | `#0F5573` | Cor primária: botões, links e cabeçalho |
| Verde-água | `#0E8C7E` | Cor de destaque: ícones, marcadores e etiquetas |
| Tinta | `#102025` | Texto principal e títulos |
| Texto secundário | `#4E6472` | Legendas e textos de apoio |
| Borda | `#DFE7EC` | Divisórias e contornos |
| Atenção | `#8A5406` | Alertas de prazo e categoria Ensino |

## Tipografia

- **Newsreader:** títulos de página e de seção.
- **Public Sans:** interface e textos de leitura.

Ambas são gratuitas (Google Fonts). No front-end, instalar pelos pacotes `@fontsource` para não depender de um servidor externo.

## Etiquetas semânticas

| Grupo | Valores | Tratamento |
|---|---|---|
| Categoria | Pesquisa, Extensão, Ensino, Outro | Marcador colorido (ponto) antes do texto |
| Programa | PIBIC, Projetos de Extensão, Sem programa formal | Etiqueta neutra, com contorno |
| Modalidade | Remunerada, Voluntária | Etiqueta preenchida em tom de verde-água e de azul |
| Status da candidatura | Recebida, Em análise, Aprovada, Recusada | Quatro cores: cinza, âmbar, verde e vermelho |
| Status da oportunidade | Aberta, Encerrada, "Faltam N dias", "Todas as vagas preenchidas" | Verde-água, cinza, âmbar e vermelho |

## Logotipo

- **Marca nominal:** a palavra "oportuna" em minúsculas, na fonte Newsreader, na cor azul institucional.
- **Ícone:** [`logo-icone.svg`](logo-icone.svg), um ponto central com arcos dos dois lados, que lembra um sinal de transmissão (o "aviso"), sobre fundo azul. Pode servir como ícone da aba do navegador.
- Não usar o brasão nem a identidade visual da universidade.

## Acessibilidade

- O azul institucional sobre fundo claro tem contraste alto.
- O verde-água sobre fundo claro fica por volta de 4:1 (estimativa), abaixo dos 4,5:1 recomendados para texto pequeno. Usar o verde-água em elementos grandes, ícones e preenchimentos; para texto pequeno, preferir o azul institucional ou um verde mais escuro.
- Confirmar os contrastes finais em um verificador WCAG.
- Estados nunca dependem apenas de cor: toda etiqueta tem texto.
