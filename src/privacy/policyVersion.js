import { getLegalDocInfo } from '../utils/legalDocs'
import { resolveConsentVersion } from './consent'

const legalFiles = import.meta.glob('../content/legal/*.md', {
  query: '?raw',
  import: 'default',
  eager: true
})

export function getCurrentConsentVersion() {
  const priv = getLegalDocInfo('privacidade', legalFiles['../content/legal/privacidade.md'])
  const cookies = getLegalDocInfo('cookies', legalFiles['../content/legal/cookies.md'])
  return resolveConsentVersion(priv.versao, cookies.versao)
}
