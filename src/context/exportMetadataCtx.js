import { createContext } from 'react'

export const ExportMetadataContext = createContext({
  section: 'Visão Geral',
  periodStart: '',
  periodEnd: '',
  periodLabel: 'Todo o período',
  n: 0,
  filtersSummary: 'Sem filtros restritivos (recorte completo)'
})
