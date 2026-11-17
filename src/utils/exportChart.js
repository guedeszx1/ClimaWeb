import { exportPublicationPng } from './exportHelpers'

/**
 * Legacy compatibility wrapper — delegates to unified light-theme publication PNG exporter.
 */
export const downloadChartAsPng = (elementId, fileName, onError) => {
  const node = document.getElementById(elementId)
  if (!node) {
    if (onError) onError('Elemento do gráfico não encontrado para exportação.')
    return
  }

  exportPublicationPng({
    description: fileName || 'grafico',
    title: fileName || 'Gráfico ClimaWeb',
    domNode: node
  }).catch((err) => {
    console.error('Error generating image:', err)
    if (onError) onError('Erro ao exportar o gráfico. Tente novamente.')
  })
}
