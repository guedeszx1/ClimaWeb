export const GUIDED_STEPS = [
  {
    id: 'pressao',
    numero: 1,
    titulo: 'Pressão atmosférica',
    panelIds: ['press'],
    orientacao:
      'Na análise rítmica de Monteiro, a pressão é o primeiro indicador de mudança sinótica. Procure quedas graduais (B, aproximação de cavado ou frente) seguidas de elevação rápida (A, entrada de alta pressão pós-frontal).',
    pergunta: 'O que uma subida rápida da pressão após um mínimo (B → A) costuma sinalizar?',
    opcoes: [
      { id: 'a', texto: 'Avanço de um sistema de alta pressão / massa de ar mais fria e densa', correta: true },
      { id: 'b', texto: 'Aquecimento convectivo isolado sem mudança de massa de ar', correta: false },
      { id: 'c', texto: 'Erro automático do barômetro da estação', correta: false }
    ],
    explicacao:
      'Correto: o ar mais frio e denso aumenta o peso da coluna atmosférica, elevando a pressão logo após a passagem frontal.'
  },
  {
    id: 'vento',
    numero: 2,
    titulo: 'Vento: direção e velocidade',
    panelIds: ['vel', 'dir'],
    orientacao:
      'Observe a faixa de cores da direção do vento junto à curva de velocidade. Em passagens frontais no Brasil, ventos de quadrante Norte/Noroeste (pré-frontais) giram abruptamente para Sul/Sudeste/Sudoeste com aumento de velocidade.',
    pergunta: 'Na faixa de direção do vento, qual mudança reforça a chegada de ar polar no Centro-Sul?',
    opcoes: [
      { id: 'a', texto: 'Giro persistente para os setores Sul (S), Sudeste (SE) ou Sudoeste (SO)', correta: true },
      { id: 'b', texto: 'Manutenção exclusiva de calmaria (C) por todo o episódio', correta: false },
      { id: 'c', texto: 'Ventos constantes de Norte sem variação de pressão', correta: false }
    ],
    explicacao:
      'Correto: a rotação para o quadrante Sul evidencia advecção de ar frio em superfície na retaguarda da frente.'
  },
  {
    id: 'chuva_umidade',
    numero: 3,
    titulo: 'Chuva, umidade e radiação global',
    panelIds: ['prec', 'ur', 'rad'],
    orientacao:
      'Compare as barras de chuva com a umidade relativa e a radiação solar global (MJ/m²). Como estações automáticas do INMET não medem nebulosidade visual, a radiação global substitui o painel de nebulosidade de Monteiro: ela cai bruscamente na passagem frontal ou ZCAS (céu encoberto) e volta a subir sob ar polar seco pós-frontal ou em bloqueios secos.',
    pergunta: 'Como a radiação solar global costuma se comportar entre a passagem de uma frente fria e a entrada do ar polar seco?',
    opcoes: [
      { id: 'a', texto: 'Cai na passagem frontal (nebulosidade e chuva) e sobe sob o céu claro do ar polar seco', correta: true },
      { id: 'b', texto: 'Permanece constante independentemente de nuvens ou chuvas', correta: false },
      { id: 'c', texto: 'Zera durante todo o inverno mesmo em dias sem nuvens', correta: false }
    ],
    explicacao:
      'Correto: a queda da radiação global diária marca a cobertura de nuvens na frente/ZCAS, enquanto o salto seguinte revela a abertura do céu sob ar seco pós-frontal.'
  },
  {
    id: 'temperatura',
    numero: 4,
    titulo: 'Resposta térmica (Tmáx, Tméd, Tmín)',
    panelIds: ['temp'],
    orientacao:
      'Verifique como as três curvas de temperatura respondem aos passos anteriores. Após a subida de pressão e giro do vento para Sul, Tmín e Tmáx declinam; em dias nublados chuvosos a amplitude (Tmáx − Tmín) encolhe; em bloqueios secos ela se alarga.',
    pergunta: 'Em qual situação a amplitude térmica diária (distância entre Tmáx e Tmín) costuma ser maior?',
    opcoes: [
      { id: 'a', texto: 'Sob ar seco e céu claro (alta radiação diurna e forte resfriamento noturno)', correta: true },
      { id: 'b', texto: 'Durante episódios de ZCAS com chuva e nuvens persistentes', correta: false },
      { id: 'c', texto: 'Apenas quando ocorre calmaria com umidade acima de 95%', correta: false }
    ],
    explicacao:
      'Correto: sem cobertura de nuvens e com baixa umidade, o aquecimento diurno e a perda radiativa noturna são máximos.'
  },
  {
    id: 'massa_ar',
    numero: 5,
    titulo: 'Síntese: sistema atmosférico',
    panelIds: ['massa'],
    orientacao:
      'Por fim, leia a faixa inferior de Sistema Atmosférico em conjunto com todos os painéis acima. Lembre que a classificação (mEc, mEa, mTa, mTc, mPa) representa o sistema dominante na macrorregião da estação.',
    pergunta: 'Como interpretar um dia em que os dados da estação sugerem frente fria, mas a faixa indica outra massa?',
    opcoes: [
      { id: 'a', texto: 'A faixa é uma classificação regional da macrorregião, podendo divergir em escala local/horária', correta: true },
      { id: 'b', texto: 'Os dados da estação automática devem ser descartados automaticamente', correta: false },
      { id: 'c', texto: 'Significa que não houve variação de pressão nem de vento', correta: false }
    ],
    explicacao:
      'Correto: confrontar a escala regional (faixa inferior) com o ritmo horário/diário local (curvas da estação) é a essência do método de Monteiro.'
  }
]
