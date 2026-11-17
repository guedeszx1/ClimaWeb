---
versao: "rascunho-2026-11-17"
status: minuta
---

# Licenças

## Licença do projeto

- **Código-fonte**: licença MIT. Texto completo em `LICENSE` no repositório.
- **Dados, figuras, textos e identidade visual produzidos pelo projeto**: Creative Commons Atribuição 4.0 Internacional (CC BY 4.0). Texto completo em `LICENSE-DADOS.md` e em https://creativecommons.org/licenses/by/4.0/legalcode.pt.

## Dados de terceiros

Os registros meteorológicos e as cartas sinóticas vêm de fontes públicas (INMET e as cartas sinóticas oficiais). Esses dados seguem as condições de cada fonte. Cite a fonte ao reutilizar.

## Dependências de execução (painel)

A tabela lista as dependências declaradas em `ClimaWeb_Admin/package.json` (seção `dependencies`), com a licença lida do campo `license` do pacote instalado. A verificação foi feita em 2026-11-17.

| Pacote | Versão declarada | Licença |
| :--- | :--- | :--- |
| @finos/perspective | ^3.8.0 | Apache-2.0 |
| @finos/perspective-react | ^3.8.0 | a confirmar (pacote não instalado no ambiente de verificação; rodar `npm ci`) |
| @finos/perspective-viewer | ^3.8.0 | Apache-2.0 |
| @finos/perspective-viewer-d3fc | ^3.8.0 | Apache-2.0 |
| @finos/perspective-viewer-datagrid | ^3.8.0 | Apache-2.0 |
| @fontsource-variable/geist | ^5.3.0 | SIL Open Font License 1.1 (OFL-1.1) |
| @fontsource-variable/geist-mono | ^5.3.0 | SIL Open Font License 1.1 (OFL-1.1) |
| @supabase/supabase-js | ^2.106.1 | MIT |
| echarts | ^6.1.0 | Apache-2.0 |
| html-to-image | ^1.11.13 | MIT |
| lucide-react | ^1.16.0 | ISC |
| react | ^19.2.6 | MIT |
| react-dom | ^19.2.6 | MIT |
| react-is | ^19.2.6 | MIT |
| react-router-dom | ^7.15.1 | MIT |
| recharts | ^3.8.1 | MIT |
| socket.io-client | ^4.8.3 | MIT |
| styled-components | ^6.4.2 | MIT |

Os textos completos das licenças de cada pacote ficam no próprio pacote, em `node_modules`. A lista completa de dependências, inclusive as transitivas, está em `package-lock.json`.
