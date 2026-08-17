import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Point2D } from '../../types';
import { ZoomIn, ZoomOut, Maximize2, Move, RotateCcw, Crosshair } from 'lucide-react';

interface TspCanvasProps {
  points: Point2D[];
  bestTour: number[];
  currentTour?: number[];
  pheromone?: number[][];
  onPointsChange?: (newPoints: Point2D[]) => void;
  isEditable?: boolean;
  activeAlgorithm?: string;
}

export const TspCanvas: React.FC<TspCanvasProps> = ({
  points,
  bestTour,
  currentTour,
  pheromone,
  onPointsChange,
  isEditable = true,
  activeAlgorithm,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // 缩放与平移状态
  const [zoom, setZoom] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // 节点拖拽与悬浮
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [hasMovedDuringDrag, setHasMovedDuringDrag] = useState<boolean>(false);

  // 获取原始 Canvas 像素坐标 (未应用 pan/zoom)
  const getRawCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { rawX: 0, rawY: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      rawX: (e.clientX - rect.left) * scaleX,
      rawY: (e.clientY - rect.top) * scaleY,
    };
  };

  // 获取世界坐标 (应用 pan/zoom 逆变换)
  const getWorldCoords = (rawX: number, rawY: number) => {
    return {
      x: (rawX - panOffset.x) / zoom,
      y: (rawY - panOffset.y) / zoom,
    };
  };

  // 整体居中与自动适配算法
  const handleFitCenter = useCallback(() => {
    if (!canvasRef.current || points.length === 0) {
      setZoom(1);
      setPanOffset({ x: 0, y: 0 });
      return;
    }
    const canvas = canvasRef.current;
    const minX = Math.min(...points.map((p) => p.x));
    const maxX = Math.max(...points.map((p) => p.x));
    const minY = Math.min(...points.map((p) => p.y));
    const maxY = Math.max(...points.map((p) => p.y));

    const contentW = Math.max(maxX - minX, 120);
    const contentH = Math.max(maxY - minY, 120);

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
  }, [points]);

  // 放大 / 缩小
  const handleZoomIn = () => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const newZoom = Math.min(3.5, zoom * 1.25);
    const worldX = (centerX - panOffset.x) / zoom;
    const worldY = (centerY - panOffset.y) / zoom;
    setPanOffset({
      x: centerX - worldX * newZoom,
      y: centerY - worldY * newZoom,
    });
    setZoom(newZoom);
  };

  const handleZoomOut = () => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const newZoom = Math.max(0.3, zoom / 1.25);
    const worldX = (centerX - panOffset.x) / zoom;
    const worldY = (centerY - panOffset.y) / zoom;
    setPanOffset({
      x: centerX - worldX * newZoom,
      y: centerY - worldY * newZoom,
    });
    setZoom(newZoom);
  };

  const handleReset = () => {
    setZoom(1);
    setPanOffset({ x: 0, y: 0 });
  };

  // 滚轮缩放支持 (以光标为缩放中心)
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
    const { rawX, rawY } = getRawCanvasCoords(e);
    const { x, y } = getWorldCoords(rawX, rawY);

    setHasMovedDuringDrag(false);

    // 检查是否点击了已有节点 (半径 16px 在世界坐标系)
    const hitThreshold = 16 / zoom;
    const clickedIdx = points.findIndex((p) => {
      const dx = p.x - x;
      const dy = p.y - y;
      return Math.sqrt(dx * dx + dy * dy) <= hitThreshold;
    });

    if (e.button === 1 || e.shiftKey || (e.button === 0 && clickedIdx === -1 && !isEditable)) {
      // 中键或 Shift 或非编辑模式下的拖拽平移
      setIsPanning(true);
      setPanStart({ x: rawX - panOffset.x, y: rawY - panOffset.y });
    } else if (clickedIdx !== -1 && isEditable) {
      // 拖拽特定城市节点
      setDraggingIdx(clickedIdx);
    } else if (e.button === 0) {
      // 左键点击背景：开启平移模式，如果松开时没有发生位移，则在编辑模式下触发新增节点
      setIsPanning(true);
      setPanStart({ x: rawX - panOffset.x, y: rawY - panOffset.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { rawX, rawY } = getRawCanvasCoords(e);
    const { x, y } = getWorldCoords(rawX, rawY);

    if (isPanning) {
      setHasMovedDuringDrag(true);
      setPanOffset({
        x: rawX - panStart.x,
        y: rawY - panStart.y,
      });
    } else if (draggingIdx !== null && onPointsChange) {
      setHasMovedDuringDrag(true);
      const updated = [...points];
      updated[draggingIdx] = {
        ...updated[draggingIdx],
        x: Math.round(x),
        y: Math.round(y),
      };
      onPointsChange(updated);
    } else {
      const hitThreshold = 16 / zoom;
      const hovered = points.findIndex((p) => {
        const dx = p.x - x;
        const dy = p.y - y;
        return Math.sqrt(dx * dx + dy * dy) <= hitThreshold;
      });
      setHoveredIdx(hovered !== -1 ? hovered : null);
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    // 如果是点击背景且没有拖拽，且在编辑模式，则添加新城市
    if (isPanning && !hasMovedDuringDrag && isEditable && onPointsChange && points.length < 70) {
      const { rawX, rawY } = getRawCanvasCoords(e);
      const { x, y } = getWorldCoords(rawX, rawY);
      const newPoint: Point2D = {
        id: points.length + 1,
        name: `C${points.length + 1}`,
        x: Math.round(x),
        y: Math.round(y),
      };
      onPointsChange([...points, newPoint]);
    }

    setIsPanning(false);
    setDraggingIdx(null);
  };

  // 绘图主循环 (集成 zoom / pan 矩阵变换)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // 清空画布背景
    ctx.clearRect(0, 0, width, height);

    // 绘制精致背景方格网格 (在屏幕坐标系下绘制平铺背景)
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

    // 变换到世界坐标系
    ctx.save();
    ctx.translate(panOffset.x, panOffset.y);
    ctx.scale(zoom, zoom);

    // 1. 如果有蚁群信息素矩阵，绘制信息素热力连线
    if (pheromone && pheromone.length === points.length) {
      let maxTau = 0.00001;
      for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < points.length; j++) {
          if (pheromone[i][j] > maxTau) maxTau = pheromone[i][j];
        }
      }

      ctx.save();
      for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < points.length; j++) {
          const tau = pheromone[i][j];
          const intensity = Math.min(1, tau / maxTau);
          if (intensity > 0.08) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(245, 158, 11, ${intensity * 0.75})`;
            ctx.lineWidth = Math.max(0.8 / zoom, (intensity * 3.5) / zoom);
            ctx.moveTo(points[i].x, points[i].y);
            ctx.lineTo(points[j].x, points[j].y);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    // 2. 绘制当前正在搜索评估的候选路径 (半透明虚线)
    if (currentTour && currentTour.length === points.length && currentTour.length > 2) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2 / zoom;
      ctx.setLineDash([4 / zoom, 4 / zoom]);
      for (let i = 0; i < currentTour.length; i++) {
        const from = points[currentTour[i]];
        const to = points[currentTour[(i + 1) % currentTour.length]];
        if (from && to) {
          if (i === 0) ctx.moveTo(from.x, from.y);
          ctx.lineTo(to.x, to.y);
        }
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // 3. 绘制历史全局最优巡回路径 (高亮渐变实体线条)
    if (bestTour && bestTour.length === points.length && bestTour.length > 2) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 2.8 / zoom;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      for (let i = 0; i < bestTour.length; i++) {
        const from = points[bestTour[i]];
        const to = points[bestTour[(i + 1) % bestTour.length]];
        if (from && to) {
          if (i === 0) ctx.moveTo(from.x, from.y);
          ctx.lineTo(to.x, to.y);
        }
      }
      ctx.closePath();
      ctx.stroke();

      // 发光外晕
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.25)';
      ctx.lineWidth = 7 / zoom;
      ctx.stroke();
      ctx.restore();
    }

    // 4. 绘制城市节点
    points.forEach((p, idx) => {
      const isHovered = hoveredIdx === idx;
      const isDragging = draggingIdx === idx;
      const baseRadius = isDragging ? 10 : isHovered ? 9 : 7;
      const radius = baseRadius / Math.sqrt(zoom);

      // 节点阴影
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.15)';
      ctx.shadowBlur = 6 / zoom;
      ctx.shadowOffsetY = 2 / zoom;

      // 节点底色与边框
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = idx === 0 ? '#10b981' : isHovered ? '#3b82f6' : '#ffffff';
      ctx.fill();

      ctx.lineWidth = (idx === 0 ? 2.5 : 2) / zoom;
      ctx.strokeStyle = idx === 0 ? '#059669' : isHovered ? '#1d4ed8' : '#3b82f6';
      ctx.stroke();
      ctx.restore();

      // 城市名称或序号
      const fontSize = Math.max(9, Math.min(14, 11 / Math.sqrt(zoom)));
      ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = '#1e293b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = p.name || `${p.id}`;
      ctx.fillText(label, p.x, p.y - (radius + 8 / zoom));
    });

    ctx.restore();
  }, [points, bestTour, currentTour, pheromone, hoveredIdx, draggingIdx, zoom, panOffset]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col"
    >
      {/* 顶部状态条 */}
      <div className="px-4 py-2.5 bg-slate-50/90 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
        <div className="flex items-center gap-3">
          <span className="font-medium text-slate-800 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-600"></span>
            城市拓扑地图 ({points.length} 节点)
          </span>
          {activeAlgorithm && (
            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200/60 font-mono text-[11px]">
              {activeAlgorithm} 实时寻优中
            </span>
          )}
          {pheromone && (
            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200/60 flex items-center gap-1 text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
              信息素热力追踪
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-slate-500 text-[11px] hidden md:flex">
          <span className="flex items-center gap-1">
            <Move className="w-3 h-3 text-slate-400" />
            按住拖拽画布平移
          </span>
          <span>·</span>
          <span>滚轮缩放</span>
          {isEditable && (
            <>
              <span>·</span>
              <span className="text-blue-600 font-medium">点击空白新增城市</span>
            </>
          )}
        </div>
      </div>

      {/* 画布核心视口 */}
      <div className="relative flex-1 w-full min-h-[420px] bg-slate-50/40 select-none">
        <canvas
          ref={canvasRef}
          width={960}
          height={580}
          className={`w-full h-full object-contain ${
            isPanning ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />

        {/* 悬浮交互视口控制栏 (Zoom, Pan, Center Controls) */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 bg-white/90 backdrop-blur-md p-1 rounded-lg border border-slate-200 shadow-md">
          {/* 缩放比例 */}
          <span className="px-2 py-1 font-mono text-xs font-semibold text-slate-700 bg-slate-100/80 rounded border border-slate-200/60 min-w-[50px] text-center">
            {Math.round(zoom * 100)}%
          </span>

          {/* 放大 */}
          <button
            onClick={handleZoomIn}
            title="放大 (Zoom In)"
            className="p-1.5 rounded hover:bg-slate-100 text-slate-700 hover:text-blue-600 transition-colors cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          {/* 缩小 */}
          <button
            onClick={handleZoomOut}
            title="缩小 (Zoom Out)"
            className="p-1.5 rounded hover:bg-slate-100 text-slate-700 hover:text-blue-600 transition-colors cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          {/* 整体居中 */}
          <button
            onClick={handleFitCenter}
            title="整体居中并适配 (Fit to Center)"
            className="px-2.5 py-1 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>居中</span>
          </button>

          {/* 重置 1:1 */}
          <button
            onClick={handleReset}
            title="重置视角 (100%)"
            className="p-1.5 rounded hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 底部浮动操作提示徽标 */}
        <div className="absolute bottom-3 left-3 pointer-events-none bg-white/80 backdrop-blur-xs px-2.5 py-1 rounded-md border border-slate-200 text-[11px] text-slate-500 flex items-center gap-2 shadow-2xs">
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          <span>双击或拖拽节点调整坐标 · 空白处点击添加节点</span>
        </div>
      </div>
    </div>
  );
};

