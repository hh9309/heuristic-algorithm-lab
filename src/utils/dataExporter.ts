import { Point2D, Box3D, JspJob, Asset, ProblemType } from '../types';

/**
 * 运筹与启发式算法数据导出与下载工具
 */

export interface ExportDataPayload {
  problemType: ProblemType;
  title: string;
  tspData?: {
    points: Point2D[];
    distanceMatrix?: number[][];
    bestTour?: number[];
    bestDistance?: number;
  };
  vrpData?: {
    depot: Point2D;
    customers: Point2D[];
    capacity: number;
    bestOrder?: number[];
    bestCost?: number;
  };
  jspData?: {
    jobs: JspJob[];
    machineCount: number;
    bestSequence?: number[];
    bestMakespan?: number;
  };
  bpp3dData?: {
    container: { w: number; h: number; d: number; maxWeight: number };
    boxes: Box3D[];
    bestOrder?: number[];
    bestFillRate?: number;
  };
  portfolioData?: {
    assets: Asset[];
    bestWeights?: number[];
    bestSharpe?: number;
  };
}

/**
 * 触发浏览器本地文件下载
 */
export function triggerFileDownload(content: string, filename: string, mimeType: string = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * 生成 JSON 格式数据
 */
export function generateJsonExport(payload: ExportDataPayload): string {
  const exportObject = {
    metadata: {
      generator: 'Heuristic & Operations Research Interactive Lab',
      problemType: payload.problemType,
      problemTitle: payload.title,
      exportTimestamp: new Date().toISOString(),
      version: '2.0.0',
    },
    ...payload,
  };
  return JSON.stringify(exportObject, null, 2);
}

/**
 * 生成 CSV 格式数据
 */
export function generateCsvExport(payload: ExportDataPayload): string {
  const type = payload.problemType;

  if (type === 'TSP' && payload.tspData) {
    let csv = 'node_id,node_name,coord_x,coord_y\n';
    payload.tspData.points.forEach((p, idx) => {
      csv += `${p.id || idx + 1},"${p.name || `Node_${p.id || idx + 1}`}",${p.x},${p.y}\n`;
    });
    return csv;
  }

  if (type === 'VRP' && payload.vrpData) {
    let csv = 'type,customer_id,name,coord_x,coord_y,demand,ready_time,due_date,service_time\n';
    const d = payload.vrpData.depot;
    csv += `depot,0,"${d.name || 'Central_Depot'}",${d.x},${d.y},0,0,1000,0\n`;
    payload.vrpData.customers.forEach((c) => {
      csv += `customer,${c.id},"${c.name || `Cust_${c.id}`}",${c.x},${c.y},${c.demand || 10},0,1000,10\n`;
    });
    return csv;
  }

  if (type === 'JSP' && payload.jspData) {
    let csv = 'job_id,job_name,operation_index,machine_id,duration\n';
    payload.jspData.jobs.forEach((j) => {
      j.operations.forEach((op, opIdx) => {
        csv += `${j.id},"${j.name}",${opIdx + 1},${op.machineId},${op.duration}\n`;
      });
    });
    return csv;
  }

  if (type === 'BPP3D' && payload.bpp3dData) {
    let csv = 'box_id,box_name,width_w,height_h,depth_d,weight,volume\n';
    payload.bpp3dData.boxes.forEach((b) => {
      const vol = b.w * b.h * b.d;
      csv += `${b.id},"${b.name}",${b.w},${b.h},${b.d},${b.weight},${vol}\n`;
    });
    return csv;
  }

  if (type === 'PORTFOLIO' && payload.portfolioData) {
    let csv = 'asset_id,name,code,expected_return_pct,volatility_pct,optimized_weight\n';
    payload.portfolioData.assets.forEach((a, idx) => {
      const w = payload.portfolioData?.bestWeights?.[idx] ?? a.weight;
      csv += `${a.id},"${a.name}","${a.code}",${a.expectedReturn},${a.volatility},${w.toFixed(4)}\n`;
    });
    return csv;
  }

  return 'No data available for this problem type.';
}

/**
 * 生成运筹学界标准 Benchmark 基准格式
 * - TSP: TSPLIB (.tsp)
 * - VRP: Solomon CVRPTW (.txt / .vrp)
 * - JSP: Taillard / OR-Library (.txt)
 * - BPP3D: 3D-BPP Spec (.txt)
 * - PORTFOLIO: Portfolio Matrix (.txt)
 */
export function generateBenchmarkExport(payload: ExportDataPayload): { content: string; filename: string; formatName: string } {
  const type = payload.problemType;

  if (type === 'TSP' && payload.tspData) {
    const points = payload.tspData.points;
    let tsplib = `NAME: TSP_SANDBOX_INSTANCE\n`;
    tsplib += `TYPE: TSP\n`;
    tsplib += `COMMENT: Exported from Operations Research & Heuristics Lab Sandbox\n`;
    tsplib += `DIMENSION: ${points.length}\n`;
    tsplib += `EDGE_WEIGHT_TYPE: EUC_2D\n`;
    tsplib += `NODE_COORD_SECTION\n`;
    points.forEach((p, idx) => {
      tsplib += `${p.id || idx + 1} ${p.x.toFixed(2)} ${p.y.toFixed(2)}\n`;
    });
    tsplib += `EOF\n`;
    return {
      content: tsplib,
      filename: `tsp_instance_${points.length}nodes.tsp`,
      formatName: 'TSPLIB 标准格式 (.tsp)',
    };
  }

  if (type === 'VRP' && payload.vrpData) {
    const { depot, customers, capacity } = payload.vrpData;
    let solomon = `VRP / CVRPTW BENCHMARK DATASET\n`;
    solomon += `NUMBER_OF_CUSTOMERS: ${customers.length}\n`;
    solomon += `VEHICLE_CAPACITY: ${capacity}\n\n`;
    solomon += `CUSTOMER_DATA\n`;
    solomon += `CUST_NO.  XCOORD.  YCOORD.  DEMAND   READY_TIME  DUE_DATE  SERVICE_TIME\n`;
    solomon += `0         ${depot.x.toFixed(1).padEnd(8)} ${depot.y.toFixed(1).padEnd(8)} 0        0           1000      0\n`;
    customers.forEach((c) => {
      solomon += `${c.id.toString().padEnd(9)} ${c.x.toFixed(1).padEnd(8)} ${c.y.toFixed(1).padEnd(8)} ${(c.demand || 10).toString().padEnd(8)} 0           1000      10\n`;
    });
    return {
      content: solomon,
      filename: `vrp_cvrp_capacity${capacity}.txt`,
      formatName: 'Solomon / CVRPTW 基准格式 (.txt)',
    };
  }

  if (type === 'JSP' && payload.jspData) {
    const { jobs, machineCount } = payload.jspData;
    let taillard = `JSP TAILLARD / OR-LIBRARY BENCHMARK\n`;
    taillard += `${jobs.length} ${machineCount}\n`;
    taillard += `# Each line represents a job: (machine_id duration) pairs\n`;
    jobs.forEach((j) => {
      const line = j.operations.map((op) => `${op.machineId} ${op.duration}`).join(' ');
      taillard += `${line}\n`;
    });
    return {
      content: taillard,
      filename: `jsp_${jobs.length}jobs_${machineCount}machines.txt`,
      formatName: 'Taillard JSP 调度格式 (.txt)',
    };
  }

  if (type === 'BPP3D' && payload.bpp3dData) {
    const { container, boxes } = payload.bpp3dData;
    let bppSpec = `3D BIN PACKING PROBLEM INSTANCE\n`;
    bppSpec += `CONTAINER_DIMENSIONS: L=${container.w} W=${container.h} H=${container.d} MAX_WEIGHT=${container.maxWeight}\n`;
    bppSpec += `TOTAL_BOXES_COUNT: ${boxes.length}\n\n`;
    bppSpec += `BOX_ID  LENGTH  WIDTH  HEIGHT  WEIGHT  NAME\n`;
    boxes.forEach((b) => {
      bppSpec += `${b.id.toString().padEnd(7)} ${b.w.toString().padEnd(7)} ${b.h.toString().padEnd(6)} ${b.d.toString().padEnd(7)} ${b.weight.toString().padEnd(7)} ${b.name}\n`;
    });
    return {
      content: bppSpec,
      filename: `bpp3d_${boxes.length}items_instance.txt`,
      formatName: '3D-BPP 装箱基准格式 (.txt)',
    };
  }

  if (type === 'PORTFOLIO' && payload.portfolioData) {
    const { assets } = payload.portfolioData;
    let portSpec = `MARKOWITZ PORTFOLIO OPTIMIZATION INSTANCE\n`;
    portSpec += `NUMBER_OF_ASSETS: ${assets.length}\n\n`;
    portSpec += `ASSET_ID  CODE    NAME                 RETURN(%)  RISK(%)  OPTIMAL_WEIGHT\n`;
    assets.forEach((a, idx) => {
      const w = payload.portfolioData?.bestWeights?.[idx] ?? a.weight;
      portSpec += `${a.id.toString().padEnd(9)} ${a.code.padEnd(7)} ${a.name.padEnd(20)} ${a.expectedReturn.toFixed(2).padEnd(10)} ${a.volatility.toFixed(2).padEnd(8)} ${w.toFixed(4)}\n`;
    });
    return {
      content: portSpec,
      filename: `portfolio_${assets.length}assets.txt`,
      formatName: 'Markowitz 资产组合格式 (.txt)',
    };
  }

  return {
    content: JSON.stringify(payload, null, 2),
    filename: `problem_data.json`,
    formatName: '通用数据格式 (.json)',
  };
}

/**
 * 生成配套 Python 独立求解脚本 (方便用户下载到本地直接 python run.py)
 */
export function generatePythonScript(payload: ExportDataPayload): string {
  const type = payload.problemType;

  if (type === 'TSP' && payload.tspData) {
    return `# -*- coding: utf-8 -*-
"""
启发式算法与运筹优化实验室 - TSP 本地求解脚本
问题规模: ${payload.tspData.points.length} 节点
使用算法: 2-Opt 局部搜索 + 模拟退火 (Simulated Annealing)
"""

import math
import random
import json

# 1. 节点坐标数据
NODES = ${JSON.stringify(payload.tspData.points.map(p => ({ id: p.id, name: p.name, x: p.x, y: p.y })), null, 2)}

def euclidean_dist(p1, p2):
    return math.sqrt((p1['x'] - p2['x'])**2 + (p1['y'] - p2['y'])**2)

# 计算距离矩阵
N = len(NODES)
dist_matrix = [[euclidean_dist(NODES[i], NODES[j]) for j in range(N)] for i in range(N)]

def tour_length(tour):
    total = 0
    for i in range(len(tour)):
        total += dist_matrix[tour[i]][tour[(i + 1) % len(tour)]]
    return total

def two_opt_swap(tour, i, k):
    return tour[:i] + tour[i:k + 1][::-1] + tour[k + 1:]

def solve_tsp_simulated_annealing(max_iterations=1000, initial_temp=500.0, cooling_rate=0.995):
    current_tour = list(range(N))
    random.shuffle(current_tour)
    current_cost = tour_length(current_tour)
    
    best_tour = list(current_tour)
    best_cost = current_cost
    temp = initial_temp
    
    for it in range(max_iterations):
        i = random.randint(0, N - 2)
        k = random.randint(i + 1, N - 1)
        candidate = two_opt_swap(current_tour, i, k)
        candidate_cost = tour_length(candidate)
        
        delta = candidate_cost - current_cost
        if delta < 0 or random.random() < math.exp(-delta / max(temp, 1e-6)):
            current_tour = candidate
            current_cost = candidate_cost
            if current_cost < best_cost:
                best_cost = current_cost
                best_tour = list(current_tour)
                
        temp *= cooling_rate
        if (it + 1) % 100 == 0:
            print(f"Iter {it + 1:4d} | Current Cost: {current_cost:.2f} | Best Cost: {best_cost:.2f} | Temp: {temp:.2f}")
            
    return best_tour, best_cost

if __name__ == '__main__':
    print("=== 开始本地求解 TSP 问题 ===")
    best_tour, best_cost = solve_tsp_simulated_annealing()
    print(f"\\n最优路径规划: {best_tour}")
    print(f"最优总里程: {best_cost:.2f} km")
`;
  }

  // 通用 Python 载入脚本
  return `# -*- coding: utf-8 -*-
"""
启发式算法与运筹优化实验室 - ${payload.title} 数据加载与求解器
"""
import json

with open('${payload.problemType.toLowerCase()}_data.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

print("成功加载问题数据:", data['metadata']['problemTitle'])
`;
}
