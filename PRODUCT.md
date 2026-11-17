# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Estudantes de climatologia em geral, do mais leigo ao pós-doutor (confirmado pelo responsável em 2026-11-16). O mesmo conteúdo precisa ser legível para quem está começando e confiável e citável para quem pesquisa. Usam para descobrir qual massa de ar atuou em cada região e data, como o tempo medido respondeu, e para produzir figuras para artigo, banner e aula. Acesso por computador e por celular.

## Product Purpose
O ClimaWeb cataloga as massas de ar atuantes no Brasil (mEc, mEa, mTa, mTc, mPa) em 5 macrorregiões (Norte, Nordeste, Centro, Litoral, Sul), dia a dia, e permite cruzar essa classificação com o que as estações meteorológicas mediram. Sucesso: o usuário entende e interpreta os dados sem ajuda e sai com uma figura ou tabela que pode usar.

## Positioning
Classificação diária das massas de ar feita por IA a partir das cartas sinóticas (INMET/Marinha) e auditada por especialistas humanos, cruzada com as estações do INMET, mais um gerador de gráficos de análise rítmica por estação.

## Operating Context
Projeto de pesquisa da UnB (LCGEA, PIBIC/CIC). Seções: Visão geral, Massas × Clima, Análise rítmica, Dia a dia, Auditoria, Explorar e exportar, Sobre. Figuras são exportadas para artigos, banners e aulas (PNG, SVG, CSV).

## Capabilities and Constraints
- React 19 + Vite; dados no Supabase (`clima_registros`, 9.002 registros região-dia, 2021–2025); dados INMET em arquivos estáticos (agregado por região e por estação, dia UTC).
- Leitura aberta sem login; login apenas para auditar e salvar análises.
- Tudo em português.
- Tema claro por padrão, com modo escuro disponível.
- Estações automáticas do INMET não medem nebulosidade; usa-se radiação global.
- A massa de ar é uma classificação regional, não da estação.

## Brand Commitments
Nome ClimaWeb; logos UnB e LCGEA; créditos dos pesquisadores (Rafael Guedes e João Vitor, PIBIC). Tom científico e claro. Família tipográfica Geist (Geist e Geist Mono), exigida pelo responsável.

## Evidence on Hand
9.002 registros classificados, 151 auditados (128 acertos); 681 estações INMET com série diária 2021–2026; gráfico de referência de análise rítmica em `memoria/ref/analise-ritmica-goiania-2011.png` (repositório raiz). Não há depoimentos nem métricas de uso: não inventar.

## Product Principles
1. Uma mesma figura serve ao leigo e ao pesquisador: linguagem simples primeiro, método sempre à mão.
2. Todo número mostra de onde vem: n, período, fonte e denominador.
3. O cruzamento massa de ar × tempo medido é o centro do produto.
4. O que se vê na tela pode ser levado para um artigo.
5. Funciona no celular com a mesma informação, não uma versão reduzida.

## Accessibility & Inclusion
Paleta das massas segura para daltonismo, sempre acompanhada de rótulo em texto; contraste WCAG AA nos dois temas; navegação por teclado; alvos de toque de pelo menos 44 px.
