/** Braço robótico de 4 eixos (base, ombro, cotovelo e punho). O mesmo desenho é o ícone da aba, em index.html. */
export function Logo() {
  return (
    <svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden>
      <mask id="furos" maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48">
      <rect width="48" height="48" fill="#fff"/>
      <g fill="#000">
      <circle cx="18" cy="28.5" r="3.2"/>
      <circle cx="12.5" cy="10" r="2.5"/>
      <circle cx="37" cy="15" r="1.8"/>
      </g>
      </mask>
      <g fill="currentColor" mask="url(#furos)">
      <path d="M23.54 26.79A5.8 5.8 0 1 1 12.42 30.1L7.12 11.54A5.6 5.6 0 0 1 17.85 8.35Z"/>
      <path d="M11.69 15.54A5.6 5.6 0 1 1 13.93 4.58L38.07 10.94A4.2 4.2 0 0 1 36.39 19.16Z"/>
      <circle cx="18" cy="28.5" r="7.8"/>
      <path d="M10.200 28.500h15.600L27 37H9z"/>
      <rect x="4" y="39.2" width="28" height="6" rx="1.5"/>
      <path d="M34.800 15h4.400v6.500h4.300a2 2 0 0 1 2 2V32l-4 2.500v-8.500h-9v8.500l-4-2.500v-8.500a2 2 0 0 1 2-2h4.300z"/>
      </g>
    </svg>
  );
}
