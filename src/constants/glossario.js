export const GLOSSARIO = {
  'mEc': {
    nome: 'Massa Equatorial Continental',
    carac: 'Quente e extremamente úmida',
    origem: 'Região Amazônica',
    atuacao: 'Domina grande parte do país no verão, causando chuvas de fim de tarde intensas e calor. Recua bastante no inverno.',
    cor: '#009E73'
  },
  'mEa': {
    nome: 'Massa Equatorial Atlântica',
    carac: 'Quente e úmida',
    origem: 'Oceano Atlântico Norte (próximo à Linha do Equador)',
    atuacao: 'Atua no litoral norte e nordeste do Brasil, trazendo ventos úmidos e chuvas frequentes para essa faixa.',
    cor: '#56B4E9'
  },
  'mTa': {
    nome: 'Massa Tropical Atlântica',
    carac: 'Quente e úmida',
    origem: 'Oceano Atlântico Sul (próximo ao Trópico de Capricórnio)',
    atuacao: 'Atua durante todo o ano sobre o litoral brasileiro, trazendo umidade e ventos constantes para o Sudeste, Sul e Nordeste.',
    cor: '#E69F00'
  },
  'mTc': {
    nome: 'Massa Tropical Continental',
    carac: 'Quente e seca',
    origem: 'Depressão do Chaco (fronteira Paraguai/Argentina)',
    atuacao: 'Gera períodos de calor intenso e baixíssima umidade do ar no Centro-Oeste, Sudeste e Sul, especialmente no fim do inverno.',
    cor: '#D55E00'
  },
  'mPa': {
    nome: 'Massa Polar Atlântica',
    carac: 'Fria e úmida',
    origem: 'Oceano Atlântico Sul (alta latitude, perto da Antártida)',
    atuacao: 'Causa frentes frias, declínio acentuado de temperatura, geadas no Sul/Sudeste e friagem no sul da Amazônia.',
    cor: '#0072B2'
  },
  'Não Informada': {
    nome: 'Massa não identificada',
    carac: 'Sem classificação no banco de dados',
    origem: 'Indeterminada',
    atuacao: 'Período sem registro ou análise descritiva conclusiva.',
    cor: '#9AA0A6'
  }
}

export function normalizeMass(mass) {
  return mass && GLOSSARIO[mass] ? mass : 'Não Informada'
}
