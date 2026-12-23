export default function LottieFeatureAccent({
  className = 'h-[46px] w-[74px]',
}) {
  return (
    <div
      aria-hidden="true"
      className={`no-print inline-flex shrink-0 select-none items-center justify-center rounded-[10px] border border-[#CFDEEE] bg-[#EEF4FB] ${className}`}
    >
      <svg
        viewBox="0 0 74 46"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
      >
        <line
          x1="8"
          y1="37.5"
          x2="48"
          y2="37.5"
          stroke="#CFDEEE"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        <rect
          x="10"
          y="21"
          width="8"
          height="15"
          rx="2.5"
          fill="#9FB1C8"
          className="siaga-bar-pulse"
          style={{ transformOrigin: '14px 36px', animationDelay: '0s' }}
        />
        <rect
          x="22"
          y="14"
          width="8"
          height="22"
          rx="2.5"
          fill="#5674A3"
          className="siaga-bar-pulse"
          style={{ transformOrigin: '26px 36px', animationDelay: '0.28s' }}
        />
        <rect
          x="34"
          y="8"
          width="8"
          height="28"
          rx="2.5"
          fill="#1E3E72"
          className="siaga-bar-pulse"
          style={{ transformOrigin: '38px 36px', animationDelay: '0.56s' }}
        />

        <g className="siaga-check-pulse" style={{ transformOrigin: '56px 20px' }}>
          <circle cx="56" cy="20" r="10.5" fill="#E6F6EF" stroke="#A7DFC7" strokeWidth="1.25" />
          <path
            d="M51.8 20.2L54.7 23L60.4 17.3"
            stroke="#0F6B4A"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </div>
  );
}
