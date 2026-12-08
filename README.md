# ClimaWeb

> **English summary:** **ClimaWeb** is an open-source research web platform developed at the University of Brasília (UnB / LCGEA) that catalogs daily air masses across Brazil (`mEc`, `mEa`, `mTa`, `mTc`, `mPa`) in 5 macro-regions (2021–2025), crosses AI-classified and human-audited synoptic data (INMET/Marinha) with INMET meteorological station observations (2021–2026), and generates publication-ready rhythmic analysis charts. This repository holds the public web frontend.

Plataforma web de pesquisa climática desenvolvida na **Universidade de Brasília (UnB)**, no âmbito do **Laboratório de Climatologia Geográfica e Análise Ambiental (LCGEA — PIBIC/CIC)**. O sistema cataloga diariamente as massas de ar atuantes no Brasil em cinco macrorregiões e cruza essa classificação sinótica com séries diárias de estações meteorológicas do INMET, permitindo análise exploratória, auditoria científica (IA vs. especialista humano) e exportação de figuras para artigos, aulas e banners.

Este repositório contém o **frontend** da plataforma (React 19 + Vite). O backend de administração, os scripts de ETL e a infraestrutura são mantidos em repositório separado.

**Licença:** código sob MIT ([`LICENSE`](LICENSE)); dados, figuras e textos sob CC BY 4.0 ([`LICENSE-DADOS.md`](LICENSE-DADOS.md)).

---

## Funcionalidades principais

- **Catálogo de massas de ar (`mEc`, `mEa`, `mTa`, `mTc`, `mPa`)**: classificação diária por macrorregião, exibida com os domínios climáticos de Mendonça & Danni-Oliveira (2007).
- **Cruzamento Massas × Clima**: comparação estatística e visual entre a massa de ar atuante e variáveis medidas (temperatura, precipitação, pressão, umidade, vento e radiação global).
- **Análise rítmica por estação INMET**: gráficos multipainel diários em UTC, modo guiado e exportação em **PNG**, **SVG** e **CSV** com citação ABNT.
- **Mapa interativo**: 681 estações INMET, zoom, tela cheia, agrupamento e camada opcional de subtipos climáticos.
- **Auditoria científica (IA vs. Humano)**: fluxo autenticado para especialistas validarem classificações, preservando o histórico original da IA.
- **Leitura aberta**: todo o painel analítico é acessível sem login; autenticação é exigida apenas para auditar registros e salvar análises.

---

## Arquitetura

- React 19 + Vite, Apache ECharts, React Router e cliente Supabase.
- Banco de dados e autenticação: Supabase (PostgreSQL + RLS + Auth). O acesso do navegador usa apenas a chave pública (anon), protegida pelas políticas de RLS.
- Telemetria em tempo real (opcional): Socket.IO, apontado por `VITE_BACKEND_URL`.

---

## Fontes de dados

- **Cartas sinóticas e massas de ar**: classificações baseadas em cartas sinóticas do **INMET** e da **Marinha do Brasil** (9.002 registros região-dia, 2021–2025).
- **Dados meteorológicos de superfície**: séries históricas oficiais de **681 estações automáticas do INMET** (2021–2026), agregadas por dia UTC. As séries por estação (`public/inmet/estacoes/` e `public/inmet/v1/`) são geradas fora deste repositório e servidas pelo servidor de produção.

---

## Execução local

Pré-requisito: Node.js 20+ e npm.

```bash
cp .env.example .env
# Preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env
npm ci
npm run dev
```

Acesse `http://127.0.0.1:5173`.

### Variáveis de ambiente

| Variável | Obrigatória | Descrição |
|---|---|---|
| `VITE_SUPABASE_URL` | Sim | URL do projeto Supabase |
| `VITE_SUPABASE_ANON_KEY` | Sim | Chave pública anônima (anon) do Supabase |
| `VITE_BACKEND_URL` | Não | URL do backend Socket.IO/FastAPI |
| `VITE_ANALYTICS_PROVIDER` e afins | Não | Métricas opcionais (Umami, Plausible ou GA4), só com consentimento |

---

## Testes e verificação

```bash
npx eslint src
npm run build
node --test scripts/*.mjs
```

---

## Créditos

- **Instituição:** Universidade de Brasília (UnB) — Laboratório de Climatologia Geográfica e Análise Ambiental (LCGEA)
- **Programa:** PIBIC / CIC
- **Pesquisadores:** Rafael Guedes e João Vitor
- **Desenvolvedor:** Rafael Guedes — LCGEA/UnB. ORCID [0009-0000-8681-7131](https://orcid.org/0009-0000-8681-7131) · Currículo Lattes: [CNPq](https://buscatextual.cnpq.br/buscatextual/visualizacv.do?metodo=apresentar&id=K1576781Y6) · GitHub: [guedeszx1](https://github.com/guedeszx1)
- **Orientação:** Prof. Rafael Rodrigues da Franca, Departamento de Geografia (GEA), Universidade de Brasília. [Currículo Lattes](http://lattes.cnpq.br/2530058025139960) · [Perfil no SIGAA/UnB](https://sigaa.unb.br/sigaa/public/docente/portal.jsf?siape=1762987)
- **Referência climática:** MENDONÇA, F.; DANNI-OLIVEIRA, I. M. *Climatologia: noções básicas e climas do Brasil*. São Paulo: Oficina de Textos, 2007, Fig. 6.6, p. 151 (contornos vetoriais em vetorização aproximada por ClimaWeb/LCGEA; registros de 2021–2025 classificados na divisão regional anterior e aguardando reclassificação). Os arquivos `public/mapa_brasil_mendonca*.json` são obra derivada e ficam fora da licença CC BY 4.0; veja [`src/content/legal/licencas.md`](src/content/legal/licencas.md).

---

## Como citar

Consulte o arquivo [`CITATION.cff`](CITATION.cff) (ou use o botão *"Cite this repository"* do GitHub).
