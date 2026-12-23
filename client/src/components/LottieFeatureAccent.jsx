import { motion, useReducedMotion } from 'motion/react';

export default function LottieFeatureAccent({
  className = 'h-[46px] w-[74px]',
}) {
  const prefersReduced = useReducedMotion();

  const bars = [
    { x: 10, baseY: 36, minH: 10, maxH: 15, fill: '#9FB1C8', delay: 0 },
    { x: 22, baseY: 36, minH: 16, maxH: 22, fill: '#5674A3', delay: 0.25 },
    { x: 34, baseY: 36, minH: 22, maxH: 28, fill: '#1E3E72', delay: 0.5 },
  ];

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
        {/* Subtle baseline */}
        <line
          x1="8"
          y1="37.5"
          x2="48"
          y2="37.5"
          stroke="#CFDEEE"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Rising Ocean & Silver cashflow bars */}
        {bars.map((bar) => (
          <motion.rect
            key={bar.x}
            x={bar.x}
            width="8"
            rx="2.5"
            fill={bar.fill}
            initial={{ y: bar.baseY - bar.maxH, height: bar.maxH }}
            animate={
              prefersReduced
                ? { y: bar.baseY - bar.maxH, height: bar.maxH }
                : {
                    y: [
                      bar.baseY - bar.minH,
                      bar.baseY - bar.maxH,
                      bar.baseY - bar.minH,
                    ],
                    height: [bar.minH, bar.maxH, bar.minH],
                  }
            }
            transition={{
              duration: 2.8,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: bar.delay,
            }}
          />
        ))}

        {/* Verified green checkmark badge */}
        <motion.g
          initial={{ scale: 1 }}
          animate={prefersReduced ? { scale: 1 } : { scale: [0.95, 1.05, 0.95] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '56px 20px' }}
        >
          <circle cx="56" cy="20" r="10.5" fill="#E6F6EF" stroke="#A7DFC7" strokeWidth="1.25" />
          <path
            d="M51.8 20.2L54.7 23L60.4 17.3"
            stroke="#0F6B4A"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </motion.g>
      </svg>
    </div>
  );
}
