import { Calendar, ExternalLink, X } from 'lucide-react'
import { GLOSSARIO, normalizeMass } from '../../constants/glossario'
import { getMassHex } from '../../constants/themeTokens'
import StationGlyph, { WindBarbMini } from '../synoptic/StationGlyph'
import { fmtInt, fmtNum } from '../../utils/format'
import { formatDateBr, getWindSectorColor } from './ritmicaConstants'

const fmt = (val, unit = '', digits = 1) => {
  const formatted = fmtNum(val, digits)
  if (formatted === '—') return '—'
  return `${formatted}${unit ? ` ${unit}` : ''}`
}

export default function DayDetailCard({ day, station, onClose, onOpenDayInDaily }) {
  if (!day) return null

  const normMass = normalizeMass(day.massa)
  const massInfo = GLOSSARIO[normMass] || GLOSSARIO['Não Informada']
  const massColor = getMassHex(day.massa)
  const windColor = getWindSectorColor(day.v_set, false)

  const metrics = [
    { label: 'Temp. máxima', value: fmt(day.t_max, '°C'), color: '#DC2626' },
    { label: 'Temp. média', value: fmt(day.t_med, '°C'), color: '#16A34A' },
    { label: 'Temp. mínima', value: fmt(day.t_min, '°C'), color: '#2563EB' },
    { label: 'Pressão (estação)', value: fmt(day.p_med, 'hPa') },
    { label: 'Umidade relativa', value: fmt(day.ur_med, '%') },
    { label: 'Precipitação', value: fmt(day.prec, 'mm') },
    { label: 'Radiação global', value: fmt(day.rad, 'MJ/m²') },
    { label: 'Vel. do vento', value: fmt(day.v_vel, 'm/s') },
    {
      label: 'Direção do vento',
      value: day.v_set
        ? day.v_set === 'C'
          ? 'Calmo (<0,5 m/s)'
          : `${day.v_set}${day.v_dir !== null && day.v_dir !== undefined ? ` (${fmtInt(day.v_dir)}°)` : ''}`
        : '—',
      badgeColor: day.v_set ? windColor : null,
      isWind: true
    },
    {
      label: 'Horas válidas (UTC)',
      value: day.n_h !== null && day.n_h !== undefined ? `${fmtInt(day.n_h)}/24 h` : '—'
    }
  ]

  return (
    <aside
      aria-label="Detalhes do dia selecionado"
      className="ritmica-detail-aside"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', borderBottom: '1px solid var(--rule)', paddingBottom: '8px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '1rem', fontWeight: 600, color: 'var(--ink)' }}>
            <Calendar size={15} />
            <span className="tabular-nums" style={{ fontFamily: 'var(--font-mono)' }}>{formatDateBr(day.data)}</span>
          </div>
          {station && (
            <div style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)', marginTop: '2px' }}>
              {station.nome}{' '}
              <span style={{ fontFamily: 'var(--font-mono)' }}>({station.cod} · {station.uf})</span>
            </div>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes do dia"
            className="btn-secondary"
            style={{ padding: '4px 6px' }}
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Modelo de estação sinótica */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          padding: '6px 0',
          borderBottom: '1px solid var(--rule)'
        }}
      >
        <StationGlyph
          label={station?.nome}
          date={formatDateBr(day.data)}
          mass={day.massa}
          windDirDeg={day.v_dir}
          windSpeedMs={day.v_vel}
          tempC={day.t_med}
          pressureHpa={day.p_med}
          humidityPct={day.ur_med}
          precipMm={day.prec}
          size={96}
          interactive
        />
      </div>

      <div style={{ paddingBottom: '10px', borderBottom: '1px solid var(--rule)' }}>
        <div style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)', fontWeight: 500 }}>
          Sistema atmosférico ({station?.regiao || 'Região'})
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.875rem', fontWeight: 600, color: 'var(--ink)', marginTop: '4px' }}>
          <span
            style={{
              width: '12px',
              height: '12px',
              borderRadius: '2px',
              background: massColor,
              border: '1px solid var(--rule-strong)',
              display: 'inline-block',
              flexShrink: 0
            }}
          />
          <span>{normMass} — {massInfo.nome}</span>
        </div>
        <p style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)', marginTop: '6px', lineHeight: 1.5 }}>
          {day.descricao || massInfo.carac}
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px 12px' }}>
        {metrics.map((m) => (
          <div
            key={m.label}
            style={{
              paddingBottom: '6px',
              borderBottom: '1px solid var(--rule)'
            }}
          >
            <div style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>{m.label}</div>
            <div
              className="tabular-nums"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.875rem',
                fontWeight: 600,
                color: m.color || 'var(--ink)',
                marginTop: '2px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              {m.badgeColor && (
                <span
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '2px',
                    background: m.badgeColor,
                    border: '1px solid var(--rule-strong)',
                    display: 'inline-block',
                    flexShrink: 0
                  }}
                />
              )}
              {m.isWind && (
                <WindBarbMini windDirDeg={day.v_dir} windSpeedMs={day.v_vel} size={18} />
              )}
              <span>{m.value}</span>
            </div>
          </div>
        ))}
      </div>

      {onOpenDayInDaily && (
        <button
          type="button"
          onClick={() => onOpenDayInDaily(day.data)}
          className="btn-primary"
          style={{ width: '100%' }}
        >
          <ExternalLink size={14} />
          <span>Abrir no Dia a dia</span>
        </button>
      )}
    </aside>
  )
}
