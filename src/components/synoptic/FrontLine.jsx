export default function FrontLine({ width = 56, direction = 'right', travelling = false }) {
  const flipLeft = travelling && direction === 'left'
  return (
    <svg
      width={width}
      height="7"
      viewBox="0 0 56 7"
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{
        display: 'block',
        margin: '0 auto',
        transform: flipLeft ? 'scaleX(-1)' : 'scaleX(1)',
        transition: 'transform 120ms ease-out'
      }}
    >
      <line x1="0" y1="6" x2="56" y2="6" stroke="var(--accent)" strokeWidth="2" />
      <polygon points="8,6 12,1 16,6" fill="var(--accent)" />
      <polygon points="24,6 28,1 32,6" fill="var(--accent)" />
      <polygon points="40,6 44,1 48,6" fill="var(--accent)" />
    </svg>
  )
}
