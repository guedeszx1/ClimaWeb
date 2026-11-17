export const STATUS_IA_NAO_VALIDADO = '100% IA (Não Validado)'
export const STATUS_VALIDADO_ACERTO = 'Validado Humano (IA Acertou)'
export const STATUS_CORRIGIDO_ERRO = 'Corrigido Humano (IA Errou)'

export const AUDIT_STATUS_OPTIONS = [
  { key: 'ia', label: '100% IA', description: 'Classificação automática ainda não auditada por especialista.' },
  { key: 'validado', label: 'Validado', description: 'Classificação da IA confirmada por auditoria humana.' },
  { key: 'corrigido', label: 'Corrigido', description: 'Classificação da IA corrigida por auditoria humana.' }
]

export function isAudited(status) {
  return Boolean(status && !status.includes('100% IA'))
}

export function isIaError(status) {
  return status === STATUS_CORRIGIDO_ERRO
}

export function getAuditBucket(status) {
  if (!isAudited(status)) return 'ia'
  if (isIaError(status)) return 'corrigido'
  return 'validado'
}
