import { useEffect, useRef } from 'react';
import lottie from 'lottie-web/build/player/lottie_light';
import kurReadinessAnimation from '../assets/lottie/kur-readiness.json';

export default function LottieFeatureAccent({
  speed = 0.55,
  className = 'h-[52px] w-[84px]',
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    const anim = lottie.loadAnimation({
      container: el,
      renderer: 'svg',
      loop: !prefersReduced,
      autoplay: false,
      animationData: kurReadinessAnimation,
      rendererSettings: {
        preserveAspectRatio: 'xMidYMid meet',
        progressiveLoad: true,
      },
    });

    anim.setSpeed(speed);

    if (prefersReduced) {
      anim.goToAndStop(60, true);
      return () => anim.destroy();
    }

    let observer;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            anim.play();
          } else {
            anim.pause();
          }
        },
        { threshold: 0.15 }
      );
      observer.observe(el);
    } else {
      anim.play();
    }

    return () => {
      observer?.disconnect();
      anim.destroy();
    };
  }, [speed]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`no-print shrink-0 select-none ${className}`}
    />
  );
}
