import { useEffect, useRef } from 'react';

export default function InteractiveTiltCard({
  as: Tag = 'div',
  children,
  className = '',
  maxTilt = 4,
  spotlight = true,
  tilt = true,
  ...rest
}) {
  const cardRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  function canUsePointerEffects() {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  }

  function handleMouseMove(event) {
    const el = cardRef.current;
    if (!el || !canUsePointerEffects()) return;

    const clientX = event.clientX;
    const clientY = event.clientY;

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const x = clientX - rect.left;
      const y = clientY - rect.top;

      if (spotlight) {
        el.style.setProperty('--spot-x', `${x.toFixed(1)}px`);
        el.style.setProperty('--spot-y', `${y.toFixed(1)}px`);
      }

      if (tilt) {
        const px = x / rect.width - 0.5;
        const py = y / rect.height - 0.5;
        const rotateX = (-py * maxTilt * 2).toFixed(2);
        const rotateY = (px * maxTilt * 2).toFixed(2);
        el.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translate3d(0, -2px, 0)`;
      }
    });
  }

  function handleMouseLeave() {
    const el = cardRef.current;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (el && tilt) {
      el.style.transform = '';
    }
  }

  const effectClasses = [
    tilt ? 'siaga-tilt-card' : '',
    spotlight ? 'siaga-spotlight' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Tag
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={effectClasses}
      {...rest}
    >
      {children}
    </Tag>
  );
}
