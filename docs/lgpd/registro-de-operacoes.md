# Registro das Operações de Tratamento (ROPA)

> **MINUTA.** Base: art. 37 da LGPD (registro das operações de tratamento). Controlador: [CONTROLADOR]. Encarregado: [ENCARREGADO/DPO]. Revisado em [DATA].

| # | Atividade | Titulares | Dados pessoais | Finalidade | Base legal (art. 7º) | Operador(es) | Retenção | Fonte no código |
| :-- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Cadastro e login | Usuários | E-mail, nome de usuário, nome completo (opcional), senha (tratada pelo serviço de autenticação) | Criar e manter a conta | V (contrato) | Supabase | Enquanto a conta existir ([N] dias após exclusão, ver `retencao.md`) | `Login.jsx` (signUp, metadados `username` e `full_name`), `AuthContext.jsx` |
| 2 | Aprovação de cadastro | Usuários pendentes | E-mail do cadastro, identificador | Liberar o acesso ao painel de auditoria | IX (legítimo interesse) | Supabase; Telegram (ver `operadores.md`) | Ver `retencao.md` | `bot.py` (`check_pending_users`, `/users`) |
| 3 | Perfil e análises salvas | Usuários aprovados | Nome de usuário, nome completo, título, descrição e filtros das análises | Exibir o perfil e reutilizar análises | V (contrato) | Supabase | Enquanto a conta existir | `UserProfile.jsx`, tabela `user_saved_analyses` |
| 4 | Auditoria e métricas da IA | Auditores | Data da verificação. Identidade do auditor: não gravada pelo código atual [a confirmar no banco] | Medir o desempenho da IA | IV (pesquisa, com anonimização sempre que possível) | Supabase | Ver `retencao.md` | `AuditPanel.jsx` (`data_verificacao`) |
| 5 | Telemetria da VM | Administradores | Nenhum dado pessoal (CPU, memória e processos) | Monitorar a saúde do servidor | Não se aplica (sem dado pessoal) | Oracle Cloud | Não armazenado (tempo real) | `server.py` (`background_task`) |
| 6 | Logs do servidor | Usuários e administradores | Identificador de conexão em tempo real (sid). Sem e-mail nem corpo de requisição nos logs atuais | Diagnóstico | IX (legítimo interesse) | Oracle Cloud | [N] dias [a confirmar] | `server.py` (`print`) |
| 7 | Armazenamento no navegador | Visitantes e usuários | Preferência de tema; cache de registros públicos; sessão de login | Funcionamento do painel | Estritamente necessário ou funcional (sem consentimento) | Não há | Fim da sessão ou 5 minutos | `cookies.md` |
| 8 | Comandos administrativos do bot | Administradores | E-mail de usuários exibido no chat de administração | Aprovar e recusar cadastros | IX (legítimo interesse) | Telegram | Histórico do chat (conforme o Telegram) | `bot.py` (`/users`) |
| 9 | Métricas de acesso (opcional) | Visitantes e usuários que aceitarem | Páginas visitadas, data e informações técnicas do navegador, conforme o provedor escolhido. Nenhum provedor configurado hoje | Entender o uso da plataforma e melhorar o serviço | I (consentimento), exigido para provedor com cookies | Nenhum hoje. Ao configurar: Umami (própria VM, sem novo operador), Plausible ou Google Analytics (ver `operadores.md`) | Conforme o provedor [a confirmar] | `src/privacy/` (previsto, T60). Banner e preferências: previstos |

## Notas

- O registro deve ser atualizado a cada nova funcionalidade que trate dado pessoal.
- A atividade 2 e a 8 enviam e-mail a um terceiro (Telegram). Isso está em revisão: a proposta é reduzir o dado enviado (por exemplo, mostrar só o nome de usuário). Ver `privilegios-administrativos.md`.
- Não há dados de pagamento, de saúde ou de crianças (ver `docs/negocios/nao-se-aplica.md`).
