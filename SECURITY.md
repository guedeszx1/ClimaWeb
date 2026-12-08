# Política de Segurança

## Relatando uma vulnerabilidade

Se você descobrir uma vulnerabilidade de segurança no **ClimaWeb**, **não abra uma issue pública**.

Envie um relato privado aos mantenedores:
- **Contato:** `[TODO: inserir e-mail de segurança dos mantenedores]` ou utilize o recurso *Private Vulnerability Reporting* do GitHub, quando habilitado.

Inclua no relato:
- Descrição do problema e impacto potencial
- Passos para reprodução ou prova de conceito
- Versão/commit afetado, se aplicável

## Boas práticas para contribuidores

- Nunca envie arquivos `.env`, chaves privadas (`.key`, `.pem`), tokens do Telegram ou chaves de serviço do Supabase.
- Utilize exclusivamente variáveis de ambiente e os arquivos `.env.example` para configuração local.
