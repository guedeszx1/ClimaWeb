import { GLOSSARIO, normalizeMass } from './glossario'

export function getMassHex(mass) {
  const key = normalizeMass(mass)
  return GLOSSARIO[key]?.cor || '#9AA0A6'
}

export function getPlotTheme(theme = 'light') {
  if (theme === 'dark') {
    return {
      paper: '#0C131C',
      sheet: '#121B27',
      surface: '#121B27',
      rule: '#233142',
      ruleStrong: '#3E5167',
      grid: '#233142',
      text: '#E6ECF3',
      ink: '#E6ECF3',
      muted: '#9FB0C3',
      accent: '#6FA8E8',
      accentInk: '#0C131C',
      warm: '#F08077',
      stamp: '#F08077',
      fieldFill: '#182434',
      polarBg: '#121B27',
      treemapParentBg: '#182434'
    }
  }
  return {
    paper: '#F7F9FB',
    sheet: '#FFFFFF',
    surface: '#FFFFFF',
    rule: '#DCE3EA',
    ruleStrong: '#A9B6C3',
    grid: '#DCE3EA',
    text: '#0F1C2E',
    ink: '#0F1C2E',
    muted: '#4A5A6C',
    accent: '#1B5FAA',
    accentInk: '#FFFFFF',
    warm: '#C0392F',
    stamp: '#C0392F',
    fieldFill: '#EDF2F7',
    polarBg: '#FFFFFF',
    treemapParentBg: '#EDF2F7'
  }
}
