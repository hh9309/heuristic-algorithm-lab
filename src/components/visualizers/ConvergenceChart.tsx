import React, { useRef, useEffect } from 'react';
import { IterationMetric, ArenaAlgorithmState } from '../../types';

interface ConvergenceChartProps {
  metrics?: IterationMetric[];
  arenaAlgorithms?: ArenaAlgorithmState[];
  isArenaMode?: boolean;
}

export const ConvergenceChart: React.FC<ConvergenceChartProps> = ({
  metrics = [],
  arenaAlgorithms = [],
  isArenaMode = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const padLeft = 60;
    const padBottom = 35;
    const padTop = 20;
    const padRight = 20;

    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    // 绘制坐标轴及网格
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 1;
    for (let y = 0; y <= 5; y++) {
      const py = padTop + (y / 5) * plotH;
      ctx.beginPath();
      ctx.moveTo(padLeft, py);
      ctx.lineTo(width - padRight, py);
      ctx.stroke();
    }

    if (!isArenaMode) {
      if (metrics.length === 0) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('等待算法迭代启动...', width / 2, height / 2);
        return;
      }

      // 计算极值范围
      const allBest = metrics.map((m) => m.bestFitness);
      const allAvg = metrics.map((m) => m.avgFitness);
      const minFit = Math.min(...allBest, ...allAvg);
      const maxFit = Math.max(...allBest, ...allAvg) * 1.05;
      const maxIters = Math.max(metrics.length - 1, 20);

      const toX = (i: number) => padLeft + (i / maxIters) * plotW;
      const toY = (f: number) => height - padBottom - ((f - minFit) / (maxFit - minFit || 1)) * plotH;

      // 绘制纵坐标刻度
      for (let y = 0; y <= 4; y++) {
        const val = minFit + (y / 4) * (maxFit - minFit);
        const py = height - padBottom - (y / 4) * plotH;
        ctx.fillStyle = '#64748b';
        ctx.font = '10px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(val.toFixed(0), padLeft - 8, py + 3);
      }

      // 1. 绘制平均适应度曲线 (浅灰蓝色)
      ctx.beginPath();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      metrics.forEach((m, idx) => {
        const x = toX(idx);
        const y = toY(m.avgFitness);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      // 2. 绘制最优适应度曲线 (深蓝色高亮)
      ctx.beginPath();
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 2.5;
      metrics.forEach((m, idx) => {
        const x = toX(idx);
        const y = toY(m.bestFitness);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    } else {
      // 竞技场多算法对决同屏叠加曲线
      const activeAlgs = arenaAlgorithms.filter((a) => a.history.length > 0);
      if (activeAlgs.length === 0) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('请点击启动多算法同场竞技对决...', width / 2, height / 2);
        return;
      }

      let globalMin = Infinity;
      let globalMax = -Infinity;
      let maxLen = 20;

      activeAlgs.forEach((alg) => {
        alg.history.forEach((h) => {
          if (h.bestFitness < globalMin) globalMin = h.bestFitness;
          if (h.bestFitness > globalMax) globalMax = h.bestFitness;
        });
        if (alg.history.length > maxLen) maxLen = alg.history.length;
      });

      if (globalMin === Infinity) globalMin = 0;
      if (globalMax === -Infinity) globalMax = 100;
      globalMax *= 1.05;

      const toX = (i: number) => padLeft + (i / maxLen) * plotW;
      const toY = (f: number) => height - padBottom - ((f - globalMin) / (globalMax - globalMin || 1)) * plotH;

      // 绘制各算法收敛曲线
      activeAlgs.forEach((alg) => {
        if (alg.history.length === 0) return;
        ctx.beginPath();
        ctx.strokeStyle = alg.color;
        ctx.lineWidth = 2.2;
        alg.history.forEach((h, idx) => {
          const x = toX(idx);
          const y = toY(h.bestFitness);
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
      });
    }

    // 绘制外轴线
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padLeft, padTop);
    ctx.lineTo(padLeft, height - padBottom);
    ctx.lineTo(width - padRight, height - padBottom);
    ctx.stroke();
  }, [metrics, arenaAlgorithms, isArenaMode]);

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
      <div className="px-4 py-2 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-800 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-blue-600"></span>
          适应度 (Fitness) 迭代收敛历程
        </span>
        {!isArenaMode ? (
          <div className="flex items-center gap-3 text-[11px] text-slate-600">
            <span className="flex items-center gap-1">
              <span className="w-3 h-0.5 bg-blue-600 inline-block"></span> 最佳适应度
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-0.5 bg-slate-400 border-b border-dashed inline-block"></span> 平均适应度
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-[11px]">
            {arenaAlgorithms.map((alg) => (
              <span key={alg.type} className="flex items-center gap-1 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: alg.color }}></span>
                {alg.name.split(' ')[0]}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="flex-1 w-full min-h-[160px] p-2 bg-slate-50/20">
        <canvas ref={canvasRef} width={600} height={200} className="w-full h-full object-contain" />
      </div>
    </div>
  );
};
