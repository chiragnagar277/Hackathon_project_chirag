'use client';

import { useEffect, useRef } from 'react';

type FacePoint = { x: number; y: number; z: number; char: string; feature: 'shell' | 'eye' | 'mouth' | 'horn' | 'accent' | 'ambient' };

const seed = '0101100110010110011010010110100110010110';
const hash = (x: number, y: number, salt = 0) => {
  const value = Math.sin(x * 127.1 + y * 311.7 + salt * 74.3) * 43758.5453;
  return value - Math.floor(value);
};

function insideTriangle(x: number, y: number, points: [number, number][]) {
  const [a, b, c] = points;
  const sign = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) => (px - rx) * (qy - ry) - (qx - rx) * (py - ry);
  const first = sign(x, y, a[0], a[1], b[0], b[1]);
  const second = sign(x, y, b[0], b[1], c[0], c[1]);
  const third = sign(x, y, c[0], c[1], a[0], a[1]);
  return (first >= 0 && second >= 0 && third >= 0) || (first <= 0 && second <= 0 && third <= 0);
}

function makeFacePoints(): FacePoint[] {
  const points: FacePoint[] = [];
  const columns = 35;
  const rows = 29;
  for (let row = 0; row < rows; row += 1) {
    const y = -1.03 + (row / (rows - 1)) * 1.95;
    for (let column = 0; column < columns; column += 1) {
      const x = -1.18 + (column / (columns - 1)) * 2.36;
      const face = y > -0.42 && y < 0.84 && (x * x) / 0.83 ** 2 + ((y - 0.08) / 0.89) ** 2 < 1;
      const leftHorn = insideTriangle(x, y, [[-0.79, -0.42], [-1.06, -1.03], [-0.43, -0.68]]);
      const rightHorn = insideTriangle(x, y, [[0.79, -0.42], [1.06, -1.03], [0.43, -0.68]]);
      if (!face && !leftHorn && !rightHorn) continue;

      const eyeSocket = y > -0.15 && y < 0.08 && Math.abs(Math.abs(x) - 0.31) < 0.15;
      const noseSocket = y > 0.12 && y < 0.29 && Math.abs(x) < 0.08;
      const mouthSocket = y > 0.43 && y < 0.57 && Math.abs(x) < 0.35;
      if (eyeSocket || noseSocket || mouthSocket) continue;
      const edge = Math.min(1, Math.abs(x) / 0.83 + Math.max(0, y - 0.25) * 0.25);
      const density = leftHorn || rightHorn ? 0.96 : 0.96 - edge * 0.06;
      if (hash(column, row) > density) continue;
      const feature = leftHorn || rightHorn ? 'horn' : 'shell';
      points.push({ x, y, z: -0.82 + hash(column, row, 2) * 0.35, char: seed[Math.floor(hash(column, row, 4) * seed.length)], feature });
      if (hash(column, row, 9) > 0.18) points.push({ x: x + (hash(column, row, 10) - 0.5) * 0.018, y: y + (hash(column, row, 11) - 0.5) * 0.018, z: 0.18 + hash(column, row, 12) * 0.72, char: seed[Math.floor(hash(column, row, 13) * seed.length)], feature });
      if (hash(column, row, 14) > 0.52) points.push({ x: x + (hash(column, row, 15) - 0.5) * 0.012, y: y + (hash(column, row, 16) - 0.5) * 0.012, z: 0.72 + hash(column, row, 17) * 0.28, char: seed[Math.floor(hash(column, row, 18) * seed.length)], feature });
    }
  }

  const addFeature = (feature: FacePoint['feature'], coordinates: [number, number][], amount = 1) => coordinates.forEach(([x, y], index) => { if (hash(index, x + y, 7) <= amount) points.push({ x, y, z: 0.78 + hash(index, y, 8) * 0.2, char: seed[index % seed.length], feature }); });
  const eyeCoordinates: [number, number][] = [];
  for (const side of [-1, 1]) {
    for (let index = 0; index < 12; index += 1) {
      const t = index / 11;
      eyeCoordinates.push([side * (0.14 + t * 0.35), -0.11 + Math.sin(t * Math.PI) * 0.085 - t * 0.04]);
      eyeCoordinates.push([side * (0.2 + t * 0.25), -0.02 - Math.sin(t * Math.PI) * 0.045]);
    }
  }
  addFeature('eye', eyeCoordinates, 1);
  const browCoordinates: [number, number][] = [];
  for (let index = 0; index < 10; index += 1) {
    const t = index / 9;
    browCoordinates.push([-0.49 + t * 0.31, -0.29 - Math.sin(t * Math.PI) * 0.06]);
    browCoordinates.push([0.49 - t * 0.31, -0.29 - Math.sin(t * Math.PI) * 0.06]);
  }
  addFeature('accent', [...browCoordinates, [-0.5, -0.33], [-0.39, -0.43], [-0.26, -0.51], [0.5, -0.33], [0.39, -0.43], [0.26, -0.51], [-0.07, 0.12], [0.07, 0.12], [-0.12, 0.3], [0.12, 0.3]], 1);
  addFeature('eye', [[-0.3, -0.06], [-0.27, -0.04], [-0.24, -0.06], [0.3, -0.06], [0.27, -0.04], [0.24, -0.06]], 1);
  const mouthCoordinates: [number, number][] = [];
  for (let index = 0; index < 25; index += 1) {
    const x = -0.42 + (index / 24) * 0.84;
    mouthCoordinates.push([x, 0.48 + (x * x) * 0.28]);
    if (index % 2 === 0) mouthCoordinates.push([x, 0.54 + (x * x) * 0.2]);
  }
  addFeature('mouth', mouthCoordinates, 0.95);
  return points;
}

const facePoints = makeFacePoints();
const ambientPoints: FacePoint[] = Array.from({ length: 34 }, (_, index) => {
  const side = index % 2 === 0 ? -1 : 1;
  return { x: side * (1.02 + hash(index, 3) * 0.42), y: -0.9 + hash(index, 5) * 1.55, z: -0.8 + hash(index, 6) * 1.8, char: seed[index % seed.length], feature: 'ambient' };
});

export function BinaryDevil({ active, error = false }: { active: boolean; error?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    let frame = 0;
    let animation = 0;
    let width = 0;
    let height = 0;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const resize = () => { const scale = Math.min(window.devicePixelRatio || 1, 2); width = canvas.clientWidth; height = canvas.clientHeight; canvas.width = width * scale; canvas.height = height * scale; context.setTransform(scale, 0, 0, scale, 0, 0); };
    const move = (event: PointerEvent) => { const rect = wrapper.getBoundingClientRect(); pointer.current = { x: (event.clientX - rect.left) / rect.width * 2 - 1, y: (event.clientY - rect.top) / rect.height * 2 - 1 }; };
    const leave = () => { pointer.current = { x: 0, y: 0 }; };
    const draw = () => {
      const time = reduceMotion ? 0 : performance.now() / 1000;
      const rotation = reduceMotion ? 0 : time * (Math.PI * 2 / 21) + pointer.current.x * 0.08;
      context.clearRect(0, 0, width, height);
      const scale = Math.min(width / 2.55, height / 2.05);
      const centerX = width / 2 + pointer.current.x * 8;
      const centerY = height * 0.46 + pointer.current.y * 5;
      for (const point of ambientPoints) {
        const depth = (point.z + 1) / 2;
        const x = centerX + point.x * scale * (0.84 + Math.cos(rotation + point.z) * 0.12);
        const y = centerY + point.y * scale;
        context.font = '10px monospace';
        context.fillStyle = point.z > 0.2 ? '#4c1d95' : '#1d4ed8';
        context.globalAlpha = 0.18 + depth * 0.2;
        context.shadowColor = '#2563eb';
        context.shadowBlur = 4;
        context.fillText(point.char, x + Math.sin(time + point.y) * 3, y);
      }
      const sorted = [...facePoints].sort((first, second) => first.z - second.z);
      for (const point of sorted) {
        const perspective = 0.9 + Math.cos(rotation + point.z * 0.55) * 0.1;
        const x = centerX + point.x * scale * perspective + point.z * Math.sin(rotation) * scale * 0.08;
        const y = centerY + point.y * scale;
        const depth = (point.z + 1) / 2;
        const size = point.feature === 'eye' ? 15 : point.feature === 'mouth' ? 13 : 10 + depth * 3;
        const palette = point.feature === 'eye' ? '#67e8f9' : point.feature === 'mouth' ? '#c084fc' : point.feature === 'horn' ? '#8b5cf6' : depth > 0.62 ? '#3b82f6' : '#2563eb';
        const blink = !reduceMotion && point.feature === 'eye' && Math.sin(time * 0.55) > 0.987;
        if (blink) continue;
        const flicker = reduceMotion || Math.sin(time * (active ? 4 : 2) + point.x * 8 + point.y * 11) > -0.94;
        if (!flicker) continue;
        context.font = `${size}px monospace`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillStyle = palette;
        context.globalAlpha = (0.32 + depth * 0.68) * (active ? 1.15 : 1);
        context.shadowColor = palette;
        context.shadowBlur = point.feature === 'eye' ? 18 : active ? 12 : 8;
        context.fillText(point.char, x + Math.sin(time * 1.4 + point.y * 10) * (active ? 1.8 : 0.8), y);
      }
      context.globalAlpha = 1;
      context.shadowBlur = 0;
      frame += 1;
      if (!reduceMotion) animation = requestAnimationFrame(draw);
    };
    resize();
    wrapper.addEventListener('pointermove', move);
    wrapper.addEventListener('pointerleave', leave);
    window.addEventListener('resize', resize);
    draw();
    return () => { cancelAnimationFrame(animation); wrapper.removeEventListener('pointermove', move); wrapper.removeEventListener('pointerleave', leave); window.removeEventListener('resize', resize); };
  }, [active]);

  const status = error ? 'AI ERROR' : active ? 'AI EXECUTING' : 'AI STANDBY';
  return <div ref={wrapperRef} className={`binary-devil ${active ? 'binary-devil-active' : ''} ${error ? 'binary-devil-error' : ''}`}><canvas ref={canvasRef} aria-label={`Animated binary Devil Guddu hologram, ${status}`} role="img" /><div className="scanlines" /><div className="hologram-platform"><span /><span /><span /><span /><i /><i /></div></div>;
}