export function LogoSymbol({ size = 24 }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0, color: 'var(--accent)' }}
    >
      <path
        d="M12.45 55.60A46.0 46.0 0 0 1 61.21 16.11"
        fill="none"
        stroke="currentColor"
        strokeWidth="6.0"
        strokeLinecap="round"
      />
      <path
        d="M27.68 55.55A31.0 31.0 0 0 1 58.00 31.00"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <path
        d="M41.83 56.75A17.0 17.0 0 0 1 56.22 45.09"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <path
        d="M11.98 48.37L3.19 37.60L17.07 36.92Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M23.18 28.96L20.24 15.37L32.92 21.07Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M41.98 16.75L45.53 3.31L54.23 14.15Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function Logo({ size = 24, hideTextOnNarrow = false }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
      <LogoSymbol size={size} />
      <span
        className={hideTextOnNarrow ? 'cw-wordmark-text cw-wordmark-title' : 'cw-wordmark-title'}
        style={{ color: 'var(--ink)', fontWeight: 600 }}
      >
        ClimaWeb
      </span>
    </span>
  )
}
