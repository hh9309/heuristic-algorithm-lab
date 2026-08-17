import React, { useRef, useEffect } from 'react';

interface GridCanvasProps {
  nodesCount?: number;
  lineLoss?: number;
}

export const GridCanvas: React.FC<GridCanvasProps> = ({
  nodesCount = 16,
  lineLoss = 342.8,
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

    // 网格底图
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // 生成辐射状电网拓扑点
    const cx = width / 2;
    const cy = height / 2;
    const powerPlant = { x: cx, y: cy, label: '主变电枢纽 (500kV)', type: 'source' };

    const nodes = [
      powerPlant,
      { x: cx - 220, y: cy - 140, label: '工业园区变电站 A', type: 'sub' },
      { x: cx + 220, y: cy - 140, label: '高新开发区变电站 B', type: 'sub' },
      { x: cx - 200, y: cy + 160, label: '主城居住区变电站 C', type: 'sub' },
      { x: cx + 200, y: cy + 160, label: '物流枢纽变电站 D', type: 'sub' },
      { x: cx - 320, y: cy - 180, label: '重工制造厂 1', type: 'load' },
      { x: cx - 180, y: cy - 230, label: '数据中心 2', type: 'load' },
      { x: cx + 320, y: cy - 180, label: '芯片半导体园 3', type: 'load' },
      { x: cx + 180, y: cy - 230, label: '新能源车充换电站 4', type: 'load' },
      { x: cx - 320, y: cy + 180, label: '政务中心 5', type: 'load' },
      { x: cx - 180, y: cy + 240, label: '智慧商圈 6', type: 'load' },
      { x: cx + 320, y: cy + 180, label: '保税港区 7', type: 'load' },
      { x: cx + 180, y: cy + 240, label: '冷链物流基地 8', type: 'load' },
    ];

    const lines = [
      [0, 1], [0, 2], [0, 3], [0, 4],
      [1, 5], [1, 6], [2, 7], [2, 8],
      [3, 9], [3, 10], [4, 11], [4, 12],
    ];

    // 绘制高压输电线路
    lines.forEach(([u, v]) => {
      const p1 = nodes[u];
      const p2 = nodes[v];

      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = u === 0 ? 3 : 2;
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      // 动态电网光晕
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = u === 0 ? 8 : 5;
      ctx.stroke();
      ctx.restore();
    });

    // 绘制节点
    nodes.forEach((node) => {
      ctx.save();
      ctx.beginPath();
      const r = node.type === 'source' ? 14 : node.type === 'sub' ? 10 : 7;
      ctx.arc(node.x, node.y, r, 0, Math.PI * 2);

      if (node.type === 'source') {
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#b91c1c';
      } else if (node.type === 'sub') {
        ctx.fillStyle = '#0284c7';
        ctx.strokeStyle = '#0369a1';
      } else {
        ctx.fillStyle = '#10b981';
        ctx.strokeStyle = '#059669';
      }

      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.font = '500 11px system-ui, sans-serif';
      ctx.fillStyle = '#1e293b';
      ctx.textAlign = 'center';
      ctx.fillText(node.label, node.x, node.y - r - 6);
      ctx.restore();
    });
  }, [nodesCount, lineLoss]);

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
      <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-800">
          电力网格辐射状拓扑与潮流分布 (KCL/KVL 线损评估)
        </span>
        <span className="px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 font-medium font-mono">
          理论总线损估算: {lineLoss.toFixed(1)} kW·h
        </span>
      </div>
      <div className="flex-1 w-full min-h-[360px] bg-slate-50/30">
        <canvas ref={canvasRef} width={900} height={560} className="w-full h-full object-contain" />
      </div>
    </div>
  );
};
