// Monta a URL de um arquivo de public/ respeitando o base do Vite.
// Na VM o base é '/', no GitHub Pages é '/ClimaWeb/'.
export const asset = (path) => `${import.meta.env.BASE_URL}${String(path).replace(/^\/+/, '')}`
