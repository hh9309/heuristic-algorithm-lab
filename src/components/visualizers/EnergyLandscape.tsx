import React, { useRef, useEffect, useState } from 'react';

export type BenchmarkFunctionType = 'Rastrigin' | 'Ackley' | 'Sphere' | 'Rosenbrock';

interface Particle2D {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bestX: number;
  bestY: number;
  bestVal: number;
}

export const EnergyLandscape: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [funcType, setFuncType] = useState<BenchmarkFunctionType>('Rastrigin');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [iteration, setIteration] = useState<number>(0);
  const [gBestVal, setGBestVal] = useState<number>(Infinity);

  const particlesRef = useRef<Particle2D[]>([]);
  const gBestRef = useRef<{ x: number; y: number; val: number }>({ x: 0, y: 0, val: Infinity });
  const animFrameRef = useRef<number | null>(null);

  // 基准函数定义
  const evalFunc = (x: number, y: number, type: BenchmarkFunctionType): number => {
    if (type === 'Sphere') {
      return x * x + y * y;
    } else if (type === 'Rastrigin') {
      return 20 + (x * x - 10 * Math.cos(2 * Math.PI * x)) + (y * y - 10 * Math.cos(2 * Math.PI * y));
    } else if (type === 'Ackley') {
      return (
        -20 * Math.exp(-0.2 * Math.sqrt(0.5 * (x * x + y * y))) -
        Math.exp(0.5 * (Math.cos(2 * Math.PI * x) + Math.cos(2 * Math.PI * y))) +
        Math.E +
        20
      );
    } else {
      // Rosenbrock
      return Math.pow(1 - x, 2) + 100 * Math.pow(y - x * x, 2);
    }
  };

  // 初始化粒子群
  const initSwarm = () => {
    const range = funcType === 'Sphere' ? 5 : funcType === 'Rastrigin' ? 5.12 : funcType === 'Ackley' ? 5 : 2;
    const swarm: Particle2D[] = [];
    let bestVal = Infinity;
    let bestX = 0;
    let bestY = 0;

    for (let i = 0; i < 40; i++) {
      const x = (Math.random() * 2 - 1) * range;
      const y = (Math.random() * 2 - 1) * range;
      const val = evalFunc(x, y, funcType);
      swarm.push({
        x,
        y,
        vx: (Math.random() * 2 - 1) * 0.1,
        vy: (Math.random() * 2 - 1) * 0.1,
        bestX: x,
        bestY: y,
        bestVal: val,
      });

      if (val < bestVal) {
        bestVal = val;
        bestX = x;
        bestY = y;
      }
    }

    particlesRef.current = swarm;
    gBestRef.current = { x: bestX, y: bestY, val: bestVal };
    setGBestVal(bestVal);
    setIteration(0);
  };

  useEffect(() => {
    initSwarm();
  }, [funcType]);

  // 粒子群步进
  const stepSwarm = () => {
    const w = 0.7;
    const c1 = 1.5;
    const c2 = 1.5;
    const range = funcType === 'Sphere' ? 5 : funcType === 'Rastrigin' ? 5.12 : funcType === 'Ackley' ? 5 : 2;

    const swarm = particlesRef.current;
    let gBest = gBestRef.current;

    for (let i = 0; i < swarm.length; i++) {
      const p = swarm[i];
      const r1 = Math.random();
      const r2 = Math.random();

      p.vx = w * p.vx + c1 * r1 * (p.bestX - p.x) + c2 * r2 * (gBest.x - p.x);
      p.vy = w * p.vy + c1 * r1 * (p.bestY - p.y) + c2 * r2 * (gBest.y - p.y);

      p.x = Math.max(-range, Math.min(range, p.x + p.vx));
      p.y = Math.max(-range, Math.min(range, p.y + p.vy));

      const val = evalFunc(p.x, p.y, funcType);
      if (val < p.bestVal) {
        p.bestVal = val;
        p.bestX = p.x;
        p.bestY = p.y;
      }

      if (val < gBest.val) {
        gBest = { x: p.x, y: p.y, val };
      }
    }

    gBestRef.current = gBest;
    setGBestVal(gBest.val);
    setIteration((prev) => prev + 1);
  };

  // 动画主循环
  useEffect(() => {
    if (!isRunning) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    const loop = () => {
      stepSwarm();
      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isRunning, funcType]);

  // 渲染等高线地形与粒子飞翔
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const range = funcType === 'Sphere' ? 5 : funcType === 'Rastrigin' ? 5.12 : funcType === 'Ackley' ? 5 : 2;

    const toPxX = (x: number) => ((x + range) / (2 * range)) * width;
    const toPxY = (y: number) => ((range - y) / (2 * range)) * height;

    // 绘制等高线底图
    const imgData = ctx.createImageData(width, height);
    const data = imgData.data;

    const step = 4;
    for (let py = 0; py < height; py += step) {
      const y = range - (py / height) * (2 * range);
      for (let px = 0; px < width; px += step) {
        const x = (px / width) * (2 * range) - range;
        const val = evalFunc(x, y, funcType);
        // 对数映射颜色
        const norm = Math.min(1, Math.log10(val + 1) / 2.5);

        // 柔和地形渐变
        const r = Math.floor(240 - norm * 180);
        const g = Math.floor(245 - norm * 140);
        const b = Math.floor(255 - norm * 70);

        for (let dy = 0; dy < step && py + dy < height; dy++) {
          for (let dx = 0; dx < step && px + dx < width; dx++) {
            const idx = ((py + dy) * width + (px + dx)) * 4;
            data[idx] = r;
            data[idx + 1] = g;
            data[idx + 2] = b;
            data[idx + 3] = 255;
          }
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);

    // 绘制粒子
    const swarm = particlesRef.current;
    swarm.forEach((p) => {
      const px = toPxX(p.x);
      const py = toPxY(p.y);

      // 速度矢量尾翼
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.moveTo(px, py);
      ctx.lineTo(toPxX(p.x - p.vx * 3), toPxY(p.y - p.vy * 3));
      ctx.stroke();

      // 粒子圆点
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#2563eb';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    });

    // 绘制全局最优 gBest
    const gBest = gBestRef.current;
    if (gBest.val !== Infinity) {
      const gx = toPxX(gBest.x);
      const gy = toPxY(gBest.y);

      ctx.save();
      ctx.beginPath();
      ctx.arc(gx, gy, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#ef4444';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.fillStyle = '#dc2626';
      ctx.textAlign = 'center';
      ctx.fillText('gBest', gx, gy - 10);
      ctx.restore();
    }
  }, [funcType, iteration]);

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
      <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-slate-800">
            多峰解空间能量地形 (2D Benchmark Landscape)
          </span>
          <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-md">
            {(['Rastrigin', 'Ackley', 'Sphere', 'Rosenbrock'] as BenchmarkFunctionType[]).map((f) => (
              <button
                key={f}
                onClick={() => setFuncType(f)}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition-all ${
                  funcType === f ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-slate-600">
            代数: <strong>{iteration}</strong> | 最优值: <strong className="text-blue-700">{gBestVal < 1000 ? gBestVal.toFixed(4) : gBestVal.toFixed(1)}</strong>
          </span>
          <button
            onClick={() => setIsRunning(!isRunning)}
            className={`px-3 py-1 rounded-md text-xs font-semibold text-white transition-colors ${
              isRunning ? 'bg-amber-600 hover:bg-amber-700' : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {isRunning ? '暂停飞翔' : '启动飞翔'}
          </button>
          <button
            onClick={initSwarm}
            className="px-2.5 py-1 rounded-md text-xs bg-slate-200 text-slate-700 hover:bg-slate-300 transition-colors"
          >
            重置粒子
          </button>
        </div>
      </div>

      <div className="flex-1 w-full min-h-[300px] bg-slate-50/30">
        <canvas ref={canvasRef} width={800} height={400} className="w-full h-full object-contain" />
      </div>
    </div>
  );
};
