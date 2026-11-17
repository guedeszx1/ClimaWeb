# Design

Sistema visual do ClimaWeb, escrito a partir do que está construído (2026-11-16). Verdades de produto ficam em `PRODUCT.md`; a marca, em `../identidade-visual/README.md`.

## Mundo
Plataforma científica de dados limpa e convencional, cuja identidade vem da carta sinótica de onde saem os dados. As convenções da carta aparecem só onde carregam informação. Claro por padrão; escuro disponível pelos mesmos tokens.

## Tokens (`src/index.css`, espelhados em `src/constants/themeTokens.js`)
| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `--paper` | `#F7F9FB` | `#0C131C` | fundo da página |
| `--sheet` | `#FFFFFF` | `#121B27` | painéis |
| `--rule` | `#DCE3EA` | `#233142` | bordas, linhas de grade |
| `--rule-strong` | `#A9B6C3` | `#3E5167` | eixos, bordas de controle |
| `--ink` | `#0F1C2E` | `#E6ECF3` | texto |
| `--ink-muted` | `#4A5A6C` | `#9FB0C3` | texto secundário |
| `--accent` | `#1B5FAA` | `#6FA8E8` | ações, seleção, foco, links |
| `--warm` | `#C0392F` | `#F08077` | só divergência de auditoria, erro, confirmação destrutiva |
| `--field-fill` | `#EDF2F7` | `#182434` | hover e seleção de campo |

Massas de ar (`src/constants/glossario.js`), só como dado e sempre com rótulo: mEc `#009E73`, mEa `#56B4E9`, mTa `#E69F00`, mTc `#D55E00`, mPa `#0072B2`, Não informada `#9AA0A6`. Nome de massa em texto usa `--ink` com amostra de cor ao lado (`MassBadge`), nunca texto colorido.

## Tipografia
Geist Variable para tudo; Geist Mono Variable apenas para medidas, datas, códigos de estação, n e eixos (`tabular-nums`). Fontes locais via `@fontsource-variable`. Escala fixa em rem (~1,2): 0,8125 / 0,875 / 1 / 1,125 / 1,375 / 1,75. Pesos 400, 500, 600. Corpo 1rem/1,55; prosa em 65–75ch. Rótulos em caixa normal.

## Forma e espaço
Painéis: `--sheet`, borda 1px `--rule`, raio 8px, sem sombra (sombra só em popovers). Controles com raio 6px. Painel nunca dentro de painel. Espaçamento 4/8/12/16/24/32/48/72. Largura máxima 1320px.

## Componentes
- **Barra superior:** `brand/Logo`, navegação em texto, item ativo marcado por `synoptic/FrontLine`. ≤900px: botão "Seções" abre lista em tela cheia, que também traz o tema.
- **Faixa de cabeçalho da seção:** título, uma linha de descrição e `synoptic/Isobars` só na metade direita.
- **`FilterBar`:** fixa; Período, Regiões, Estações do ano, Massas, Auditoria, busca, chips removíveis, contagem ao vivo em mono, "Limpar" afastado. ≤640px: botão "Filtros (n)" abre folha em tela cheia. Estado na URL.
- **`TotalsLine`:** uma linha de estatísticas (rótulo, valor em mono, contexto em Geist) separadas por fios, num único painel.
- **`FigureFrame`:** título em forma de pergunta, controles, gráfico, rodapé "n · período · fonte" em mono, e "Como ler" / "Método" (`MethodNote`) como seções que abrem.
- **`synoptic/StationGlyph`:** modelo de plotagem de estação (círculo na cor da massa, barbela de vento, temperatura, pressão, umidade, chuva). Tamanho 96 com valores ≥12px quando traz números; no mapa, só círculo e barbela. Passar o mouse, focar ou tocar decodifica cada elemento.
- **Tabelas:** numerais em mono à direita, fios entre linhas, cabeçalho fixo; ≤640px viram lista compacta.
- **Marcas de status de auditoria:** rótulo contornado com texto (100% IA, Validado em `--accent`, Corrigido em `--warm`).
- **Gráficos (`src/charts/`):** ECharts, renderizador SVG, tema derivado dos tokens; legenda abaixo no celular; números em pt-BR por `src/utils/format.js`. Extremos de pressão marcados com A (alta) e B (baixa).

## Estados e movimento
Todo controle tem padrão, hover, foco visível (contorno 2px `--accent`, afastado 2px), ativo, desabilitado e carregando. Carregamento com esqueleto; vazio diz qual filtro mudar; erro diz o problema e a saída. Transições de 150–200ms; há dois momentos autorais de movimento: (1) a contagem de registros ao mudar um filtro e (2) a frente sinótica viajante (`FrontLine`) na barra superior, um único marcador que desliza até a seção selecionada em `320ms cubic-bezier(0.22, 1, 0.36, 1)` com os triângulos apontando na direção do deslocamento, acompanhada de entrada sutil do conteúdo (`180ms ease-out`, fade + 8px e cross-fade no cabeçalho via View Transitions API com fallback CSS). Com `prefers-reduced-motion: reduce`, todo movimento é instantâneo.

## Responsivo
Testado em 1440px e 390px: nenhuma seção com rolagem lateral em 390px. Alvos de toque ≥44px.

## Não fazer
Sombras em painéis, degradês, bordas laterais coloridas, cartões de métrica-herói, rótulos em caixa-alta espaçada, mono fora de medidas, ornamentos de carta (papel quadriculado, rosa dos ventos decorativa), texto na cor da massa.
