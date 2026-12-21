import { useEffect, useMemo, useState } from 'react';

const ECOSYSTEM_NODES = [
  { id: 'bri', label: 'BRI KUR', bg: '#00529B', fg: '#FFFFFF' },
  { id: 'bni', label: 'BNI', bg: '#F15A22', fg: '#FFFFFF' },
  { id: 'mandiri', label: 'Mandiri', bg: '#003D79', fg: '#FFFFFF' },
  { id: 'bsi', label: 'BSI', bg: '#00A39D', fg: '#FFFFFF' },
  { id: 'bca', label: 'BCA', bg: '#0066AE', fg: '#FFFFFF' },
  { id: 'qris', label: 'QRIS', bg: '#0F172A', fg: '#FFFFFF' },
  { id: 'gopay', label: 'GoPay', bg: '#00AA13', fg: '#FFFFFF' },
  { id: 'ovo', label: 'OVO', bg: '#4C3494', fg: '#FFFFFF' },
  { id: 'dana', label: 'DANA', bg: '#118EEA', fg: '#FFFFFF' },
  { id: 'spay', label: 'ShopeePay', bg: '#EE4D2D', fg: '#FFFFFF' },
  { id: 'wa', label: 'Nota WA', bg: '#176B39', fg: '#FFFFFF' },
  { id: 'pdf', label: 'Dossier PDF', bg: '#2563EB', fg: '#FFFFFF' },
];

function createFibonacciSphere(count) {
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: count }, (_, idx) => {
    const y = 1 - (idx / (count - 1)) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * idx;
    return {
      x: Math.cos(theta) * radiusAtY,
      y,
      z: Math.sin(theta) * radiusAtY,
    };
  });
}

export default function OrbitalIconCloud() {
  const [angle, setAngle] = useState(0.4);
  const [paused, setPaused] = useState(false);
  const basePoints = useMemo(() => createFibonacciSphere(ECOSYSTEM_NODES.length), []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    if (prefersReduced || paused) return undefined;

    let rafId = null;
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min(48, now - lastTime);
      lastTime = now;
      setAngle((prev) => prev + dt * 0.00042);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [paused]);

  const radiusX = 104;
  const radiusY = 66;
  const tiltX = 0.24;
  const cosTilt = Math.cos(tiltX);
  const sinTilt = Math.sin(tiltX);
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  const projected = basePoints
    .map((pt, idx) => {
      const rx = pt.x * cosA - pt.z * sinA;
      const rz0 = pt.x * sinA + pt.z * cosA;
      const ry = pt.y * cosTilt - rz0 * sinTilt;
      const rz = pt.y * sinTilt + rz0 * cosTilt;
      const depth = (rz + 1) / 2; // 0 (back) .. 1 (front)
      return {
        node: ECOSYSTEM_NODES[idx],
        x: rx * radiusX,
        y: ry * radiusY,
        z: rz,
        scale: 0.68 + depth * 0.36,
        opacity: 0.36 + depth * 0.64,
        zIndex: Math.round(depth * 20),
      };
    })
    .sort((a, b) => a.z - b.z);

  return (
    <div
      className="relative flex h-[215px] w-full items-center justify-center overflow-hidden rounded-[14px] border border-[#DCE4F0] bg-[#FFFFFF]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Orbital integrasi mitra perbankan dan pembayaran UMKM"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-36 w-36 rounded-full border border-dashed border-[#BFDBFE]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-24 w-24 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.14)_0%,transparent_70%)]"
      />

      {projected.map((item) => (
        <span
          key={item.node.id}
          style={{
            transform: `translate3d(${item.x.toFixed(1)}px, ${item.y.toFixed(1)}px, 0) scale(${item.scale.toFixed(3)})`,
            opacity: item.opacity.toFixed(3),
            zIndex: item.zIndex,
            backgroundColor: item.node.bg,
            color: item.node.fg,
          }}
          className="pointer-events-none absolute inline-flex items-center rounded-full px-3 py-1.5 text-[11px] font-semibold tracking-tight shadow-sm will-change-transform"
        >
          {item.node.label}
        </span>
      ))}
    </div>
  );
}
