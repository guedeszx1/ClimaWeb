---
versao: "rascunho-2026-11-17"
status: minuta
---

# Transparência sobre o uso de Inteligência Artificial

> **MINUTA — requer revisão jurídica e validação científica.** Versão de [DATA DA VERSÃO].

## O que a IA faz

Segundo a documentação do projeto, a classificação das massas de ar é feita por um modelo de inteligência artificial a partir de cartas sinóticas de superfície. O código do classificador não faz parte deste repositório, por isso a descrição técnica do modelo deve ser confirmada pelo responsável técnico [a confirmar]. A IA estima a massa de ar predominante em cada macrorregião do Brasil. As cinco massas são: equatorial continental (mEc), equatorial atlântica (mEa), tropical atlântica (mTa), tropical continental (mTc) e polar atlântica (mPa).

[DESCREVER O MODELO: arquitetura, insumos e período de treinamento. A confirmar pelo responsável técnico.]

## Revisão humana

Cada classificação da IA pode ser auditada. Um especialista compara a estimativa com a carta oficial e confirma ou corrige a massa de ar. A classificação final mostrada na plataforma é a do especialista, quando há auditoria. A estimativa original da IA é mantida para medir o desempenho do modelo.

## Taxa de acerto

A taxa de acerto é calculada apenas sobre os registros auditados. Ela é sempre apresentada com o número de registros auditados (n) e o denominador usado.

- Taxa de acerto atual: [TAXA] %, com n = [N] registros auditados de [TOTAL] registros. [ATUALIZAR A CADA REVISÃO].
- Intervalo de confiança: calculado pelo método de Wilson, quando exibido.

Os registros ainda não auditados aparecem como "100% IA (Não Validado)" e não entram na taxa.

## Limitações

- A IA pode errar, sobretudo em transições entre massas, em dias de classificação incerta e em áreas de fronteira entre macrorregiões.
- A classificação por macrorregião é uma simplificação de um fenômeno contínuo.
- A plataforma não substitui previsão oficial nem alerta meteorológico.

## Como contestar uma classificação

Se você identificar uma classificação incorreta, escreva para [E-MAIL DE CONTATO] com a data, a região e a carta de referência. [DESCREVER O PROCEDIMENTO DE REAVALIAÇÃO E O PRAZO DE RESPOSTA, A DEFINIR PELO CONTROLADOR].

## Dados pessoais

A IA não trata dados pessoais. Ela recebe apenas as cartas sinóticas, que são dados públicos.
