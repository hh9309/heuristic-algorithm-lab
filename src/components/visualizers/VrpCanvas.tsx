import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Point2D } from '../../types';
import { ZoomIn, ZoomOut, RotateCcw, Crosshair, Move } from 'lucide-react';

interface VrpCanvasProps {
  depot: Point2D;
  customers: Point2D[];
  routes: number[][]; // 各车辆路线
  capacity: number;
  totalCost: number;
}

const ROUTE_COLORS = [
  '#2563eb', // 蓝
  '#10b981', // 绿
  '#f59e0b', // 琥珀橙
  '#8b5cf6', // 紫
  '#ec4899', // 粉
  '#06b6d4', // 青
  '#f97316', // 橙
  '#6366f1', // 靛蓝
];

export const VrpCanvas: React.FC<VrpCanvasProps> = ({
  depot,
  customers,
  routes,
  capacity,
  totalCost,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // 缩放和平移状态
  const [zoom, setZoom] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const allPoints = [depot, ...customers];

  const handleFitCenter = useCallback(() => {
    if (!canvasRef.current || allPoints.length === 0) {
      setZoom(1);
      setPanOffset({ x: 0, y: 0 });
      return;
    }
    const canvas = canvasRef.current;
    const minX = Math.min(...allPoints.map((p) => p.x));
    const maxX = Math.max(...allPoints.map((p) => p.x));
    const minY = Math.min(...allPoints.map((p) => p.y));
    const maxY = Math.max(...allPoints.map((p) => p.y));

    const contentW = Math.max(maxX - minX, 100);
    const contentH = Math.max(maxY - minY, 100);

    const padding = 70;
    const scaleX = (canvas.width - padding * 2) / contentW;
    const scaleY = (canvas.height - padding * 2) / contentH;
    const targetZoom = Math.min(2.0, Math.max(0.4, Math.min(scaleX, scaleY)));

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    const offsetX = canvas.width / 2 - centerX * targetZoom;
    const offsetY = canvas.height / 2 - centerY * targetZoom;

    setZoom(targetZoom);
    setPanOffset({ x: offsetX, y: offsetY });
  }, [allPoints]);

  const handleZoomIn = () => {
    setZoom((z) => Math.min(3.5, z * 1.25));
  };

  const handleZoomOut = () => {
    setZoom((z) => Math.max(0.3, z / 1.25));
  };

  const handleReset = () => {
    setZoom(1);
    setPanOffset({ x: 0, y: 0 });
  };

  // 滚轮缩放
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const rawX = (e.clientX - rect.left) * (canvas.width / rect.width);
      const rawY = (e.clientY - rect.top) * (canvas.height / rect.height);

      const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
      setZoom((prevZoom) => {
        const nextZoom = Math.min(3.5, Math.max(0.3, prevZoom * zoomFactor));
        setPanOffset((prevPan) => {
          const worldX = (rawX - prevPan.x) / prevZoom;
          const worldY = (rawY - prevPan.y) / prevZoom;
          return {
            x: rawX - worldX * nextZoom,
            y: rawY - worldY * nextZoom,
          };
        });
        return nextZoom;
      });
    };

    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      canvas.removeEventListener('wheel', handleWheel);
    };
  }, []);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const rawX = (e.clientX - rect.left) * (canvas.width / rect.width);
    const rawY = (e.clientY - rect.top) * (canvas.height / rect.height);

    setIsPanning(true);
    setPanStart({ x: rawX - panOffset.x, y: rawY - panOffset.y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isPanning) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const rawX = (e.clientX - rect.left) * (canvas.width / rect.width);
    const rawY = (e.clientY - rect.top) * (canvas.height / rect.height);

    setPanOffset({
      x: rawX - panStart.x,
      y: rawY - panStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // 网格背景
    ctx.save();
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 1;
    const gridStep = 30 * zoom;
    const gridOffsetX = (panOffset.x % gridStep + gridStep) % gridStep;
    const gridOffsetY = (panOffset.y % gridStep + gridStep) % gridStep;

    for (let x = gridOffsetX; x < width; x += gridStep) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = gridOffsetY; y < height; y += gridStep) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(panOffset.x, panOffset.y);
    ctx.scale(zoom, zoom);

    // 1. 绘制各车辆配送路线
    routes.forEach((route, rIdx) => {
      if (!route || route.length === 0) return;
      const color = ROUTE_COLORS[rIdx % ROUTE_COLORS.length];

      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5 / zoom;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      // Depot -> Route[0]
      ctx.moveTo(depot.x, depot.y);
      const firstCust = customers[route[0] - 1];
      if (firstCust) ctx.lineTo(firstCust.x, firstCust.y);

      // Route sequence
      for (let i = 0; i < route.length - 1; i++) {
        const c1 = customers[route[i] - 1];
        const c2 = customers[route[i + 1] - 1];
        if (c1 && c2) {
          ctx.lineTo(c2.x, c2.y);
        }
      }

      // Last -> Depot
      const lastCust = customers[route[route.length - 1] - 1];
      if (lastCust) ctx.lineTo(depot.x, depot.y);

      ctx.stroke();

      // 半透明光晕
      ctx.lineWidth = 6 / zoom;
      ctx.strokeStyle = `${color}33`;
      ctx.stroke();
      ctx.restore();
    });

    // 2. 绘制客户点
    customers.forEach((c) => {
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.12)';
      ctx.shadowBlur = 4 / zoom;
      ctx.shadowOffsetY = 2 / zoom;

      ctx.beginPath();
      ctx.arc(c.x, c.y, 8 / Math.sqrt(zoom), 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2 / zoom;
      ctx.strokeStyle = '#64748b';
      ctx.stroke();

      // 需求量气泡
      const fontSize = Math.max(9, Math.min(13, 10 / Math.sqrt(zoom)));
      ctx.font = `bold ${fontSize}px system-ui, sans-serif`;
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`q=${c.demand || 20}`, c.x, c.y + 16 / zoom);

      ctx.font = `500 ${Math.max(9, Math.min(14, 11 / Math.sqrt(zoom)))}px system-ui, sans-serif`;
      ctx.fillStyle = '#334155';
      ctx.fillText(c.name || `C${c.id}`, c.x, c.y - 14 / zoom);
      ctx.restore();
    });

    // 3. 绘制中心场站 (Depot)
    ctx.save();
    ctx.beginPath();
    ctx.arc(depot.x, depot.y, 14 / Math.sqrt(zoom), 0, Math.PI * 2);
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.lineWidth = 3 / zoom;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // 星标或中枢图标
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.max(9, 11 / Math.sqrt(zoom))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DC', depot.x, depot.y);

    ctx.font = `bold ${Math.max(10, 12 / Math.sqrt(zoom))}px system-ui, sans-serif`;
    ctx.fillStyle = '#dc2626';
    ctx.fillText(depot.name || '总仓配送中心', depot.x, depot.y - 20 / zoom);
    ctx.restore();

    ctx.restore();
  }, [depot, customers, routes, zoom, panOffset]);

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-4">
          <span className="font-semibold text-slate-800">
            车队路由拓扑 (已派车: {routes.length} 辆 / 单车限载: {capacity})
          </span>
          <span className="text-slate-600">
            总运力成本: <strong className="text-blue-700 font-mono">{totalCost.toFixed(1)}</strong>
          </span>
        </div>
        <div className="flex items-center gap-2">
          {routes.map((_, i) => (
            <span
              key={i}
              className="px-2 py-0.5 rounded text-[11px] font-medium text-white shadow-2xs"
              style={{ backgroundColor: ROUTE_COLORS[i % ROUTE_COLORS.length] }}
            >
              车辆 {i + 1}
            </span>
          ))}
        </div>
      </div>

      <div className="relative flex-1 w-full min-h-[400px] bg-slate-50/40 select-none">
        <canvas
          ref={canvasRef}
          width={960}
          height={560}
          className={`w-full h-full object-contain ${
            isPanning ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />

        {/* 悬浮交互视口控制栏 */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 bg-white/90 backdrop-blur-md p-1 rounded-lg border border-slate-200 shadow-md">
          <span className="px-2 py-1 font-mono text-xs font-semibold text-slate-700 bg-slate-100/80 rounded border border-slate-200/60 min-w-[50px] text-center">
            {Math.round(zoom * 100)}%
          </span>

          <button
            onClick={handleZoomIn}
            title="放大"
            className="p-1.5 rounded hover:bg-slate-100 text-slate-700 hover:text-blue-600 transition-colors cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <button
            onClick={handleZoomOut}
            title="缩小"
            className="p-1.5 rounded hover:bg-slate-100 text-slate-700 hover:text-blue-600 transition-colors cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <button
            onClick={handleFitCenter}
            title="居中适配"
            className="px-2.5 py-1 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>居中</span>
          </button>

          <button
            onClick={handleReset}
            title="重置 100%"
            className="p-1.5 rounded hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

