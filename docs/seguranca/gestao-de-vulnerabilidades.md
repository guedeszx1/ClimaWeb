# Gestão de Vulnerabilidades

> **MINUTA.** Prazos são propostas, a aprovar pelo responsável de segurança.

## Entrada de relatos

Relatos entram pelo canal descrito em `SECURITY.md` e na página de segurança do painel (`seguranca.md`). O relator não deve divulgar a falha antes da correção.

## Triagem e prazos propostos

| Gravidade (CVSS ou avaliação) | Confirmação ao relator | Correção proposta |
| :--- | :--- | :--- |
| Crítica | Em até 2 dias úteis | Em até 7 dias |
| Alta | Em até [N] dias úteis | Em até 30 dias |
| Média | Em até [N] dias úteis | No ciclo seguinte |
| Baixa | Em até [N] dias úteis | Pelo fluxo normal |

## Dependências

- Atualizar bibliotecas com vulnerabilidades conhecidas. Rodar `npm audit` (frontend) e `pip-audit` (backend) antes de cada release.
- Vulnerabilidades altas e críticas em dependência bloqueiam o merge quando o CI estiver configurado para isso [a confirmar].

## CI (estado)

Configurado hoje: lint, build e testes (`.github/workflows/ci.yml`). Em implantação: varredura de dependências, varredura de segredos e análise estática. Não tratar como ativos até haver evidência de execução.

## Registro

Cada vulnerabilidade corrigida entra no changelog, sem detalhes que permitam explorar versões antigas.
