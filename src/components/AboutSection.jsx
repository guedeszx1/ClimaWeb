import Glossary from './Glossary'
import FigureFrame from './FigureFrame'
import StationGlyph from './synoptic/StationGlyph'
import { MENDONCA_CITATION, MENDONCA_DATA_NOTE } from '../domain/climaticDomains'
import { asset } from '../utils/asset'

export default function AboutSection({ theme = 'light' }) {
  const lockupSrc = theme === 'dark'
    ? asset('brand/climaweb-horizontal-negativo.svg')
    : asset('brand/climaweb-horizontal.svg')

  return (
    <div className="cw-stack-lg">
      <section className="cw-surface" style={{ padding: '24px' }}>
        <div style={{ marginBottom: '14px' }}>
          <img src={lockupSrc} alt="ClimaWeb" style={{ height: '30px', width: 'auto', display: 'block' }} />
        </div>
        <h2 style={{ marginBottom: '12px' }}>Sobre o Atlas Sinótico ClimaWeb</h2>
        <p className="cw-prose" style={{ color: 'var(--ink-muted)', fontSize: '1rem' }}>
          Plataforma de análise climatológica desenvolvida no Laboratório de Climatologia Geográfica (LCGEA) da
          Universidade de Brasília (UnB), no âmbito do PIBIC, por Rafael Guedes e João Vitor. Os registros combinam
          classificações automatizadas de massas de ar atuantes nos cinco domínios climáticos brasileiros, auditoria por
          especialistas a partir das cartas sinóticas do INMET e séries diárias de estações meteorológicas (dias UTC 00–23h).
        </p>

        <p className="cw-prose" style={{ color: 'var(--ink-muted)', fontSize: '0.875rem', marginTop: '10px' }}>
          <strong>Divisão climática:</strong> {MENDONCA_CITATION} {MENDONCA_DATA_NOTE}
        </p>

        <div className="cw-rule-top" style={{ marginTop: '18px', display: 'flex', flexWrap: 'wrap', gap: '24px', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <img src={asset('unb_logo.png')} alt="Logo UnB — Universidade de Brasília" style={{ height: '36px', width: 'auto' }} />
            <img src={asset('lcgea_logo.png')} alt="Logo LCGEA" style={{ height: '42px', width: 'auto' }} />
          </div>
          <p style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
            Próximas atualizações: ampliação contínua das séries históricas e novas validações regionais em preparação.
          </p>
        </div>

        <div className="cw-rule-top" style={{ marginTop: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h3 style={{ fontSize: '1rem', color: 'var(--ink)' }}>Contato e autoria</h3>
          <p style={{ fontSize: '0.875rem', color: 'var(--ink)' }}>
            <strong>Desenvolvedor:</strong> Rafael Guedes · Vínculo: LCGEA, Universidade de Brasília (UnB) ·{' '}
            ORCID{' '}
            <a
              href="https://orcid.org/0009-0000-8681-7131"
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}
            >
              0009-0000-8681-7131
            </a>
            {' · '}
            <a
              href="https://buscatextual.cnpq.br/buscatextual/visualizacv.do?metodo=apresentar&id=K1576781Y6"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--accent)' }}
            >
              Currículo Lattes
            </a>
            {' · '}
            <a
              href="https://github.com/guedeszx1"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--accent)' }}
            >
              GitHub
            </a>
          </p>
          <p style={{ fontSize: '0.875rem', color: 'var(--ink)' }}>
            <strong>Orientador:</strong> Prof. Rafael Rodrigues da Franca · Departamento de Geografia (GEA), Universidade de Brasília ·{' '}
            <a
              href="http://lattes.cnpq.br/2530058025139960"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--accent)' }}
            >
              Currículo Lattes
            </a>
            {' · '}
            <a
              href="https://sigaa.unb.br/sigaa/public/docente/portal.jsf?siape=1762987"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--accent)' }}
            >
              Perfil no SIGAA
            </a>
          </p>
        </div>
      </section>

      <FigureFrame
        title="Como ler o modelo de estação sinótica nos mapas e painéis?"
        exportSpec={{
          description: 'modelo_estacao_sinotica',
          hasGlyphs: true,
          massesPresent: ['mPa']
        }}
        caption="Exemplo ilustrativo: Centro, 12/07/2023 · mPa · vento de SE a 7,5 m/s · 18,4 °C · 1016 hPa · UR 62% · 0,0 mm."
        howToRead="O círculo central recebe a cor da massa de ar atuante. A haste aponta para a direção de onde o vento sopra (convenção meteorológica); cada pena inteira equivale a 5 m/s e cada meia pena a 2,5 m/s (círculo duplo indica calmaria). Os valores numéricos ao redor mostram temperatura (sup. esq.), pressão (sup. dir.), umidade (inf. esq.) e precipitação (inf. dir.)."
        method="Padrão OMM (Organização Meteorológica Mundial) para o Hemisfério Sul: as barbelas ficam à esquerda da haste ao olhar na direção para onde o vento sopra (a jusante). Passe o cursor ou toque em qualquer glifo na plataforma para decodificá-lo."
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '28px', padding: '12px 0' }}>
          <div style={{ padding: '8px 12px' }}>
            <StationGlyph
              size={96}
              label="Centro"
              date="12/07/2023"
              mass="mPa"
              windDirDeg={135}
              windSpeedMs={7.5}
              tempC={18.4}
              pressureHpa={1016}
              humidityPct={62}
              precipMm={0.0}
            />
          </div>
          <ul style={{ listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px 20px', flex: 1, fontSize: '0.875rem', color: 'var(--ink)' }}>
            <li><strong>Círculo central:</strong> massa de ar atuante</li>
            <li><strong>Haste e barbelas:</strong> direção de origem e velocidade do vento</li>
            <li><strong>Superior esquerdo:</strong> temperatura média (°C)</li>
            <li><strong>Superior direito:</strong> pressão atmosférica (hPa)</li>
            <li><strong>Inferior esquerdo:</strong> umidade relativa (%)</li>
            <li><strong>Inferior direito:</strong> precipitação diária (mm)</li>
          </ul>
        </div>
      </FigureFrame>

      <Glossary />
    </div>
  )
}
