const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}

export function escapeHtml(val) {
  if (val === null || val === undefined) return ''
  return String(val).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch])
}
