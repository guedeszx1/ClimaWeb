# Contribuindo para o ClimaWeb

Agradecemos o interesse em contribuir com o **ClimaWeb**! Este repositório contém o frontend público da plataforma. Ele segue padrões científicos e de engenharia voltados à reprodutibilidade e clareza.

## Antes de começar

- Leia o [`README.md`](README.md).
- Verifique as issues e pull requests abertos para evitar trabalho duplicado.
- Respeite o [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).

## Fluxo de contribuição

1. Faça um *fork* do repositório e crie uma branch a partir da `main`:
   ```bash
   git checkout -b feat/minha-contribuicao
   ```
2. Faça alterações focadas e bem testadas.
3. Nunca inclua arquivos `.env`, chaves privadas, tokens, IDs pessoais ou dumps locais no commit.
4. Execute as verificações locais antes de abrir o PR:
   ```bash
   npm ci
   npx eslint src
   npm run build
   node --test scripts/*.mjs
   ```
5. Abra um Pull Request preenchendo o template padrão e descrevendo o motivo científico ou técnico da mudança.

## Padrões de código

- React 19, componentes funcionais, paleta e tipografia (`Geist` / `Geist Mono`) documentadas em [`DESIGN.md`](DESIGN.md), mantendo acessibilidade (contraste WCAG AA e rótulos textuais para daltonismo).
