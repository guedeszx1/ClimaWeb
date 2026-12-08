# Consentimento e Aceite nos Termos

> **MINUTA.** Base: art. 7º, I, e art. 8º da LGPD (texto em https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm). Revisão jurídica pendente.

Há dois tipos de aceite na plataforma. Eles são separados.

## 1. Aceite dos termos e da privacidade (contratual)

No formulário de cadastro (`src/components/Login.jsx`), o usuário confirma que leu os **Termos de Uso** e a **Política de Privacidade**, com links. A caixa não vem marcada, e sem o aceite o cadastro não é enviado. Ao cadastrar, o sistema grava nos metadados da conta a versão aceita (`terms_accepted_version` e `privacy_accepted_version`) e a data do aceite (`legal_accepted_at`).

Esse aceite é uma condição contratual (base do art. 7º, V). Ele não é consentimento para métricas.

## 2. Consentimento para métricas de acesso (opcional, implementado no código)

Métricas de acesso só são coletadas com consentimento (art. 7º, I). O comportamento abaixo foi conferido no código em 2026-11-17.

**Arquivos**: `src/privacy/consent.js` (regra de consentimento e versão), `src/privacy/analytics.js` (adaptadores Umami, Plausible e GA4), `src/components/CookieBanner.jsx` (aviso), painel de preferências em `src/components/LegalPage.jsx` (página Cookies) e link no `src/components/LegalFooter.jsx`.

**Testes**: `scripts/test_consent.mjs` (6 testes: padrão desligado, persistência da escolha, troca de versão pede nova escolha, revogação mantém os necessários). Rodam na CI.

- **Padrão**: métricas desligadas. Nenhum script de métricas é carregado antes da escolha.
- **Aviso**: aparece na primeira visita, e só se um provedor estiver configurado. Dois botões com o mesmo destaque, "Aceitar métricas" e "Recusar". Não há caixa pré-marcada. Há os links "Personalizar" e "Privacidade".
- **Esc**: fecha o aviso sem registrar decisão. Ele volta ao recarregar a página.
- **Escolha guardada**: na chave `climaweb_consent` do `localStorage`, com `versao` (versão da política), `metricas` (verdadeiro ou falso) e `decided_at` (data da decisão). `necessarios` é sempre verdadeiro e não pode ser desligado.
- **Mudança de versão**: a versão vem do campo `versao` do frontmatter de `privacidade.md` e de `cookies.md`. Ao mudar qualquer um deles, a escolha é pedida de novo. Enquanto um dos dois for `minuta`, a versão cai na constante de fallback.
- **Revogação**: pelo painel "Preferências de cookies e métricas" na página Cookies, ou pelo link no rodapé. Ao revogar, a plataforma para de enviar e remove o script do provedor. Para GA4, desativa a coleta, define o consentimento como negado e tenta apagar os cookies `_ga` e `_ga_<ID>`.
- **Sem provedor configurado**: não há aviso, não há script e não há envio. Esse é o estado atual.

**Revogação**: ao revogar, a plataforma grava a opção de não-rastreamento do provedor (`umami.disabled` ou `plausible_ignore`) e, se um script já estava carregado, recarrega a página. A plataforma também verifica o consentimento antes de cada visualização. Testado em `scripts/test_consent.mjs` (opt-out aplicado e removido).

Legítimo interesse (art. 7º, IX) só seria avaliado para um provedor sem cookies, e a decisão cabe ao controlador. O código atual pede consentimento para qualquer provedor.

**Estado de implantação**: o código existe no repositório, mas nenhum provedor está configurado em produção. Por isso, nenhuma métrica é coletada hoje.

## 3. Crianças

A plataforma não é destinada a menores. A idade mínima para cadastro é [IDADE MÍNIMA — a definir pelo controlador] [a confirmar com revisão jurídica, art. 14 da LGPD].
