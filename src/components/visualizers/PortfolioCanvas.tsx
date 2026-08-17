import React, { useRef, useEffect } from 'react';
import { Asset } from '../../types';

interface PortfolioCanvasProps {
  assets: Asset[];
  expectedReturn: number;
  volatility: number;
  sharpe: number;
}

export const PortfolioCanvas: React.FC<PortfolioCanvasProps> = ({
  assets,
  expectedReturn,
  volatility,
  sharpe,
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

    // 坐标系边距
    const padLeft = 60;
    const padBottom = 50;
    const padTop = 40;
    const padRight = 40;

    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    // 坐标轴范围 (波动率 0~35%, 收益率 0~30%)
    const maxVol = 35;
    const maxRet = 30;

    const toX = (v: number) => padLeft + (v / maxVol) * plotW;
    const toY = (r: number) => height - padBottom - (r / maxRet) * plotH;

    // 绘制坐标轴网格
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 1;
    for (let v = 5; v <= maxVol; v += 5) {
      const x = toX(v);
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, height - padBottom);
      ctx.stroke();

      ctx.font = '10px system-ui, sans-serif';
      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'center';
      ctx.fillText(`${v}%`, x, height - padBottom + 16);
    }

    for (let r = 5; r <= maxRet; r += 5) {
      const y = toY(r);
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();

      ctx.font = '10px system-ui, sans-serif';
      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'right';
      ctx.fillText(`${r}%`, padLeft - 8, y + 3);
    }

    // 绘制轴线
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padLeft, padTop);
    ctx.lineTo(padLeft, height - padBottom);
    ctx.lineTo(width - padRight, height - padBottom);
    ctx.stroke();

    // 轴标题
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'center';
    ctx.fillText('投资组合整体年化波动率 / 风险 (Volatility σ %)', width / 2, height - 12);

    ctx.save();
    ctx.translate(16, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('预期年化总收益率 (Expected Return μ %)', 0, 0);
    ctx.restore();

    // 1. 模拟大量随机投资组合散点 (Monte Carlo Frontier Cloud)
    ctx.save();
    const rng = (seed: number) => {
      const x = Math.sin(seed) * 10000;
      return x - Math.floor(x);
    };

    for (let i = 0; i < 450; i++) {
      const v = 9 + rng(i * 13.7) * 22;
      // Markowitz 双曲线前沿
      const effRet = 3.5 + Math.sqrt(Math.max(0, v - 8)) * 4.8;
      const r = Math.max(3, effRet - rng(i * 31.9) * 7);
      ctx.beginPath();
      ctx.arc(toX(v), toY(r), 2.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(203, 213, 225, 0.6)';
      ctx.fill();
    }

    // 2. 绘制 Markowitz 有效前沿光滑曲线 (Efficient Frontier)
    ctx.beginPath();
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.5;
    for (let v = 9; v <= 32; v += 0.5) {
      const r = 3.5 + Math.sqrt(v - 8) * 4.8;
      const x = toX(v);
      const y = toY(r);
      if (v === 9) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // 3. 绘制各个独立单资产点
    assets.forEach((a) => {
      const x = toX(a.volatility);
      const y = toY(a.expectedReturn);

      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = a.color;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      ctx.font = '500 10px system-ui, sans-serif';
      ctx.fillStyle = '#1e293b';
      ctx.textAlign = 'left';
      ctx.fillText(a.code, x + 8, y + 3);
      ctx.restore();
    });

    // 4. 绘制当前算法寻优的最优解星标 (Current Optimal Portfolio)
    if (volatility > 0 && expectedReturn > 0) {
      const optX = toX(volatility);
      const optY = toY(expectedReturn);

      ctx.save();
      ctx.beginPath();
      ctx.arc(optX, optY, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ef4444';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // 虚线投影至 X/Y 轴
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(optX, optY);
      ctx.lineTo(optX, height - padBottom);
      ctx.moveTo(optX, optY);
      ctx.lineTo(padLeft, optY);
      ctx.stroke();

      // 标签
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillStyle = '#b91c1c';
      ctx.textAlign = 'center';
      ctx.fillText(`最优夏普 (Sharpe=${sharpe.toFixed(2)})`, optX, optY - 14);
      ctx.restore();
    }
  }, [assets, expectedReturn, volatility, sharpe]);

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
      <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="font-semibold text-slate-800">
          Markowitz 均值-方差有效前沿面与夏普比率寻优
        </span>
        <div className="flex items-center gap-3 font-mono">
          <span className="text-slate-600">预期收益: <strong className="text-emerald-700">{expectedReturn.toFixed(2)}%</strong></span>
          <span className="text-slate-600">年化波动: <strong className="text-amber-700">{volatility.toFixed(2)}%</strong></span>
          <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 font-bold">Sharpe: {sharpe.toFixed(2)}</span>
        </div>
      </div>
      <div className="flex-1 w-full min-h-[360px] bg-slate-50/30">
        <canvas ref={canvasRef} width={900} height={560} className="w-full h-full object-contain" />
      </div>
    </div>
  );
};
