import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import perspective from '@finos/perspective'
import perspectiveViewer from '@finos/perspective-viewer'
import '@finos/perspective-viewer-datagrid'
import '@finos/perspective-viewer-d3fc'
import '@finos/perspective-viewer/dist/css/pro.css'
import '@finos/perspective-viewer/dist/css/pro-dark.css'
import '@finos/perspective-viewer/dist/css/intl/pt.css'
import SERVER_WASM from '@finos/perspective/dist/wasm/perspective-server.wasm?url'
import CLIENT_WASM from '@finos/perspective-viewer/dist/wasm/perspective-viewer.wasm?url'
import { fetchInmetRegiaoDiario } from '../services/inmetService'
import { normalizeMass } from '../constants/glossario'
import { getDomainLabel } from '../domain/climaticDomains'
import MethodNote from './MethodNote'

let perspectiveInitPromise = null

function initPerspectiveOnce() {
  if (!perspectiveInitPromise) {
    perspectiveInitPromise = Promise.all([
      perspective.init_server(fetch(SERVER_WASM)),
      perspectiveViewer.init_client(fetch(CLIENT_WASM))
    ]).then(() => perspective.worker())
  }
  return perspectiveInitPromise
}

const PERSPECTIVE_SCHEMA = {
  data: 'date',
  ano: 'integer',
  mes: 'string',
  estacao: 'string',
  regiao: 'string',
  macrotipo: 'string',
  massa_final: 'string',
  massa_ia: 'string',
  status_auditoria: 'string',
  t_med: 'float',
  t_min: 'float',
  t_max: 'float',
  ur_med: 'float',
  p_med: 'float',
  prec: 'float',
  v_vel: 'float'
}

const PRESET_VIEWS = [
  {
    id: 'default',
    label: 'Resumo por massa (padrão)',
    config: {
      plugin: 'Datagrid',
      group_by: ['massa_final'],
      split_by: [],
      columns: ['data', 't_med', 'ur_med', 'prec'],
      aggregates: { data: 'count', t_med: 'avg', ur_med: 'avg', prec: 'sum' },
      sort: [['data', 'desc']]
    }
  },
  {
    id: 'dias-massa-regiao',
    label: 'Dias por massa e domínio',
    config: {
      plugin: 'Datagrid',
      group_by: ['massa_final'],
      split_by: ['macrotipo'],
      columns: ['data'],
      aggregates: { data: 'count' },
      sort: [['data', 'desc']]
    }
  },
  {
    id: 'temp-massa-estacao',
    label: 'Temperatura média por massa e estação',
    config: {
      plugin: 'Y Bar',
      group_by: ['massa_final'],
      split_by: ['estacao'],
      columns: ['t_med'],
      aggregates: { t_med: 'avg' },
      sort: []
    }
  },
  {
    id: 'umidade-massa',
    label: 'Umidade por massa',
    config: {
      plugin: 'Y Bar',
      group_by: ['massa_final'],
      split_by: [],
      columns: ['ur_med'],
      aggregates: { ur_med: 'avg' },
      sort: [['ur_med', 'desc']]
    }
  },
  {
    id: 'serie-mensal-massa',
    label: 'Série mensal por massa',
    config: {
      plugin: 'Y Line',
      group_by: ['mes'],
      split_by: ['massa_final'],
      columns: ['data'],
      aggregates: { data: 'count' },
      sort: [['mes', 'asc']]
    }
  }
]

export default function PerspectiveExplorer({ filteredData = [], theme = 'light' }) {
  const viewerRef = useRef(null)
  const tableRef = useRef(null)
  const [inmetMap, setInmetMap] = useState(null)
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'error'
  const [errorMsg, setErrorMsg] = useState('')
  const [activePreset, setActivePreset] = useState('default')

  // Load INMET daily regional summary once (cached in inmetService)
  useEffect(() => {
    let cancelled = false
    fetchInmetRegiaoDiario()
      .then((res) => {
        if (cancelled) return
        const map = new Map()
        ;(res.records || []).forEach((r) => {
          if (r.data && r.regiao) {
            map.set(`${r.data}|${r.regiao}`, r)
          }
        })
        setInmetMap(map)
      })
      .catch(() => {
        if (!cancelled) setInmetMap(new Map())
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Build typed rows joining filteredData with INMET by (data_exibicao, regiao)
  const rows = useMemo(() => {
    const lookup = inmetMap || new Map()
    return filteredData.map((item) => {
      const dateStr = item.data_exibicao || ''
      const inmet = lookup.get(`${dateStr}|${item.regiao}`)
      const yearNum = dateStr ? Number(dateStr.slice(0, 4)) : null
      const monthStr = dateStr ? dateStr.slice(0, 7) : ''
      return {
        data: dateStr || null,
        ano: Number.isFinite(yearNum) ? yearNum : null,
        mes: monthStr,
        estacao: item.estacao || 'Não Informada',
        regiao: item.regiao || 'Não Informada',
        macrotipo: getDomainLabel(item.regiao),
        massa_final: normalizeMass(item.massa_de_ar_final),
        massa_ia: normalizeMass(item.massa_de_ar_ia),
        status_auditoria: item.status_informacao || 'Não Informado',
        t_med: typeof inmet?.t_med === 'number' ? inmet.t_med : null,
        t_min: typeof inmet?.t_min === 'number' ? inmet.t_min : null,
        t_max: typeof inmet?.t_max === 'number' ? inmet.t_max : null,
        ur_med: typeof inmet?.ur_med === 'number' ? inmet.ur_med : null,
        p_med: typeof inmet?.p_med === 'number' ? inmet.p_med : null,
        prec: typeof inmet?.prec === 'number' ? inmet.prec : null,
        v_vel: typeof inmet?.v_vel === 'number' ? inmet.v_vel : null
      }
    })
  }, [filteredData, inmetMap])

  const rowsRef = useRef(rows)
  useEffect(() => {
    rowsRef.current = rows
  }, [rows])

  // Initialize WASM worker & table once; update via table.replace on filter changes
  useEffect(() => {
    let cancelled = false
    let createdTable = null

    const boot = async () => {
      try {
        const worker = await initPerspectiveOnce()
        if (cancelled) return

        const table = await worker.table(PERSPECTIVE_SCHEMA)
        createdTable = table
        tableRef.current = table

        if (rowsRef.current.length > 0) {
          await table.replace(rowsRef.current)
        }

        const viewer = viewerRef.current
        if (viewer && !cancelled) {
          await viewer.load(table)
          await viewer.restore({
            ...PRESET_VIEWS[0].config,
            settings: false,
            theme: theme === 'dark' ? 'Pro Dark' : 'Pro Light'
          })
        }

        if (!cancelled) {
          setStatus('ready')
        }
      } catch (err) {
        console.error('Erro ao inicializar Perspective:', err)
        if (!cancelled) {
          setErrorMsg('Não foi possível inicializar o explorador multidimensional.')
          setStatus('error')
        }
      }
    }

    boot()

    return () => {
      cancelled = true
      if (createdTable) {
        createdTable.delete().catch(() => {})
      }
      tableRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Update existing table when filteredData or INMET lookup changes (never recreate worker)
  useEffect(() => {
    if (status !== 'ready' || !tableRef.current) return
    tableRef.current.replace(rows).catch((err) => {
      console.error('Erro ao atualizar tabela Perspective:', err)
    })
  }, [rows, status])

  // Follow theme toggle live
  useEffect(() => {
    if (status !== 'ready' || !viewerRef.current) return
    viewerRef.current
      .restore({ theme: theme === 'dark' ? 'Pro Dark' : 'Pro Light' })
      .catch(() => {})
  }, [theme, status])

  const handleApplyPreset = useCallback(
    async (preset) => {
      setActivePreset(preset.id)
      const viewer = viewerRef.current
      if (!viewer || status !== 'ready') return
      try {
        await viewer.restore({
          ...preset.config,
          theme: theme === 'dark' ? 'Pro Dark' : 'Pro Light'
        })
      } catch (err) {
        console.error('Erro ao aplicar visão inicial:', err)
      }
    },
    [status, theme]
  )

  return (
    <div className="cw-surface" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px', minWidth: 0, maxWidth: '100%' }}>
      <div>
        <h3 style={{ fontSize: '1.15rem', marginBottom: '4px' }}>Laboratório de exploração multidimensional</h3>
        <p style={{ color: 'var(--ink-muted)', fontSize: '0.875rem' }}>
          Escolha um ponto de partida abaixo ou abra o painel de configuração (ícone de engrenagem no canto superior esquerdo do quadro) para agrupar por linha/coluna, filtrar, ordenar e alternar entre grade de dados e gráficos.
        </p>
      </div>

      {/* Starting-point presets */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }} role="group" aria-label="Pontos de partida da exploração">
        {PRESET_VIEWS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => handleApplyPreset(preset)}
            aria-pressed={activePreset === preset.id}
            className={activePreset === preset.id ? 'btn-primary' : 'btn-secondary'}
            style={{ padding: '6px 12px', fontSize: '0.8125rem', minHeight: '36px' }}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {status === 'error' ? (
        <div role="alert" style={{ padding: '24px', border: '1px solid var(--danger)', borderRadius: '6px', color: 'var(--danger)', fontSize: '0.875rem' }}>
          {errorMsg}
        </div>
      ) : (
        <div className="cw-perspective-shell">
          {status === 'loading' && (
            <div style={{ padding: '24px', color: 'var(--ink-muted)', fontSize: '0.875rem' }}>
              Carregando motor analítico (WebAssembly)...
            </div>
          )}
          <perspective-viewer
            ref={viewerRef}
            className="cw-perspective-viewer"
            style={{
              width: '100%',
              height: '70vh',
              minHeight: '520px',
              display: status === 'loading' ? 'none' : 'block'
            }}
          />
        </div>
      )}

      <MethodNote
        howToRead="Use os botões acima para carregar visões prontas ou clique no ícone de configuração do quadro para arrastar colunas em Agrupar por (linhas), Dividir por (colunas), Onde (filtros) e Ordenar por. Para baixar os dados oficiais, utilize os botões CSV acima."
        method="Tabela dinâmica executada em Web Worker com os registros região-dia filtrados no painel superior, combinados por (data UTC, macrorregião) às médias diárias das estações automáticas INMET (dias UTC 00–23h: t_med, t_min, t_max, ur_med, p_med, prec, v_vel)."
      />
    </div>
  )
}
