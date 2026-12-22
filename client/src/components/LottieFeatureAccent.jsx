import { useEffect, useRef } from 'react';

export default function LottieFeatureAccent({
  speed = 0.55,
  className = 'h-[52px] w-[84px]',
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    let cancelled = false;
    let anim = null;
    let loading = false;
    let isCurrentlyVisible = false;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    async function initAnimation() {
      if (loading || anim || cancelled) return;
      loading = true;
      try {
        const [{ default: lottie }, { default: kurReadinessAnimation }] = await Promise.all([
          import('lottie-web/build/player/lottie_light'),
          import('../assets/lottie/kur-readiness.json'),
        ]);
        if (cancelled || !containerRef.current) return;

        anim = lottie.loadAnimation({
          container: containerRef.current,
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
        } else if (isCurrentlyVisible) {
          anim.play();
        }
      } catch {
        // Decorative accent fails silently if chunk is interrupted
      } finally {
        loading = false;
      }
    }

    let observer;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        ([entry]) => {
          isCurrentlyVisible = entry.isIntersecting;
          if (entry.isIntersecting) {
            if (anim) {
              if (!prefersReduced) anim.play();
            } else {
              initAnimation();
            }
          } else if (anim && !prefersReduced) {
            anim.pause();
          }
        },
        { rootMargin: '200px 0px', threshold: 0.01 }
      );
      observer.observe(el);
    } else {
      isCurrentlyVisible = true;
      initAnimation();
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      anim?.destroy();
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
