import InmetCorrelacao from './InmetCorrelacao'
import ClimaCharts from './ClimaCharts'

export default function MassasClimaSection({ filteredData = [], selectedRegions = [], theme = 'light' }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      <InmetCorrelacao filteredData={filteredData} selectedRegions={selectedRegions} theme={theme} />
      <ClimaCharts filteredData={filteredData} theme={theme} />
    </div>
  )
}
