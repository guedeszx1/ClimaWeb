---
versao: "rascunho-2026-11-17"
status: minuta
---

# Cookies e Armazenamento no Navegador

> **MINUTA — requer revisão jurídica.** Versão de [DATA DA VERSÃO].

A plataforma não define cookies próprios. Ela usa o armazenamento local do navegador (`localStorage` e `sessionStorage`) nos casos da seção 1. Métricas de acesso são opcionais e só funcionam se você aceitar (seção 2).

## 1. Armazenamento

| Chave | Onde fica | Quem grava | Para que serve | Duração | Precisa de aceite? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Sessão de autenticação (chave `sb-…-auth-token`) | `localStorage` | Biblioteca do Supabase | Manter você logado | Até sair da conta ou a sessão expirar | Não (necessário para o login) |
| `climaweb-registros-cache-v1` | `sessionStorage` | A plataforma | Guardar por 5 minutos os registros públicos já carregados | Até fechar a aba, ou 5 minutos | Não |
| `climaweb-theme` | `localStorage` | A plataforma | Lembrar o tema claro ou escuro escolhido | Até você apagar os dados do site | Não. É preferência, não é usada para medir visitas |
| `climaweb_consent` | `localStorage` | A plataforma | Guardar a sua escolha sobre métricas, a versão da política e a data da decisão | Até você apagar os dados do site | Não. É o registro da própria escolha |

O armazenamento de sessão é o comportamento padrão da biblioteca `supabase-js` (documentação de autenticação do Supabase: https://supabase.com/docs/reference/javascript/auth). O nome exato da chave depende do projeto [a confirmar].

## 2. Métricas de acesso (opcionais)

Métricas de acesso registram quais páginas são visitadas, para melhorar a plataforma. **Nada é enviado sem o seu aceite.**

### O que você vê

- O aviso aparece na primeira visita, **somente quando um provedor de métricas estiver configurado** no site. Hoje nenhum está configurado, e o aviso não aparece.
- Há dois botões, com o mesmo destaque: **Aceitar métricas** e **Recusar**. Não há nenhuma opção marcada antes da sua decisão.
- Há também os links **Personalizar** (esta página) e **Privacidade**.
- Se você fechar o aviso com a tecla Esc, nenhuma decisão é registrada. O aviso só fica escondido até a página ser recarregada.

### Como mudar ou revogar

- Na página **Cookies**, o painel "Preferências de cookies e métricas" permite ativar, desativar e revogar a escolha a qualquer momento.
- No rodapé de todas as páginas, o link **Preferências de cookies** leva a esse painel.
- Ao revogar, a plataforma para de enviar métricas. Você também pode apagar os dados do site no navegador.

### O que acontece por trás

- Nenhum script de métricas é carregado antes de você aceitar e de existir um provedor configurado.
- Quando você aceita, o script do provedor é carregado. Quando você recusa ou revoga, a plataforma remove esse script e não envia mais nenhuma visualização de página.
- Ao revogar, a plataforma também grava a opção de não-rastreamento do provedor no seu navegador (`umami.disabled` para o Umami e `plausible_ignore` para o Plausible). Se um script de métricas já estava carregado, a página é recarregada, para que ele não continue ativo.
- Para o Google Analytics 4, a plataforma também desativa a coleta e tenta apagar os cookies `_ga` e `_ga_<ID>`. A plataforma só consegue apagar os cookies que o próprio navegador permite alterar por script.

### Provedores possíveis

O provedor ainda **não foi escolhido**. A configuração é feita por variáveis de ambiente, sem valores neste documento.

| Provedor | Cookies no navegador | Observações | Fonte |
| :--- | :--- | :--- | :--- |
| Umami (instalado na própria infraestrutura do projeto) | Nenhum, segundo a documentação do projeto [a confirmar em umami.is]. Usa a opção `umami.disabled` no navegador quando você recusa | Dados ficam na infraestrutura do próprio projeto | https://umami.is [a confirmar] |
| Plausible | Nenhum. O próprio Plausible afirma que análises não exigem banner de cookies. Usa a opção `plausible_ignore` no navegador quando você recusa | Localização dos dados depende do serviço escolhido [a confirmar] | https://plausible.io/data-policy |
| Google Analytics 4 | `_ga` e `_ga_<ID>`. Duração [a confirmar nas páginas oficiais do Google; fontes secundárias citam até 2 anos] | Os dados podem ser processados fora do Brasil, inclusive nos EUA. A plataforma só envia dados após o seu aceite e com o modo de consentimento do Google [a confirmar nas páginas oficiais do Google] | [a confirmar nas páginas oficiais do Google] |

## 3. Quando esta página muda

Se um novo provedor ou um novo armazenamento for adicionado, esta página é atualizada antes. A versão da política vem do campo `versao` desta página e da Política de Privacidade. Quando ela muda, a plataforma pede a sua escolha de novo.
