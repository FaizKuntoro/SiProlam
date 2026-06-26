/**
 * SiProlam SVG Logo — a compact gold bar + chart icon
 * representing the gold price prediction system.
 */
export default function SiProlamLogo({ size = 32, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="SiProlam logo"
      role="img"
    >
      {/* Background circle */}
      <circle cx="32" cy="32" r="30" fill="url(#logoGrad)" />
      <circle cx="32" cy="32" r="30" stroke="url(#logoStroke)" strokeWidth="1.5" fill="none" />

      {/* Gold bar (trapezoid) */}
      <path
        d="M20 40 L24 28 L40 28 L44 40 Z"
        fill="url(#goldBarGrad)"
        stroke="#c5911a"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {/* Shine on gold bar */}
      <path
        d="M25 30 L27 36 L37 36 L39 30 Z"
        fill="rgba(255,255,255,0.18)"
      />

      {/* Upward trend line */}
      <polyline
        points="16,44 24,38 32,34 38,26 48,20"
        stroke="#22c55e"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Trend arrow tip */}
      <polyline
        points="44,21 48,20 47,24"
        stroke="#22c55e"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Pulse dot on trend line end */}
      <circle cx="48" cy="20" r="3" fill="#22c55e">
        <animate
          attributeName="r"
          values="3;4.5;3"
          dur="2s"
          repeatCount="indefinite"
        />
        <animate
          attributeName="opacity"
          values="1;0.6;1"
          dur="2s"
          repeatCount="indefinite"
        />
      </circle>

      <defs>
        <linearGradient id="logoGrad" x1="0" y1="0" x2="64" y2="64">
          <stop offset="0%" stopColor="#1a1f2e" />
          <stop offset="100%" stopColor="#0f1318" />
        </linearGradient>
        <linearGradient id="logoStroke" x1="0" y1="0" x2="64" y2="64">
          <stop offset="0%" stopColor="#d4a528" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#22c55e" stopOpacity="0.4" />
        </linearGradient>
        <linearGradient id="goldBarGrad" x1="20" y1="28" x2="44" y2="40">
          <stop offset="0%" stopColor="#f5d442" />
          <stop offset="50%" stopColor="#d4a528" />
          <stop offset="100%" stopColor="#b8860b" />
        </linearGradient>
      </defs>
    </svg>
  );
}
