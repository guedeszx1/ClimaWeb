# Operadores e Terceiros

> **MINUTA.** Verificado em 2026-11-17 nas fontes indicadas. Não é parecer jurídico. O contrato ou DPA é firmado pelo controlador; itens marcados "a confirmar" dependem disso.

| Fornecedor | Papel | Dados tratados | Localização | Contrato / DPA | Fontes verificadas |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Supabase** | Operador: autenticação e banco de dados | Atividades 1, 2, 3, 4 do ROPA | Região escolhida no projeto: [a confirmar: REGIÃO DO PROJETO]. A região controla onde ficam o Postgres, o Auth e o Storage, mas não torna a aplicação conforme por si só. | DPA publicado em https://supabase.com/legal/dpa, aplicável pelos termos de serviço. Confirmar qual versão vale para a conta. | https://supabase.com/legal/dpa ; https://supabase.com/docs/guides/security/gdpr-compliance ; https://supabase.com/regions ; https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq |
| **Oracle Cloud** | Operador: hospedagem da máquina virtual | Logs do servidor e arquivos da aplicação | Região da VM: [a confirmar]. A Oracle opera regiões no Brasil (São Paulo e Vinhedo, segundo o anúncio de 2021). | DPA de serviços Oracle (inclui cláusulas para o Brasil) e anexo de transferência de dados. Confirmar a versão vigente. | https://www.oracle.com/news/announcement/oracle-opens-second-brazilian-cloud-region-2021-05-12/ ; https://www.oracle.com/contracts/docs/data-transfer-annex-v060225.pdf ; https://www.oracle.com/contracts/ |
| **Telegram** | Plataforma que recebe dados por meio do bot de administração. Classificação (operador ou terceiro) a definir pelo controlador. | E-mails de cadastro enviados ao chat de administração (atividades 2 e 8) | Não confirmado. Verificar na política do Telegram. | Termos do Telegram para desenvolvedores de bot. O bot não tem DPA próprio com o Telegram. [a confirmar] | https://telegram.org/privacy ; https://telegram.org/tos/bot-developers ; https://telegram.org/privacy-tpa |
| **GitHub** | Hospedagem do código-fonte | Nenhum dado de usuário da plataforma. Nomes de autores em commits são públicos quando o repositório é público. | Não confirmado | Termos do GitHub. [a confirmar] | [a confirmar] |
| **INMET e cartas sinóticas oficiais** | Fonte de dados públicos (não é operador) | Nenhum dado pessoal | Não se aplica | Condições de uso da fonte | [a confirmar: URL oficial de uso de dados do INMET] |

## Provedores de métricas (opcionais, nenhum configurado hoje)

Só entram em uso se o usuário aceitar as métricas e o controlador configurar um provedor. Enquanto isso, nenhum deles recebe dados.

| Provedor | Papel | Dados | Localização | Transferência internacional | Fontes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Umami** (self-hosted na VM do projeto) | Operador: nenhum novo, pois a ferramenta roda na infraestrutura do próprio projeto | Páginas visitadas e métricas agregadas, conforme a configuração | Mesma VM (região [a confirmar]) | Não há, se a instância ficar no próprio servidor | https://umami.is [a confirmar] |
| **Plausible** | Operador: fornecedor do serviço em nuvem [DPA a confirmar pelo controlador] | Páginas visitadas, data e informações técnicas sem identificação pessoal, conforme a documentação do fornecedor | Hospedagem na UE, segundo o fornecedor [a confirmar] | A confirmar, conforme a localização escolhida | https://plausible.io/data-policy |
| **Google Analytics 4** | Operador: Google [DPA a confirmar pelo controlador] | Identificadores de cookies (`_ga`, `_ga_<ID>`) e dados de navegação | Não confirmado nas páginas oficiais. Fontes secundárias indicam processamento nos EUA | **Sim**: transferência para os EUA. Exige mecanismo previsto no art. 33 da LGPD [a confirmar] | [a confirmar nas páginas oficiais do Google] |

## Observações para o controlador

1. **Telegram recebe e-mails de cadastro.** Isso é uma transferência de dados pessoais para um terceiro, fora do controle da plataforma. A proposta é enviar apenas o nome de usuário e um identificador do cadastro, e manter o e-mail só no painel. Decisão pendente.
2. **Não está confirmado** se a conta Supabase usada aceita um DPA assinado em separado e qual é a lista atual de subprocessadores. Conferir em https://supabase.com/legal/dpa.
3. **Transferência internacional**: o Supabase e a Oracle podem processar dados fora do Brasil conforme a região e os subprocessadores. Verificar as cláusulas de transferência antes de fechar a política de privacidade.
