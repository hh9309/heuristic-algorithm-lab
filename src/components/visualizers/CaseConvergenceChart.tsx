import React from 'react';
import { IterationMetric } from '../../types';

interface CaseConvergenceChartProps {
  history: IterationMetric[];
  title?: string;
  unit?: string;
  color?: string;
  targetDirection?: 'min' | 'max';
  currentBest?: number;
  initialBest?: number;
}

export const CaseConvergenceChart: React.FC<CaseConvergenceChartProps> = ({
  history = [],
  title = '迭代收敛曲线 (Fitness Convergence)',
  unit = '',
  color = '#2563eb',
  targetDirection = 'min',
  currentBest,
  initialBest,
}) => {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;

    ctx.clearRect(0, 0, width, height);

    const padLeft = 60;
    const padBottom = 32;
    const padTop = 18;
    const padRight = 20;

    const plotW = Math.max(10, width - padLeft - padRight);
    const plotH = Math.max(10, height - padTop - padBottom);

    // 绘制背景网格
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 1;
    for (let y = 0; y <= 4; y++) {
      const py = padTop + (y / 4) * plotH;
      ctx.beginPath();
      ctx.moveTo(padLeft, py);
      ctx.lineTo(width - padRight, py);
      ctx.stroke();
    }

    if (history.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('点击上方【开始迭代求解】启动实时收敛动画...', width / 2, height / 2);
      return;
    }

    const allBest = history.map((m) => m.bestFitness);
    const allAvg = history.filter((m) => m.avgFitness != null).map((m) => m.avgFitness!);

    let minVal = Math.min(...allBest, ...(allAvg.length > 0 ? allAvg : allBest));
    let maxVal = Math.max(...allBest, ...(allAvg.length > 0 ? allAvg : allBest));

    if (minVal === maxVal) {
      minVal -= 1;
      maxVal += 1;
    } else {
      const margin = (maxVal - minVal) * 0.08;
      minVal = Math.max(0, minVal - margin);
      maxVal += margin;
    }

    const maxIters = Math.max(history.length - 1, 10);

    const toX = (i: number) => padLeft + (i / maxIters) * plotW;
    const toY = (v: number) => height - padBottom - ((v - minVal) / (maxVal - minVal || 1)) * plotH;

    // 绘制纵坐标刻度
    for (let y = 0; y <= 4; y++) {
      const val = minVal + (y / 4) * (maxVal - minVal);
      const py = height - padBottom - (y / 4) * plotH;
      ctx.fillStyle = '#64748b';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(val.toFixed(val > 100 ? 0 : 2), padLeft - 6, py + 3.5);
    }

    // 绘制横坐标刻度
    const iterStep = Math.max(1, Math.floor(maxIters / 4));
    for (let i = 0; i <= maxIters; i += iterStep) {
      const px = toX(i);
      ctx.fillStyle = '#64748b';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`第${i}代`, px, height - 12);
    }

    // 1. 绘制平均适应度曲线 (若有)
    if (allAvg.length === history.length) {
      ctx.beginPath();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      history.forEach((m, idx) => {
        const x = toX(idx);
        const y = toY(m.avgFitness!);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 2. 绘制最优适应度曲线与渐变区域
    if (history.length > 1) {
      const grad = ctx.createLinearGradient(0, padTop, 0, height - padBottom);
      grad.addColorStop(0, `${color}25`);
      grad.addColorStop(1, `${color}02`);

      ctx.beginPath();
      ctx.moveTo(toX(0), toY(history[0].bestFitness));
      history.forEach((m, idx) => {
        ctx.lineTo(toX(idx), toY(m.bestFitness));
      });
      ctx.lineTo(toX(history.length - 1), height - padBottom);
      ctx.lineTo(toX(0), height - padBottom);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    }

    // 3. 绘制最优折线
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    history.forEach((m, idx) => {
      const x = toX(idx);
      const y = toY(m.bestFitness);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // 4. 绘制当前最新最优端点脉冲圆点
    if (history.length > 0) {
      const lastIdx = history.length - 1;
      const lastX = toX(lastIdx);
      const lastY = toY(history[lastIdx].bestFitness);

      ctx.beginPath();
      ctx.arc(lastX, lastY, 4, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // 坐标轴边框
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padLeft, padTop);
    ctx.lineTo(padLeft, height - padBottom);
    ctx.lineTo(width - padRight, height - padBottom);
    ctx.stroke();
  }, [history, color, targetDirection]);

  // 计算改善率
  const improvementRate = React.useMemo(() => {
    if (!initialBest || !currentBest || initialBest === 0) return 0;
    if (targetDirection === 'min') {
      return Math.max(0, ((initialBest - currentBest) / initialBest) * 100);
    } else {
      return Math.max(0, ((currentBest - initialBest) / initialBest) * 100);
    }
  }, [initialBest, currentBest, targetDirection]);

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col h-full">
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }}></span>
          <span className="font-bold text-slate-800">{title}</span>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-mono">
          {history.length > 0 && (
            <>
              <span className="text-slate-500">
                迭代代数: <strong className="text-slate-800">{history.length}</strong>
              </span>
              <span className="text-slate-500">
                当前最优: <strong className="text-blue-600">{currentBest?.toFixed(2)} {unit}</strong>
              </span>
              {improvementRate > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                  已优化: +{improvementRate.toFixed(1)}%
                </span>
              )}
            </>
          )}
        </div>
      </div>

      <div className="p-2 flex-1 w-full min-h-[140px] relative bg-slate-50/20">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>
    </div>
  );
};
