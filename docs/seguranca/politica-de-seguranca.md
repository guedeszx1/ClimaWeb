# Política de Segurança da Informação

> **MINUTA.** Responsável: [RESPONSÁVEL PELA SEGURANÇA]. Revisada em [DATA].

## 1. Objetivo

Proteger os dados pessoais e a integridade dos dados científicos da plataforma, com medidas proporcionais ao risco. Esta política vale para o código, a infraestrutura, o banco de dados, o bot de administração e os acessos de equipe.

## 2. Estado atual (o que está implementado)

| Controle | Situação | Evidência |
| :--- | :--- | :--- |
| Autenticação por token de sessão para o painel em tempo real | Implementado | `AdminBackend/server.py` (`verificar_jwt_local`, `SOCKET_AUTH_REQUIRED`) |
| Lista de administradores do bot | Implementado (depende de `TELEGRAM_ADMIN_IDS`) | `AdminBackend/bot.py` (`eh_admin`) |
| Bot restrito ao chat configurado | Implementado | `AdminBackend/bot.py` |
| Origens permitidas (CORS) por configuração | Implementado. Em produção, depende de `ALLOWED_ORIGINS` | `AdminBackend/server.py` |
| HTTPS com redirecionamento | Implementado no template do Nginx | `climaweb_nginx.conf.template` |
| Segredos fora do git | Implementado no arquivo atual. Histórico reescrito em 2026-11-17. Rotação pendente | Changelog de 2026-11-16 e 2026-11-17 |
| Políticas de acesso ao banco (RLS) | Parcial. Reforço (migração 0002) ainda não aplicado em produção | `supabase/migrations/0002_rls_hardening.sql` |
| Testes automatizados do backend | Implementado (21 testes) | `AdminBackend/tests/` |
| Lint e build em CI | Implementado | `.github/workflows/ci.yml` |

## 3. Controles em implantação

Rate limiting, cabeçalhos de segurança no Nginx, auditoria estruturada de ações administrativas, varredura de dependências e de segredos no CI. Cada um tem responsável e prazo no plano de trabalho do projeto. Não tratar como implementado enquanto não houver evidência.

## 4. Princípios

- **Menor privilégio**: cada perfil acessa só o necessário (`docs/seguranca/privilegios-administrativos.md`).
- **Segredos fora do repositório**: valores reais só em `.env` local ignorado pelo git. Nunca em código, teste, documentação ou changelog.
- **Dados pessoais mínimos**: coletar só o necessário (ver `docs/lgpd/registro-de-operacoes.md`).
- **Mudança revisada**: toda alteração passa por revisão antes do merge (`revisao-de-codigo.md`).

## 5. Responsabilidades

- Responsável pela segurança: [RESPONSÁVEL].
- Encarregado (DPO): [ENCARREGADO/DPO].
- Administradores da VM e do banco: [A DEFINIR].

## 6. Incidentes e vulnerabilidades

Veja `resposta-a-incidentes.md`, `notificacao-de-incidentes.md` e `gestao-de-vulnerabilidades.md`.

## 7. Revisão

Esta política é revisada a cada mudança relevante de arquitetura e pelo menos uma vez por ano.
