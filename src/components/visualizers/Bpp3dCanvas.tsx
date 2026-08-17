import React, { useRef, useEffect, useState } from 'react';
import { Box3D } from '../../types';

interface Bpp3dCanvasProps {
  container: { L: number; W: number; H: number };
  boxes: Box3D[];
  fillRate: number;
}

export const Bpp3dCanvas: React.FC<Bpp3dCanvasProps> = ({
  container,
  boxes,
  fillRate,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [yaw, setYaw] = useState<number>(35); // 水平旋转角度
  const [pitch, setPitch] = useState<number>(25); // 仰角
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [lastMousePos, setLastMousePos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // 3D 投影函数 (正交等轴透视)
  const project3D = (
    x: number,
    y: number,
    z: number,
    cx: number,
    cy: number,
    scale: number,
    radYaw: number,
    radPitch: number
  ) => {
    // 居中偏移
    const ox = x - container.L / 2;
    const oy = y - container.W / 2;
    const oz = z - container.H / 2;

    // 绕 Y 轴旋转 (Yaw)
    const x1 = ox * Math.cos(radYaw) - oy * Math.sin(radYaw);
    const y1 = ox * Math.sin(radYaw) + oy * Math.cos(radYaw);
    const z1 = oz;

    // 绕 X 轴旋转 (Pitch)
    const x2 = x1;
    const y2 = y1 * Math.cos(radPitch) - z1 * Math.sin(radPitch);
    const z2 = y1 * Math.sin(radPitch) + z1 * Math.cos(radPitch);

    return {
      px: cx + x2 * scale,
      py: cy - z2 * scale,
      depth: y2,
    };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setLastMousePos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - lastMousePos.x;
    const dy = e.clientY - lastMousePos.y;
    setYaw((prev) => (prev + dx * 0.5) % 360);
    setPitch((prev) => Math.max(5, Math.min(85, prev + dy * 0.5)));
    setLastMousePos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const cx = width / 2;
    const cy = height / 2 + 30;
    const scale = Math.min(width / (container.L * 1.8), height / (container.H * 2.2));

    const radYaw = (yaw * Math.PI) / 180;
    const radPitch = (pitch * Math.PI) / 180;

    // 1. 绘制集装箱底板与线框
    const { L, W, H } = container;
    const corners = [
      project3D(0, 0, 0, cx, cy, scale, radYaw, radPitch),
      project3D(L, 0, 0, cx, cy, scale, radYaw, radPitch),
      project3D(L, W, 0, cx, cy, scale, radYaw, radPitch),
      project3D(0, W, 0, cx, cy, scale, radYaw, radPitch),
      project3D(0, 0, H, cx, cy, scale, radYaw, radPitch),
      project3D(L, 0, H, cx, cy, scale, radYaw, radPitch),
      project3D(L, W, H, cx, cy, scale, radYaw, radPitch),
      project3D(0, W, H, cx, cy, scale, radYaw, radPitch),
    ];

    // 底板灰色填充
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(corners[0].px, corners[0].py);
    ctx.lineTo(corners[1].px, corners[1].py);
    ctx.lineTo(corners[2].px, corners[2].py);
    ctx.lineTo(corners[3].px, corners[3].py);
    ctx.closePath();
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();
    ctx.restore();

    // 2. 收集所有装载箱子的多边形并按深度排序 (Painter's Algorithm)
    interface PolyFace {
      points: { px: number; py: number }[];
      depth: number;
      color: string;
      label?: string;
    }

    const faces: PolyFace[] = [];

    boxes.forEach((box) => {
      if (!box.placed) return;
      const { x, y, z } = box.placed;
      const { w, d, h } = box;
      const color = box.color || '#3b82f6';

      const bCorners = [
        project3D(x, y, z, cx, cy, scale, radYaw, radPitch),
        project3D(x + w, y, z, cx, cy, scale, radYaw, radPitch),
        project3D(x + w, y + d, z, cx, cy, scale, radYaw, radPitch),
        project3D(x, y + d, z, cx, cy, scale, radYaw, radPitch),
        project3D(x, y, z + h, cx, cy, scale, radYaw, radPitch),
        project3D(x + w, y, z + h, cx, cy, scale, radYaw, radPitch),
        project3D(x + w, y + d, z + h, cx, cy, scale, radYaw, radPitch),
        project3D(x, y + d, z + h, cx, cy, scale, radYaw, radPitch),
      ];

      const avgDepth = (bCorners[0].depth + bCorners[6].depth) / 2;

      // 顶面
      faces.push({
        points: [bCorners[4], bCorners[5], bCorners[6], bCorners[7]],
        depth: avgDepth - 5,
        color: lightenColor(color, 25),
        label: box.name.split(' ')[0],
      });

      // 前面
      faces.push({
        points: [bCorners[0], bCorners[1], bCorners[5], bCorners[4]],
        depth: avgDepth,
        color: color,
      });

      // 侧面
      faces.push({
        points: [bCorners[1], bCorners[2], bCorners[6], bCorners[5]],
        depth: avgDepth + 2,
        color: darkenColor(color, 20),
      });
    });

    // 深度排序
    faces.sort((a, b) => b.depth - a.depth);

    // 渲染箱子各个面
    faces.forEach((face) => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(face.points[0].px, face.points[0].py);
      for (let i = 1; i < face.points.length; i++) {
        ctx.lineTo(face.points[i].px, face.points[i].py);
      }
      ctx.closePath();
      ctx.fillStyle = face.color;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.stroke();

      if (face.label) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const mx = (face.points[0].px + face.points[2].px) / 2;
        const my = (face.points[0].py + face.points[2].py) / 2;
        ctx.fillText(face.label, mx, my);
      }
      ctx.restore();
    });

    // 3. 绘制集装箱外轮廓半透明晶格边框
    ctx.save();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);

    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];

    edges.forEach(([u, v]) => {
      ctx.beginPath();
      ctx.moveTo(corners[u].px, corners[u].py);
      ctx.lineTo(corners[v].px, corners[v].py);
      ctx.stroke();
    });
    ctx.restore();
  }, [container, boxes, yaw, pitch]);

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
      <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-4">
          <span className="font-semibold text-slate-800">
            三维集装箱装载视图 ({container.L}×{container.W}×{container.H})
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-medium">
            容积空间利用率: <strong className="font-mono">{fillRate.toFixed(1)}%</strong>
          </span>
        </div>
        <div className="flex items-center gap-2 text-slate-500 text-[11px]">
          <span>按住鼠标左键拖拽旋转视角 (水平: {Math.round(yaw)}° / 仰角: {Math.round(pitch)}°)</span>
        </div>
      </div>

      <div
        className="relative flex-1 w-full min-h-[360px] bg-slate-50/40 cursor-grab active:cursor-grabbing"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <canvas
          ref={canvasRef}
          width={900}
          height={560}
          className="w-full h-full object-contain pointer-events-none"
        />
      </div>
    </div>
  );
};

// 简易颜色调光辅助函数
function lightenColor(color: string, percent: number): string {
  return adjustBrightness(color, percent);
}

function darkenColor(color: string, percent: number): string {
  return adjustBrightness(color, -percent);
}

function adjustBrightness(col: string, percent: number): string {
  let num = parseInt(col.replace('#', ''), 16);
  let r = (num >> 16) + Math.round(255 * (percent / 100));
  let g = ((num >> 8) & 0x00ff) + Math.round(255 * (percent / 100));
  let b = (num & 0x0000ff) + Math.round(255 * (percent / 100));
  r = Math.min(255, Math.max(0, r));
  g = Math.min(255, Math.max(0, g));
  b = Math.min(255, Math.max(0, b));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}
