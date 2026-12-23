import { useId } from 'react';

export default function SiagaLogo({
  variant = 'light',
  className = 'h-8 w-8',
  title = '',
}) {
  const uid = useId().replace(/:/g, '');
  const isDark = variant === 'dark';

  const barGradId = `sk-bars-${uid}`;
  const sGradId = `sk-s-${uid}`;
  const arrowGradId = `sk-arrow-${uid}`;
  const barsMaskId = `sk-bars-mask-${uid}`;
  const sMaskId = `sk-s-mask-${uid}`;

  const sPath =
    'M 61.5 27.5 L 44.5 27.5 C 29.5 27.5 28.5 48.5 46 53 C 68.5 58.5 69.5 82.5 46.5 82.5 L 18 82.5';
  const arrowPath =
    'M 45.5 38.5 C 57.5 34.5 66 26.5 72.5 18.8 L 63.5 14.5 L 88.5 8 L 81.8 31.8 L 74.8 25.2 C 66.8 33.8 57.2 38.5 45.5 38.5 Z';

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden={title ? undefined : 'true'}
      role={title ? 'img' : undefined}
      aria-label={title || undefined}
      className={`shrink-0 ${className}`}
    >
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={barGradId} x1="18" y1="88" x2="78" y2="24" gradientUnits="userSpaceOnUse">
          {isDark ? (
            <>
              <stop offset="0%" stopColor="#9FB1C8" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#EEF4FB" stopOpacity="0.98" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#102341" />
              <stop offset="100%" stopColor="#1E3E72" />
            </>
          )}
        </linearGradient>

        <linearGradient id={sGradId} x1="22" y1="24" x2="68" y2="86" gradientUnits="userSpaceOnUse">
          {isDark ? (
            <>
              <stop offset="0%" stopColor="#E6EDF5" />
              <stop offset="55%" stopColor="#C8D4E3" />
              <stop offset="100%" stopColor="#8DA2BC" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#2C5696" />
              <stop offset="52%" stopColor="#1E3E72" />
              <stop offset="100%" stopColor="#13294B" />
            </>
          )}
        </linearGradient>

        <linearGradient id={arrowGradId} x1="45" y1="39" x2="88" y2="8" gradientUnits="userSpaceOnUse">
          {isDark ? (
            <>
              <stop offset="0%" stopColor="#C8D4E3" />
              <stop offset="100%" stopColor="#FFFFFF" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#8DA2BC" />
              <stop offset="100%" stopColor="#C8D4E3" />
            </>
          )}
        </linearGradient>

        <mask id={barsMaskId}>
          <rect x="0" y="0" width="100" height="100" fill="white" />
          <path
            d={sPath}
            stroke="black"
            strokeWidth="19"
            strokeLinecap="butt"
            strokeLinejoin="round"
          />
          <path
            d={arrowPath}
            fill="black"
            stroke="black"
            strokeWidth="7.5"
            strokeLinejoin="round"
          />
        </mask>

        <mask id={sMaskId}>
          <rect x="0" y="0" width="100" height="100" fill="white" />
          <path
            d={arrowPath}
            fill="black"
            stroke="black"
            strokeWidth="6.5"
            strokeLinejoin="round"
          />
        </mask>
      </defs>

      {/* Three rising bar chart columns with transparent cutout around S and arrow */}
      <g mask={`url(#${barsMaskId})`} fill={`url(#${barGradId})`}>
        <rect x="18" y="57" width="16" height="31" rx="1.2" />
        <rect x="40" y="38.5" width="16" height="49.5" rx="1.2" />
        <polygon points="62,36 78,23 78,88 62,88" />
      </g>

      {/* Bold geometric S ribbon */}
      <path
        d={sPath}
        mask={`url(#${sMaskId})`}
        stroke={`url(#${sGradId})`}
        strokeWidth="11"
        strokeLinecap="butt"
        strokeLinejoin="round"
      />

      {/* Upward curved growth arrow */}
      <path d={arrowPath} fill={`url(#${arrowGradId})`} />
    </svg>
  );
}
