# Política de Retenção

> **MINUTA.** Os valores marcados como "proposta" devem ser aprovados pelo controlador. Nenhum prazo foi definido pela equipe técnica.

| Dado | Retenção proposta | Justificativa | Como é eliminado |
| :--- | :--- | :--- | :--- |
| Conta ativa (e-mail, nome de usuário, nome completo, perfil) | Enquanto a conta existir | Necessária para o serviço | Pelo titular (excluir conta) |
| Conta excluída | Eliminação imediata dos dados pessoais | Não há base legal para guarda | Endpoint do backend `/api/conta/excluir` (previsto, **ainda não implementado** em 2026-11-17): deverá remover o perfil, as análises salvas e a credencial em `auth.users`, com a chave de serviço que nunca vai ao navegador. A função `delete_my_account` da migração 0004 (não aplicada) cuida dos dados do banco |
| Cadastro pendente ou recusado sem aprovação | Proposta: [N] dias (sugestão: 90) | Tempo razoável para moderação, sem guardar cadastros que não foram usados | Função `purge_stale_pending_profiles` (migração 0004, não aplicada) remove só a linha de `perfis`. Remover também a credencial em `auth.users` está **pendente** (rotina no backend com a chave de serviço) |
| Análises salvas | Enquanto a conta existir | Pertencem ao titular | Com a conta |
| Registros de auditoria de IA | Mantidos sem identificação do titular | Registro científico da acurácia do modelo (base: pesquisa, art. 7º, IV) | Sem identificação; eliminação não se aplica |
| Logs do servidor | Proposta: [N] meses (sugestão: 6) | Diagnóstico e segurança | Rotação de logs na VM [a confirmar] |
| Registros de eventos de segurança (auditoria de acesso) | Proposta: [N] meses (sugestão: 12) | Investigação de incidentes | Rotina `purge_audit_log` (migração 0004, a criar) |
| Cache no navegador | 5 minutos ou até fechar a aba | Desempenho | Automático |

## Cronograma de limpeza

A rotina de purga deve rodar por agendamento. Se o plano do Supabase não tiver `pg_cron` disponível, a execução fica a cargo de um cron na VM. Confirmar a disponibilidade no plano [a confirmar].

## Revisão

Esta política é revisada a cada alteração de finalidade ou de fornecedor, e pelo menos uma vez por ano.
