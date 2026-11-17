import { useState, useEffect } from 'react'
import { X, LogOut, Map, FileText, Calendar, Edit2, Check, Bookmark, ArrowRight, Loader, Download, Trash2 } from 'lucide-react'
import { useAuth } from '../contexts/useAuth'
import { supabase } from '../supabaseClient'
import { downloadBlobFile } from '../utils/exportHelpers'

export default function UserProfile({ onClose, onLoadAnalysis }) {
  const { session, signOut } = useAuth()

  // Edit State
  const [isEditing, setIsEditing] = useState(false)
  const [editName, setEditName] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // Feedback State
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  // Analyses State
  const [savedAnalyses, setSavedAnalyses] = useState([])
  const [loadingAnalyses, setLoadingAnalyses] = useState(true)
  const [analysesError, setAnalysesError] = useState('')
  const [analysesRetry, setAnalysesRetry] = useState(0)

  // LGPD Data Export & Account Deletion State
  const [privacyBusy, setPrivacyBusy] = useState(false)
  const [privacyNotice, setPrivacyNotice] = useState('')
  const [privacyError, setPrivacyError] = useState('')
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  useEffect(() => {
    let cancelled = false
    if (session?.user?.id) {
      const fetchAnalyses = async () => {
        const { data, error } = await supabase
          .from('user_saved_analyses')
          .select('*')
          .eq('user_id', session.user.id)
          .order('created_at', { ascending: false })

        if (cancelled) return
        if (error) {
          setAnalysesError('Não foi possível carregar suas análises salvas.')
        } else {
          setAnalysesError('')
          setSavedAnalyses(data || [])
        }
        setLoadingAnalyses(false)
      }
      fetchAnalyses()
    }
    return () => {
      cancelled = true
    }
  }, [session, analysesRetry])

  const handleRetryAnalyses = () => {
    setLoadingAnalyses(true)
    setAnalysesError('')
    setAnalysesRetry((c) => c + 1)
  }

  if (!session?.user) return null

  // Extract metadata
  const metadata = session.user.user_metadata || {}
  const fullName = metadata.full_name || ''
  const username = metadata.username || 'Visitante'
  const email = session.user.email || ''
  const createdAt = new Date(session.user.created_at).toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'long', year: 'numeric'
  })

  // Generate initials
  const getInitials = (nameStr) => {
    const targetName = nameStr || fullName || username
    if (targetName && targetName !== 'Visitante') {
      const parts = targetName.trim().split(' ')
      if (parts.length > 1) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      return targetName.substring(0, 2).toUpperCase()
    }
    return 'US'
  }

  const handleSignOut = async () => {
    await signOut()
    if (onClose) onClose()
  }

  const isRpcMissingError = (err) => {
    const code = err?.code || ''
    const msg = String(err?.message || '').toLowerCase()
    return code === '42883' || code === 'PGRST202' || msg.includes('could not find the function') || msg.includes('does not exist')
  }

  const handleExportMyData = async () => {
    setPrivacyBusy(true)
    setPrivacyError('')
    setPrivacyNotice('')
    try {
      const { data, error } = await supabase.rpc('export_my_data')
      if (error) throw error
      const json = JSON.stringify(data ?? {}, null, 2)
      downloadBlobFile(json, 'climaweb_meus_dados.json', 'application/json;charset=utf-8;')
      setPrivacyNotice('Seus dados pessoais foram baixados em climaweb_meus_dados.json.')
    } catch (err) {
      if (isRpcMissingError(err)) {
        setPrivacyError('A função export_my_data ainda não está ativada no banco de dados nesta instalação.')
      } else {
        setPrivacyError(err?.message || 'Não foi possível exportar seus dados.')
      }
    } finally {
      setPrivacyBusy(false)
    }
  }

  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || (import.meta.env.PROD ? '' : 'http://localhost:5000')

  const handleDeleteMyAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'EXCLUIR') return
    if (!BACKEND_URL) {
      setPrivacyError('O serviço de exclusão de conta não está configurado nesta instalação. Contate o administrador.')
      return
    }
    setPrivacyBusy(true)
    setPrivacyError('')
    setPrivacyNotice('')
    try {
      const resp = await fetch(`${BACKEND_URL.replace(/\/+$/, '')}/api/conta/excluir`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`
        }
      })
      if (!resp.ok) {
        let detail = ''
        try {
          const body = await resp.json()
          detail = body?.detail || body?.message || ''
        } catch {
          // ignore non-json error body
        }
        throw new Error(detail || `Erro ao excluir conta (HTTP ${resp.status}).`)
      }
      await signOut()
      if (onClose) onClose()
    } catch (err) {
      if (err instanceof TypeError) {
        setPrivacyError('Não foi possível conectar ao servidor de contas nesta instalação. Tente novamente mais tarde.')
      } else {
        setPrivacyError(err?.message || 'Não foi possível excluir a conta.')
      }
    } finally {
      setPrivacyBusy(false)
    }
  }

  const toggleEditMode = () => {
    setErrorMsg('')
    setSuccessMsg('')
    if (!isEditing) {
      setEditName(fullName)
      setNewPassword('')
      setConfirmPassword('')
    }
    setIsEditing(!isEditing)
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    if (newPassword && newPassword !== confirmPassword) {
      setErrorMsg('As senhas não coincidem.')
      return
    }

    setLoading(true)

    try {
      const updates = {}

      // Update metadata (name) if changed
      if (editName.trim() !== fullName) {
        updates.data = { full_name: editName.trim() }
      }

      // Update password if provided
      if (newPassword) {
        updates.password = newPassword
      }

      if (Object.keys(updates).length > 0) {
        const { error } = await supabase.auth.updateUser(updates)
        if (error) throw error
        setSuccessMsg('Perfil atualizado com sucesso!')
        setTimeout(() => setIsEditing(false), 2000)
      } else {
        setIsEditing(false)
      }
    } catch (err) {
      console.error(err)
      setErrorMsg(err.message || 'Erro ao atualizar o perfil.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Perfil do Usuário"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 10000,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(15, 23, 42, 0.5)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        color: 'var(--text-primary)',
        fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
        padding: '20px'
      }}
    >
      <div className="cw-surface" style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        padding: '28px',
        width: '100%',
        maxWidth: '450px',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 8px 32px rgba(15, 28, 46, 0.14)'
      }}>
        {/* Botões do Topo (Fechar e Editar) */}
        <div style={{ display: 'flex', justifyContent: 'space-between', position: 'absolute', top: '20px', left: '20px', right: '20px', zIndex: 10 }}>
          <button
            onClick={toggleEditMode}
            title={isEditing ? "Cancelar Edição" : "Editar Perfil"}
            aria-label={isEditing ? "Cancelar Edição" : "Editar Perfil"}
            className="btn-secondary"
            style={{
              color: isEditing ? 'var(--warning)' : 'var(--ink-muted)',
              padding: '6px'
            }}
          >
            {isEditing ? <X size={18} /> : <Edit2 size={18} />}
          </button>

          <button
            onClick={onClose}
            title="Fechar"
            aria-label="Fechar perfil"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'color 0.2s',
              padding: '6px'
            }}
            onMouseEnter={(e) => e.currentTarget.style.color = 'var(--text-primary)'}
            onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-secondary)'}
          >
            <X size={24} />
          </button>
        </div>

        {/* Cabeçalho do Perfil / Edição */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '24px', marginTop: '16px' }}>
          <div style={{
            width: '72px',
            height: '72px',
            borderRadius: '50%',
            background: 'var(--accent)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            fontSize: '1.75rem',
            fontWeight: '700',
            color: 'var(--accent-ink)',
            marginBottom: '16px'
          }}>
            {getInitials(isEditing ? editName : fullName)}
          </div>

          {isEditing ? (
            <form onSubmit={handleSaveProfile} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h3 style={{ fontSize: '1.1rem', textAlign: 'center', marginBottom: '8px', fontWeight: '600' }}>Editar Conta</h3>

              {errorMsg && <div style={{ color: 'var(--danger)', fontSize: '0.85rem', backgroundColor: 'var(--field-fill)', border: '1px solid var(--danger)', padding: '10px', borderRadius: '6px', textAlign: 'center' }}>{errorMsg}</div>}
              {successMsg && <div style={{ color: 'var(--success)', fontSize: '0.85rem', backgroundColor: 'var(--field-fill)', border: '1px solid var(--success)', padding: '10px', borderRadius: '6px', textAlign: 'center' }}>{successMsg}</div>}

              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '4px' }}>Nome de Exibição</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Seu Nome Completo"
                  style={{
                    width: '100%', padding: '12px', borderRadius: '8px',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    background: 'rgba(15, 23, 42, 0.4)', color: 'var(--text-primary)',
                    outline: 'none', fontFamily: 'inherit', marginTop: '4px'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '4px' }}>Nova Senha (opcional)</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Deixe em branco para não alterar"
                  style={{
                    width: '100%', padding: '12px', borderRadius: '8px',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    background: 'rgba(15, 23, 42, 0.4)', color: 'var(--text-primary)',
                    outline: 'none', fontFamily: 'inherit', marginTop: '4px'
                  }}
                />
              </div>

              {newPassword && (
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '4px' }}>Confirmar Nova Senha</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita a nova senha"
                    style={{
                      width: '100%', padding: '12px', borderRadius: '8px',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      background: 'rgba(15, 23, 42, 0.4)', color: 'var(--text-primary)',
                      outline: 'none', fontFamily: 'inherit', marginTop: '4px'
                    }}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary"
                style={{ padding: '12px', marginTop: '8px', fontSize: '1rem', width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
              >
                {loading ? 'Salvando...' : <><Check size={18} /> Salvar Alterações</>}
              </button>
            </form>
          ) : (
            <>
              <h2 style={{ fontSize: '1.5rem', fontWeight: '700', margin: '0 0 4px 0' }}>
                {fullName || 'Usuário'}
              </h2>

              {/* Badge de perfil */}
              <div className="cw-stamp cw-stamp--ok" style={{ marginBottom: '12px' }}>
                Nível 1: Observador Climático
              </div>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ color: 'var(--primary)', fontWeight: '600', fontSize: '0.95rem' }}>@{username}</span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>•</span>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{email}</span>
              </div>
            </>
          )}
        </div>

        {!isEditing && (
          <>
            {/* Minhas Contribuições */}
            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px' }}>
                Minhas Atividades
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{
                  background: 'var(--paper)',
                  border: '1px solid var(--rule)',
                  borderRadius: '6px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}>
                  <Map size={18} color="var(--accent)" />
                  <span className="tabular-nums" style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--ink)' }}>0</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>Mapas Exportados</span>
                </div>

                <div style={{
                  background: 'var(--paper)',
                  border: '1px solid var(--rule)',
                  borderRadius: '6px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}>
                  <FileText size={18} color="var(--success)" />
                  <span className="tabular-nums" style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--ink)' }}>0</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>Relatórios Gerados</span>
                </div>
              </div>

              <div style={{
                marginTop: '12px',
                background: 'var(--paper)',
                border: '1px solid var(--rule)',
                borderRadius: '6px',
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
              }}>
                <Calendar size={18} color="var(--ink-muted)" />
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--ink)', fontWeight: '500' }}>Membro desde</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>{createdAt}</span>
                </div>
              </div>
            </div>

            {/* Minhas Análises Salvas */}
            <div style={{ marginBottom: '30px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h3 style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Minhas Análises Salvas
                </h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {loadingAnalyses ? (
                  <div style={{ display: 'flex', justifyContent: 'center', padding: '20px' }}>
                    <Loader className="animate-spin" size={24} color="var(--text-secondary)" />
                  </div>
                ) : analysesError ? (
                  <div role="alert" style={{
                    textAlign: 'center',
                    padding: '16px',
                    background: 'var(--field-fill)',
                    borderRadius: '6px',
                    border: '1px solid var(--danger)'
                  }}>
                    <p style={{ color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '10px' }}>{analysesError}</p>
                    <button type="button" onClick={handleRetryAnalyses} className="btn-secondary" style={{ padding: '6px 12px', fontSize: '0.78rem' }}>
                      Tentar Novamente
                    </button>
                  </div>
                ) : savedAnalyses.length === 0 ? (
                  <div style={{
                    textAlign: 'center',
                    padding: '20px',
                    background: 'var(--paper)',
                    borderRadius: '6px',
                    border: '1px dashed var(--rule-strong)'
                  }}>
                    <p style={{ color: 'var(--ink-muted)', fontSize: '0.85rem' }}>Nenhuma análise salva ainda.</p>
                    <p style={{ color: 'var(--ink-muted)', fontSize: '0.75rem', marginTop: '4px' }}>Utilize o botão "Salvar" no painel principal.</p>
                  </div>
                ) : (
                  savedAnalyses.map((analysis) => (
                    <button
                      key={analysis.id}
                      onClick={() => {
                        if (onLoadAnalysis) {
                          onLoadAnalysis(analysis.filters)
                          if (onClose) onClose()
                        }
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        color: 'var(--text-primary)',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        textAlign: 'left'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                        e.currentTarget.style.borderColor = 'var(--primary)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
                        e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ background: 'rgba(59, 130, 246, 0.2)', padding: '6px', borderRadius: '6px' }}>
                          <Bookmark size={16} color="var(--primary)" />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                          <span style={{ fontSize: '0.9rem', fontWeight: '600' }}>{analysis.title}</span>
                          {analysis.description && (
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{analysis.description}</span>
                          )}
                          <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                            Salva em: {new Date(analysis.created_at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                      <ArrowRight size={16} color="var(--text-secondary)" />
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Privacidade e Dados (LGPD) */}
            <div style={{ marginBottom: '20px', paddingTop: '14px', borderTop: '1px solid var(--rule)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h3 style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Privacidade e Dados (LGPD)
              </h3>
              {privacyNotice && (
                <div role="status" style={{ fontSize: '0.8125rem', color: 'var(--success)', background: 'var(--field-fill)', border: '1px solid var(--success)', borderRadius: '6px', padding: '8px 10px' }}>
                  {privacyNotice}
                </div>
              )}
              {privacyError && (
                <div role="alert" style={{ fontSize: '0.8125rem', color: 'var(--danger)', background: 'var(--field-fill)', border: '1px solid var(--danger)', borderRadius: '6px', padding: '8px 10px' }}>
                  {privacyError}
                </div>
              )}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleExportMyData}
                  disabled={privacyBusy}
                  className="btn-secondary"
                  style={{ flex: 1, minWidth: '150px', fontSize: '0.8125rem', padding: '8px 12px' }}
                >
                  <Download size={14} /> Baixar meus dados
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteOpen((v) => !v)
                    setDeleteConfirmText('')
                    setPrivacyError('')
                  }}
                  disabled={privacyBusy}
                  className="btn-destructive"
                  style={{ flex: 1, minWidth: '150px', fontSize: '0.8125rem', padding: '8px 12px' }}
                >
                  <Trash2 size={14} /> Excluir minha conta
                </button>
              </div>
              {confirmDeleteOpen && (
                <div style={{ padding: '12px', borderRadius: '6px', background: 'var(--paper)', border: '1px solid var(--danger)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--ink)' }}>
                    Esta ação exclui permanentemente sua conta de autenticação, seu perfil e suas análises salvas, e anonimiza sua autoria nos registros de auditoria científica. Digite <strong>EXCLUIR</strong> para confirmar:
                  </p>
                  <input
                    type="text"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder="EXCLUIR"
                    aria-label="Confirmação para excluir conta"
                    className="premium-input"
                  />
                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOpen(false)}
                      className="btn-secondary"
                      style={{ padding: '6px 10px', fontSize: '0.8125rem' }}
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteMyAccount}
                      disabled={privacyBusy || deleteConfirmText.trim().toUpperCase() !== 'EXCLUIR'}
                      className="btn-destructive"
                      style={{ padding: '6px 12px', fontSize: '0.8125rem' }}
                    >
                      Confirmar exclusão
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Ações */}
            <button
              onClick={handleSignOut}
              className="btn-destructive"
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '0.9375rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              <LogOut size={18} /> Sair do Sistema
            </button>
          </>
        )}
      </div>
    </div>
  )
}
