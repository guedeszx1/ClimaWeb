import { useEffect, useState } from 'react'
import { io } from 'socket.io-client'
import { supabase } from '../supabaseClient'
import { useAuth } from '../contexts/useAuth'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Cpu, Zap, Brain } from 'lucide-react'
import LegalFooter from './LegalFooter'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || (import.meta.env.PROD ? '' : 'http://localhost:5000')

export default function Dashboard() {
  const { session } = useAuth()
  const [data, setData] = useState([])
  const [connected, setConnected] = useState(false)

  const configError = !BACKEND_URL
    ? 'Configuração ausente: defina VITE_BACKEND_URL para o ambiente de produção.'
    : ''

  useEffect(() => {
    const token = session?.access_token
    if (!BACKEND_URL || !token) {
      return undefined
    }

    const socket = io(BACKEND_URL, {
      auth: { token }
    })

    socket.on('connect', () => setConnected(true))
    socket.on('disconnect', () => setConnected(false))

    // Ouve a emissão de métricas e empilha num array para desenhar a linha do tempo
    socket.on('system_metrics', (metrics) => {
      setData((prevData) => {
        const newData = [...prevData, metrics]
        // Mantém apenas os últimos 30 registros na tela para a "cobrinha" andar
        if (newData.length > 30) newData.shift()
        return newData
      })
    })

    return () => {
      setConnected(false)
      socket.disconnect()
    }
  }, [session?.access_token])

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  return (
    <div style={{ padding: '40px', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', minHeight: '100vh', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #333', paddingBottom: '20px' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Cpu size={28} /> Monitoramento da Máquina Virtual (Tempo Real)
        </h2>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <span style={{ color: connected ? '#4CAF50' : '#f44336', fontWeight: 'bold' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', backgroundColor: connected ? '#4CAF50' : '#f44336' }}></span>
              Backend {connected ? 'Online' : 'Offline'}
            </span>
          </span>
          <button onClick={handleLogout} style={{ padding: '10px 20px', background: '#f44336', color: 'var(--text-primary)', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Deslogar Admin</button>
        </div>
      </div>

      {configError && (
        <div role="alert" style={{ marginTop: '20px', padding: '14px 18px', borderRadius: '8px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#f87171', fontSize: '0.9rem' }}>
          {configError}
        </div>
      )}

      <div className="cw-surface" style={{ marginTop: '32px', height: '350px', padding: '20px' }}>
        <h3 style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Zap size={24} color="var(--accent)" /> Uso de Processamento (CPU %)
        </h3>
        <ResponsiveContainer width="99%" height={250}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke='var(--hairline)' />
            <XAxis dataKey="timestamp" tickFormatter={(time) => new Date(time * 1000).toLocaleTimeString()} stroke="var(--ink-muted)" />
            <YAxis domain={[0, 100]} stroke="var(--ink-muted)" />
            <Tooltip labelFormatter={(time) => new Date(time * 1000).toLocaleTimeString()} contentStyle={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--hairline)', color: 'var(--ink)' }} />
            <Legend />
            <Line type="monotone" name="CPU (%)" dataKey="cpu" stroke="var(--accent)" strokeWidth={2.5} isAnimationActive={false} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="cw-surface" style={{ marginTop: '24px', height: '350px', padding: '20px' }}>
        <h3 style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Brain size={24} color="var(--success)" /> Consumo de Memória (RAM %)
        </h3>
        <ResponsiveContainer width="99%" height={250}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke='var(--hairline)' />
            <XAxis dataKey="timestamp" tickFormatter={(time) => new Date(time * 1000).toLocaleTimeString()} stroke="var(--ink-muted)" />
            <YAxis domain={[0, 100]} stroke="var(--ink-muted)" />
            <Tooltip labelFormatter={(time) => new Date(time * 1000).toLocaleTimeString()} contentStyle={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--hairline)', color: 'var(--ink)' }} />
            <Legend />
            <Line type="monotone" name="RAM (%)" dataKey="ram_percent" stroke="var(--success)" strokeWidth={2.5} isAnimationActive={false} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div style={{ marginTop: '24px' }}>
        <LegalFooter />
      </div>
    </div>
  )
}
