---
versao: "rascunho-2026-11-17"
status: minuta
---

# Segurança e Divulgação Responsável

> **MINUTA — requer revisão jurídica.** Versão de [DATA DA VERSÃO].

Se você encontrou uma falha de segurança no ClimaWeb, avise-nos antes de divulgá-la publicamente.

## Como reportar

- Escreva para [E-MAIL DE CONTATO] com o assunto "Segurança ClimaWeb".
- Descreva o problema, os passos para reproduzi-lo e o impacto que você imagina.
- Não acesse dados de outros usuários além do necessário para demonstrar a falha, e não altere nem apague dados.

O mesmo canal consta no arquivo `SECURITY.md` do repositório.

## O que fazemos

- Confirmamos o recebimento em até [PRAZO DE CONFIRMAÇÃO].
- Avaliamos e informamos o andamento. O prazo para correção depende da gravidade e está em `docs/seguranca/gestao-de-vulnerabilidades.md`.
- Creditamos quem reportou, se você quiser.

## Escopo

Estão no escopo a aplicação web, o backend e o bot de administração. Não estão no escopo ataques de negação de serviço, engenharia social contra pessoas e testes em serviços de terceiros.

## Boas práticas que adotamos

Controle de acesso por perfil (lista de administradores no bot e políticas do banco; o reforço de RLS ainda não está em produção), validação do token de sessão na conexão em tempo real e acesso por HTTPS. Os controles em implantação estão listados em `docs/seguranca/politica-de-seguranca.md`.
