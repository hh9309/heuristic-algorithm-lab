import React from 'react';
import { JspJob, JspScheduleItem } from '../../types';

interface JspGanttProps {
  jobs: JspJob[];
  schedule: JspScheduleItem[];
  makespan: number;
  machineCount: number;
}

export const JspGantt: React.FC<JspGanttProps> = ({
  jobs,
  schedule,
  makespan,
  machineCount,
}) => {
  const maxTime = Math.max(makespan, 40);
  const timeMarks = Array.from({ length: Math.ceil(maxTime / 5) + 1 }, (_, i) => i * 5);

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
      {/* 顶部指标 */}
      <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-4">
          <span className="font-semibold text-slate-800">
            车间排产甘特图 (Job Shop Scheduling Gantt)
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 font-medium">
            最大完工时间 (Makespan): <strong className="font-mono">{makespan}</strong> 时间单位
          </span>
        </div>
        <div className="flex items-center gap-3">
          {jobs.map((j) => (
            <div key={j.id} className="flex items-center gap-1.5 text-xs text-slate-600">
              <span className="w-3 h-3 rounded-xs" style={{ backgroundColor: j.color }}></span>
              <span>{j.name.split(' ')[0]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 甘特图主体 */}
      <div className="p-4 overflow-x-auto">
        <div className="min-w-[640px]">
          {/* 时间轴刻度 */}
          <div className="flex ml-20 mb-2 border-b border-slate-200 pb-1 text-[11px] text-slate-600 relative h-5">
            {timeMarks.map((t) => {
              const leftPercent = (t / maxTime) * 100;
              if (leftPercent > 100) return null;
              return (
                <div
                  key={t}
                  className="absolute transform -translate-x-1/2 flex flex-col items-center"
                  style={{ left: `${leftPercent}%` }}
                >
                  <span>{t}</span>
                  <div className="w-px h-1.5 bg-slate-300"></div>
                </div>
              );
            })}
          </div>

          {/* 机器行 */}
          <div className="space-y-3 relative">
            {Array.from({ length: machineCount }, (_, mId) => {
              const machineOps = schedule.filter((s) => s.machineId === mId);
              return (
                <div key={mId} className="flex items-center h-10 group">
                  {/* 机器标签 */}
                  <div className="w-20 shrink-0 text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-slate-400 group-hover:bg-blue-600 transition-colors"></span>
                    机器 M{mId + 1}
                  </div>

                  {/* 时间轨道 */}
                  <div className="flex-1 h-full bg-slate-100/70 rounded-md relative border border-slate-200/60 overflow-hidden">
                    {/* 背景网格细线 */}
                    {timeMarks.map((t) => {
                      const leftPercent = (t / maxTime) * 100;
                      if (leftPercent > 100) return null;
                      return (
                        <div
                          key={t}
                          className="absolute top-0 bottom-0 w-px bg-slate-200/60"
                          style={{ left: `${leftPercent}%` }}
                        ></div>
                      );
                    })}

                    {/* 工序方块 */}
                    {machineOps.map((op, idx) => {
                      const left = (op.startTime / maxTime) * 100;
                      const width = (op.duration / maxTime) * 100;
                      return (
                        <div
                          key={idx}
                          className="absolute top-1 bottom-1 rounded flex items-center justify-center text-white text-[11px] font-medium shadow-2xs transition-transform hover:scale-[1.02] cursor-pointer"
                          style={{
                            left: `${left}%`,
                            width: `${Math.max(width, 1.5)}%`,
                            backgroundColor: op.color,
                          }}
                          title={`工件 J${op.jobId} (第${op.opIndex}道工序) | [${op.startTime} -> ${op.endTime}] 持续: ${op.duration}`}
                        >
                          <span className="truncate px-1">
                            J{op.jobId}-O{op.opIndex} ({op.duration})
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Makespan 竖红虚线 */}
            {makespan > 0 && (
              <div
                className="absolute top-0 bottom-0 w-0.5 border-r-2 border-red-500 border-dashed z-10 pointer-events-none"
                style={{ left: `calc(80px + (100% - 80px) * ${makespan / maxTime})` }}
              >
                <span className="absolute -top-4 -right-8 bg-red-600 text-white text-[10px] px-1.5 py-0.5 rounded font-mono shadow-xs">
                  Cmax={makespan}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
