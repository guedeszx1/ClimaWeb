---
versao: "rascunho-2026-11-17"
status: minuta
---

# Política de Privacidade

> **MINUTA — requer revisão jurídica antes de publicação.** Os campos entre colchetes são placeholders a preencher pelo controlador. Versão de [DATA DA VERSÃO].

Esta política explica como o ClimaWeb trata dados pessoais, em conformidade com a Lei nº 13.709/2018 (LGPD).

## 1. Controlador e contato

- **Controlador**: [CONTROLADOR] — [CNPJ/INSTITUIÇÃO].
- **Encarregado (DPO)**: [ENCARREGADO/DPO].
- **Contato para titulares**: [E-MAIL DE CONTATO].

## 2. Quais dados tratamos

| Dado | Quando é coletado | Finalidade |
| :--- | :--- | :--- |
| E-mail | Cadastro e login | Identificar a conta, enviar comunicações de acesso e permitir a aprovação do cadastro |
| Nome de usuário | Cadastro | Identificar a conta no painel e no login |
| Nome completo | Cadastro (opcional, conforme o formulário) | Exibir no perfil |
| Senha | Cadastro e login | Autenticação. A senha é tratada pelo serviço de autenticação do fornecedor (ver item 6) |
| Análises salvas | Quando você salva um recorte de filtros | Reutilizar o recorte. Inclui título, descrição e os filtros escolhidos |
| Registros de auditoria | Quando um auditor valida ou corrige uma classificação | Medir a taxa de acerto da IA. O registro guarda a data da verificação. A identidade do auditor não é gravada pelo código atual [a confirmar no banco] |
| Preferência de tema | Quando você troca o tema | Lembrar a escolha no próprio navegador |
| Endereço IP | Ao conectar ao servidor e ao painel em tempo real | Segurança e limitação de acessos. Fica nos registros do servidor web e do backend ([a confirmar: período de retenção]) |
| Registros de segurança | Eventos de autenticação, ações administrativas, aprovações e limites de acesso | Investigar abusos e incidentes. Os identificadores de usuário são pseudonimizados por HMAC-SHA256 com a chave `LOG_HASH_KEY` do ambiente (obrigatória em produção). Pseudonimização não é anonimização: quem tem a chave ainda consegue associar o registro à pessoa |
| Métricas de acesso (opcionais) | Só se você aceitar as métricas no banner ou na página Cookies | Entender quais páginas são mais usadas e melhorar a plataforma. Quando configurado, o provedor pode registrar páginas visitadas, data e informações técnicas do navegador, conforme o provedor escolhido [a confirmar] | Nada é coletado sem o seu aceite. Você pode revogar a qualquer momento |

Não coletamos dados de pagamento, dados sensíveis (art. 5º, II, da LGPD) nem dados de crianças.

Os dados meteorológicos (registros do INMET, cartas sinóticas e classificações de massas de ar) não são dados pessoais. Eles são de domínio público ou derivados de fontes públicas.

## 3. Finalidades e bases legais (art. 7º da LGPD)

| Finalidade | Base legal |
| :--- | :--- |
| Criar e manter sua conta e prestar o serviço | Execução de contrato ou de procedimentos preliminares (art. 7º, V) |
| Aprovar o acesso ao painel de auditoria | Legítimo interesse, para proteger a base de dados contra registros indevidos (art. 7º, IX) |
| Pesquisa acadêmica sobre classificação de massas de ar | Estudos por órgão de pesquisa, com anonimização sempre que possível (art. 7º, IV) |
| Registros de segurança e auditoria de acessos | Cumprimento de obrigação legal ou regulatória (art. 7º, II) e legítimo interesse (art. 7º, IX). [a confirmar pelo controlador] |
| Comunicações opcionais | Consentimento (art. 7º, I), quando houver |
| Métricas de acesso (opcionais) | Consentimento (art. 7º, I), exigido para qualquer provedor que use cookies. Para um provedor sem cookies, o controlador pode avaliar legítimo interesse (art. 7º, IX), mas o padrão da plataforma é pedir consentimento |

## 4. Como compartilhamos e quem trata os dados em nosso nome

Usamos fornecedores (operadores, art. 39 da LGPD) para operar o serviço. A lista completa está em `docs/lgpd/operadores.md` do repositório e resumida abaixo:

- **Supabase**: autenticação e banco de dados da plataforma.
- **Oracle Cloud**: hospedagem da máquina virtual onde a plataforma roda.
- **Telegram**: canal de administração. Quando alguém se cadastra, o e-mail do cadastro é enviado a um chat privado de administradores.
- **GitHub**: hospedagem do código-fonte. Não guarda dados de usuários da plataforma.
- **Provedor de métricas (opcional)**: só entra em uso se você aceitar as métricas e o provedor estiver configurado. Hoje nenhum provedor está configurado. Os provedores possíveis e seus dados estão em `cookies.md` (seção 2).

Os registros de auditoria guardam a data da verificação e as classificações. O código atual não grava a identidade do auditor [a confirmar no banco]. Se essa identidade passar a ser gravada, esta política será atualizada antes.

## 5. Transferência internacional

Alguns fornecedores podem processar dados fora do Brasil. As garantias contratuais de cada fornecedor estão em `docs/lgpd/operadores.md`. [a confirmar: região de armazenamento de cada serviço].

Se o provedor de métricas for o Google Analytics, os dados podem ser processados fora do Brasil, inclusive nos Estados Unidos. Isso depende de mecanismo de transferência previsto no art. 33 da LGPD [a confirmar]. Ferramentas instaladas na própria infraestrutura do projeto não transferem dados para terceiros.

## 6. Segurança

Adotamos medidas técnicas e administrativas para proteger os dados: controle de acesso por perfil, lista de administradores no bot, políticas de acesso ao banco (RLS, cuja revisão reforçada ainda não está aplicada em produção [a confirmar]), validação do token de sessão na conexão em tempo real e acesso por HTTPS. Os eventos de segurança são registrados em log estruturado no código do backend, com os identificadores pseudonimizados. A chave de pseudonimização deve estar configurada no ambiente de produção [a confirmar]. A criptografia em repouso e em trânsito e o hash de senhas dependem do fornecedor de autenticação: [a confirmar com a documentação do fornecedor].

## 7. Retenção

Mantemos os dados pelo tempo necessário para a finalidade. Os prazos estão em `docs/lgpd/retencao.md`. Resumo: [N] meses para registros de segurança e cadastros não aprovados, [N] anos para dados de pesquisa anonimizados. Cadastros pendentes ou recusados que não forem aprovados serão removidos, junto com a credencial de login, após o prazo definido. Esse procedimento ainda não está implantado. [PRAZOS A DEFINIR PELO CONTROLADOR].

## 8. Seus direitos (art. 18 da LGPD)

Você pode pedir: confirmação do tratamento; acesso aos seus dados; correção; anonimização, bloqueio ou eliminação de dados desnecessários; portabilidade; informação sobre compartilhamentos; revogação do consentimento, quando for a base usada.

Para isso, use a página **Minha conta** (baixar seus dados e excluir a conta) ou escreva para [E-MAIL DE CONTATO]. A exclusão da conta será feita por um endpoint do backend, que removerá o cadastro, as análises salvas e a credencial de login. Até essa implantação, a exclusão ainda não remove a credencial de login [a confirmar: data de implantação]. Respondemos em até [PRAZO]. O procedimento está em `docs/lgpd/direitos-dos-titulares.md`.

## 9. Menores

A plataforma não é destinada a menores de idade. Se identificarmos dados de menores, eles serão eliminados.

## 10. Incidentes

Em caso de incidente de segurança que possa causar risco ou dano relevante aos titulares, comunicaremos a ANPD e os titulares no prazo previsto na regulamentação. Veja também a página de segurança.

## 11. Alterações

Podemos atualizar esta política. Mostraremos a data da versão no rodapé e, quando a mudança for relevante, avisaremos na plataforma.
