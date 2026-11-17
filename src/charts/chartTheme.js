import { getPlotTheme } from '../constants/themeTokens'

export const FONT_SANS = "'Geist Variable', system-ui, -apple-system, sans-serif"
export const FONT_MONO = "'Geist Mono Variable', ui-monospace, monospace"

export function buildChartTheme(theme = 'light') {
  const tokens = getPlotTheme(theme)

  return {
    tokens,
    baseOption: {
      backgroundColor: 'transparent',
      textStyle: {
        fontFamily: FONT_SANS,
        color: tokens.ink,
        fontSize: 13
      },
      tooltip: {
        confine: true,
        backgroundColor: tokens.sheet,
        borderColor: tokens.ruleStrong,
        borderWidth: 1,
        borderRadius: 6,
        extraCssText: 'box-shadow: 0 4px 16px rgba(15, 28, 46, 0.10);',
        textStyle: {
          fontFamily: FONT_SANS,
          color: tokens.ink,
          fontSize: 12
        }
      },
      legend: {
        bottom: 0,
        textStyle: {
          fontFamily: FONT_SANS,
          color: tokens.ink,
          fontSize: 12
        }
      },
      axisLabel: {
        fontFamily: FONT_MONO,
        color: tokens.muted,
        fontSize: 11
      },
      axisLine: {
        lineStyle: { color: tokens.ruleStrong }
      },
      splitLine: {
        lineStyle: { color: tokens.rule }
      }
    }
  }
}
