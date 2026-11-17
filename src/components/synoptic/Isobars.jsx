export default function Isobars() {
  return (
    <svg
      className="cw-isobars-bg no-print"
      viewBox="0 0 1200 140"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {/* Contours kept on the right half only so they never sit behind the title */}
      <g fill="none" stroke="var(--rule)" strokeWidth="1">
        <path d="M 730 70 C 730 34, 835 30, 868 68 C 894 100, 795 116, 750 104 C 726 96, 730 84, 730 70 Z" />
        <path d="M 675 72 C 675 18, 880 12, 932 68 C 972 114, 815 134, 710 120 C 672 112, 675 92, 675 72 Z" />
        <path d="M 620 74 C 620 0, 930 -4, 998 72 C 1050 128, 835 148, 670 132" />
        <path d="M 1010 72 C 1010 38, 1110 34, 1145 70 C 1172 102, 1070 116, 1030 104 C 1006 96, 1010 84, 1010 72 Z" />
        <path d="M 960 74 C 960 20, 1150 14, 1195 72 C 1228 118, 1085 136, 985 120" />
      </g>
      <text x="795" y="75" fontSize="13" fontWeight="600" fontFamily="var(--font-mono)" fill="var(--rule-strong)" opacity="0.45">A</text>
      <text x="1075" y="75" fontSize="13" fontWeight="600" fontFamily="var(--font-mono)" fill="var(--rule-strong)" opacity="0.45">B</text>
    </svg>
  )
}
