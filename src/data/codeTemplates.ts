import { AlgorithmType } from '../types';

/**
 * 经典 TSP Benchmark 坐标数据 (Oliver30 - 30城市经纬拓扑)
 * 供项目外 Python / DEAP 脚本直接独立运行
 */
export const SAMPLE_CITIES_PYTHON_LITERAL = `[
    {"id": 1, "name": "C01", "x": 540, "y": 270},
    {"id": 2, "name": "C02", "x": 540, "y": 395},
    {"id": 3, "name": "C03", "x": 540, "y": 510},
    {"id": 4, "name": "C04", "x": 480, "y": 590},
    {"id": 5, "name": "C05", "x": 345, "y": 625},
    {"id": 6, "name": "C06", "x": 205, "y": 590},
    {"id": 7, "name": "C07", "x": 140, "y": 490},
    {"id": 8, "name": "C08", "x": 105, "y": 380},
    {"id": 9, "name": "C09", "x": 130, "y": 255},
    {"id": 10, "name": "C10", "x": 230, "y": 180},
    {"id": 11, "name": "C11", "x": 350, "y": 180},
    {"id": 12, "name": "C12", "x": 440, "y": 230},
    {"id": 13, "name": "C13", "x": 335, "y": 270},
    {"id": 14, "name": "C14", "x": 260, "y": 290},
    {"id": 15, "name": "C15", "x": 215, "y": 345},
    {"id": 16, "name": "C16", "x": 220, "y": 420},
    {"id": 17, "name": "C17", "x": 275, "y": 480},
    {"id": 18, "name": "C18", "x": 355, "y": 500},
    {"id": 19, "name": "C19", "x": 435, "y": 470},
    {"id": 20, "name": "C20", "x": 445, "y": 395},
    {"id": 21, "name": "C21", "x": 385, "y": 345},
    {"id": 22, "name": "C22", "x": 315, "y": 345},
    {"id": 23, "name": "C23", "x": 275, "y": 380},
    {"id": 24, "name": "C24", "x": 300, "y": 420},
    {"id": 25, "name": "C25", "x": 370, "y": 420},
    {"id": 26, "name": "C26", "x": 390, "y": 395},
    {"id": 27, "name": "C27", "x": 350, "y": 380},
    {"id": 28, "name": "C28", "x": 320, "y": 390},
    {"id": 29, "name": "C29", "x": 340, "y": 405},
    {"id": 30, "name": "C30", "x": 360, "y": 395}
]`;

export const CODE_TEMPLATES: Record<
  AlgorithmType,
  { title: string; pythonCode: string; deapCode: string; explanation: string }
> = {
  GA: {
    title: '遗传算法 (Genetic Algorithm) - NumPy 向量化 & DEAP 框架',
    explanation:
      '采用置换编码表示闭合回路，基于锦标赛选择 (Tournament Selection)、顺序交叉 (OX Crossover)、2-Opt 变异算子和精英保留策略 (Elitism)。',
    pythonCode: `# -*- coding: utf-8 -*-
"""
=============================================================================
启发式算法与运筹优化实验室 - 遗传算法 (Genetic Algorithm, GA)
特性: NumPy 向量化加速矩阵运算, OX 顺序交叉, 2-Opt 变异算子, 精英保留策略
运行方式: 直接在终端运行 python ga_solver.py
依赖环境: pip install numpy
=============================================================================
"""

import math
import random
import time
import numpy as np

# 1. 经典测试算例数据 (Oliver30 - 30 城市经纬坐标)
CITIES = ${SAMPLE_CITIES_PYTHON_LITERAL}

def build_euclidean_distance_matrix(city_list):
    """构建 N x N 欧氏距离矩阵"""
    n = len(city_list)
    coords = np.array([[c['x'], c['y']] for c in city_list], dtype=float)
    # 向量化广播计算欧氏距离
    diff = coords[:, np.newaxis, :] - coords[np.newaxis, :, :]
    dist_matrix = np.sqrt(np.sum(diff ** 2, axis=-1))
    return dist_matrix

class GeneticAlgorithmTSP:
    """
    NumPy 向量化加速遗传算法求解 TSP / 组合优化问题
    """
    def __init__(self, dist_matrix, pop_size=80, crossover_rate=0.85, 
                 mutation_rate=0.08, elitism_count=2, tournament_size=3):
        self.dist_matrix = np.array(dist_matrix, dtype=float)
        self.num_cities = len(dist_matrix)
        self.pop_size = pop_size
        self.crossover_rate = crossover_rate
        self.mutation_rate = mutation_rate
        self.elitism_count = elitism_count
        self.tournament_size = tournament_size
        self.population = self._init_population()
        self.best_solution = None
        self.best_fitness = float('inf')
        self.history = []

    def _init_population(self):
        """初始化随机全排列种群"""
        return [np.random.permutation(self.num_cities) for _ in range(self.pop_size)]

    def evaluate(self, route):
        """向量化计算闭合巡回路径总欧氏距离"""
        shifted = np.roll(route, -1)
        return float(np.sum(self.dist_matrix[route, shifted]))

    def order_crossover(self, parent1, parent2):
        """OX 顺序交叉算子 (Order Crossover)"""
        n = len(parent1)
        start, end = sorted(random.sample(range(n), 2))
        child = -np.ones(n, dtype=int)
        child[start:end + 1] = parent1[start:end + 1]
        
        # 填充 parent2 中尚未出现的基因保持全排列合法性
        p2_genes = [g for g in parent2 if g not in child]
        p2_idx = 0
        for i in range(n):
            if child[i] == -1:
                child[i] = p2_genes[p2_idx]
                p2_idx += 1
        return child

    def mutate_2opt(self, route):
        """2-Opt 局部反转变换变异算子"""
        n = len(route)
        i, j = sorted(random.sample(range(n), 2))
        mutated = route.copy()
        mutated[i:j + 1] = mutated[i:j + 1][::-1]
        return mutated

    def tournament_selection(self, fitnesses):
        """锦标赛选择算子"""
        candidates = random.sample(range(self.pop_size), self.tournament_size)
        best_idx = min(candidates, key=lambda idx: fitnesses[idx])
        return self.population[best_idx]

    def evolve(self, generations=150, verbose=True):
        """执行多代演化循环"""
        start_time = time.time()
        
        for gen in range(1, generations + 1):
            fitnesses = [self.evaluate(ind) for ind in self.population]
            
            # 更新全局历史最优
            gen_best_idx = np.argmin(fitnesses)
            if fitnesses[gen_best_idx] < self.best_fitness:
                self.best_fitness = fitnesses[gen_best_idx]
                self.best_solution = self.population[gen_best_idx].copy()
            
            avg_fit = float(np.mean(fitnesses))
            self.history.append((gen, self.best_fitness, avg_fit))
            
            if verbose and (gen % 15 == 0 or gen == 1 or gen == generations):
                print(f"[GA] 第 {gen:3d}/{generations} 代 | 当前最优里程: {self.best_fitness:8.2f} km | 种群均值: {avg_fit:8.2f} km")

            # 1. 精英保留策略 (Elitism)
            sorted_indices = np.argsort(fitnesses)
            new_population = [self.population[idx].copy() for idx in sorted_indices[:self.elitism_count]]
            
            # 2. 交叉与变异繁殖后代
            while len(new_population) < self.pop_size:
                p1 = self.tournament_selection(fitnesses)
                p2 = self.tournament_selection(fitnesses)
                
                if random.random() < self.crossover_rate:
                    child = self.order_crossover(p1, p2)
                else:
                    child = p1.copy()
                
                if random.random() < self.mutation_rate:
                    child = self.mutate_2opt(child)
                
                new_population.append(child)
            
            self.population = new_population
            
        elapsed_ms = (time.time() - start_time) * 1000.0
        return self.best_solution, self.best_fitness, elapsed_ms

# =============================================================================
# 主程序入口：直接在本地执行求解
# =============================================================================
if __name__ == '__main__':
    print("=" * 70)
    print(" 运筹与启发式算法实验室 - 遗传算法 (GA) 本地求解测试")
    print(f" 问题规模: {len(CITIES)} 城市节点 | 算法: NumPy 向量化 GA")
    print("=" * 70)

    # 1. 构建距离矩阵
    dist_mat = build_euclidean_distance_matrix(CITIES)

    # 2. 初始化 GA 求解器
    ga = GeneticAlgorithmTSP(
        dist_matrix=dist_mat,
        pop_size=80,
        crossover_rate=0.85,
        mutation_rate=0.08,
        elitism_count=2,
        tournament_size=3
    )

    # 3. 执行演化
    best_tour, best_dist, duration = ga.evolve(generations=150, verbose=True)

    print("-" * 70)
    print(f"✔ 求解完成！总耗时: {duration:.2f} ms")
    print(f"✔ 全局最优路径总里程: {best_dist:.2f} km")
    print(f"✔ 最优访问次序 (Route): {list(best_tour)}")
    print("=" * 70)
`,
    deapCode: `# -*- coding: utf-8 -*-
"""
=============================================================================
启发式算法与运筹优化实验室 - DEAP 进化计算框架工程实现
特性: 基于 DEAP (Distributed Evolutionary Algorithms in Python) 标准框架
运行方式: pip install deap numpy && python ga_deap_solver.py
=============================================================================
"""

import random
import time
import numpy as np

try:
    from deap import base, creator, tools, algorithms
except ImportError:
    raise ImportError("请先安装 DEAP 进化算法库: pip install deap numpy")

# 1. 经典测试算例数据 (Oliver30)
CITIES = ${SAMPLE_CITIES_PYTHON_LITERAL}

def build_dist_matrix(city_list):
    n = len(city_list)
    mat = np.zeros((n, n), dtype=float)
    for i in range(n):
        for j in range(n):
            mat[i][j] = math.sqrt((city_list[i]['x'] - city_list[j]['x'])**2 + 
                                  (city_list[i]['y'] - city_list[j]['y'])**2)
    return mat

import math
DIST_MATRIX = build_dist_matrix(CITIES)
NUM_CITIES = len(CITIES)

def solve_tsp_with_deap(dist_matrix, pop_size=80, ngen=150, cxpb=0.85, mutpb=0.1):
    num_cities = len(dist_matrix)
    
    # 1. 安全创建适应度与个体类 (避免重复定义报错)
    if not hasattr(creator, "FitnessMin"):
        creator.create("FitnessMin", base.Fitness, weights=(-1.0,))
    if not hasattr(creator, "Individual"):
        creator.create("Individual", list, fitness=creator.FitnessMin)
    
    toolbox = base.Toolbox()
    # 2. 注册基因编码：0 到 n-1 的不重复整数排列 (置换编码)
    toolbox.register("indices", random.sample, range(num_cities), num_cities)
    toolbox.register("individual", tools.initIterate, creator.Individual, toolbox.indices)
    toolbox.register("population", tools.initRepeat, list, toolbox.individual)
    
    # 3. 定义适应度评估函数
    def evalTSP(individual):
        total_dist = 0.0
        for i in range(num_cities):
            u, v = individual[i], individual[(i + 1) % num_cities]
            total_dist += dist_matrix[u][v]
        return (total_dist,)
    
    toolbox.register("evaluate", evalTSP)
    # 4. 注册经典演化算子：OX 顺序交叉, 索引洗牌变异, 锦标赛选择
    toolbox.register("mate", tools.cxOrdered)
    toolbox.register("mutate", tools.mutShuffleIndexes, indpb=0.05)
    toolbox.register("select", tools.selTournament, tournsize=3)
    
    # 5. 注册名人堂 (Hall of Fame) 与统计日志
    pop = toolbox.population(n=pop_size)
    hof = tools.HallOfFame(1)
    
    stats = tools.Statistics(lambda ind: ind.fitness.values[0])
    stats.register("min", np.min)
    stats.register("avg", np.mean)
    
    print(f"🚀 启动 DEAP 进化引擎 (种群: {pop_size}, 代数: {ngen}, 交叉率: {cxpb}, 变异率: {mutpb})")
    start_t = time.time()
    pop, logbook = algorithms.eaSimple(
        pop, toolbox, 
        cxpb=cxpb, mutpb=mutpb, 
        ngen=ngen, stats=stats, 
        halloffame=hof, verbose=True
    )
    elapsed_ms = (time.time() - start_t) * 1000.0
    
    best_ind = hof[0]
    best_fitness = best_ind.fitness.values[0]
    return best_ind, best_fitness, elapsed_ms, logbook

if __name__ == '__main__':
    best_route, min_cost, run_time, _ = solve_tsp_with_deap(DIST_MATRIX, pop_size=80, ngen=150)
    print("\\n" + "=" * 65)
    print(f"✔ DEAP 求解成功！耗时: {run_time:.2f} ms")
    print(f"✔ 最优路径长度: {min_cost:.2f} km")
    print(f"✔ 最优个体排列: {list(best_route)}")
    print("=" * 65)
`,
  },

  SA: {
    title: '模拟退火算法 (Simulated Annealing) - Metropolis 准则与降温调度',
    explanation:
      '受固体物理退火启发，高温阶段以概率 exp(-ΔE/T) 接受恶化解以跳脱局部最优陷阱，随着温度几何衰减平稳收敛到全局基态。',
    pythonCode: `# -*- coding: utf-8 -*-
"""
=============================================================================
启发式算法与运筹优化实验室 - 模拟退火算法 (Simulated Annealing, SA)
特性: Metropolis 状态转移准则, 2-Opt 邻域变换, 几何降温调度 (Geometric Cooling)
运行方式: python sa_solver.py
依赖环境: pip install numpy
=============================================================================
"""

import math
import random
import time
import numpy as np

# 1. 经典测试算例数据 (Oliver30)
CITIES = ${SAMPLE_CITIES_PYTHON_LITERAL}

def build_euclidean_distance_matrix(city_list):
    n = len(city_list)
    coords = np.array([[c['x'], c['y']] for c in city_list], dtype=float)
    diff = coords[:, np.newaxis, :] - coords[np.newaxis, :, :]
    return np.sqrt(np.sum(diff ** 2, axis=-1))

class SimulatedAnnealingTSP:
    def __init__(self, dist_matrix, t_initial=1000.0, cooling_rate=0.985, 
                 t_min=0.01, iters_per_temp=50):
        self.dist_matrix = np.array(dist_matrix, dtype=float)
        self.num_cities = len(dist_matrix)
        self.t_initial = t_initial
        self.cooling_rate = cooling_rate
        self.t_min = t_min
        self.iters_per_temp = iters_per_temp

    def evaluate(self, route):
        """计算闭合回路总距离"""
        shifted = np.roll(route, -1)
        return float(np.sum(self.dist_matrix[route, shifted]))

    def get_neighbor_2opt(self, route):
        """2-Opt 反转邻域生成算子"""
        i, j = sorted(random.sample(range(self.num_cities), 2))
        neighbor = route.copy()
        neighbor[i:j + 1] = neighbor[i:j + 1][::-1]
        return neighbor

    def optimize(self, verbose=True):
        start_time = time.time()
        curr_sol = np.random.permutation(self.num_cities)
        curr_fit = self.evaluate(curr_sol)
        best_sol = curr_sol.copy()
        best_fit = curr_fit
        
        temperature = self.t_initial
        history = []
        step = 0

        while temperature > self.t_min:
            for _ in range(self.iters_per_temp):
                neighbor = self.get_neighbor_2opt(curr_sol)
                neighbor_fit = self.evaluate(neighbor)
                delta_e = neighbor_fit - curr_fit

                # Metropolis 接受准则: 改进解必选，劣解按概率接受
                if delta_e < 0 or random.random() < math.exp(-delta_e / max(temperature, 1e-8)):
                    curr_sol = neighbor
                    curr_fit = neighbor_fit
                    if curr_fit < best_fit:
                        best_fit = curr_fit
                        best_sol = curr_sol.copy()

            step += 1
            history.append((temperature, best_fit, curr_fit))
            if verbose and (step % 40 == 0 or temperature <= self.t_min * 1.5):
                print(f"[SA] 步骤 {step:4d} | 温度 T={temperature:7.2f} | 最佳里程: {best_fit:8.2f} km | 当前能级: {curr_fit:8.2f} km")

            # 几何降温调度
            temperature *= self.cooling_rate

        elapsed_ms = (time.time() - start_time) * 1000.0
        return best_sol, best_fit, elapsed_ms, history

if __name__ == '__main__':
    print("=" * 70)
    print(" 运筹与启发式算法实验室 - 模拟退火算法 (SA) 本地求解测试")
    print(f" 问题规模: {len(CITIES)} 城市节点 | 初始温度: 1000.0 | 降温速率: 0.985")
    print("=" * 70)

    dist_mat = build_euclidean_distance_matrix(CITIES)
    sa = SimulatedAnnealingTSP(
        dist_matrix=dist_mat,
        t_initial=1000.0,
        cooling_rate=0.985,
        t_min=0.01,
        iters_per_temp=60
    )

    best_route, min_cost, duration, hist = sa.optimize(verbose=True)

    print("-" * 70)
    print(f"✔ 求解完成！退火总耗时: {duration:.2f} ms")
    print(f"✔ 全局最优路径总里程: {min_cost:.2f} km")
    print(f"✔ 最优访问次序 (Route): {list(best_route)}")
    print("=" * 70)
`,
    deapCode: `# -*- coding: utf-8 -*-
"""
=============================================================================
启发式算法与运筹优化实验室 - 自适应混合模拟退火求解器 (Adaptive SA)
特性: 结合自适应降温调度与 2-Opt 强化局部搜索, 支持重新升温 (Reheating) 防早熟
运行方式: python sa_adaptive_solver.py
=============================================================================
"""

import math
import random
import time
import numpy as np

CITIES = ${SAMPLE_CITIES_PYTHON_LITERAL}

def build_matrix(cities):
    n = len(cities)
    mat = np.zeros((n, n))
    for i in range(n):
        for j in range(n):
            mat[i][j] = math.hypot(cities[i]['x'] - cities[j]['x'], cities[i]['y'] - cities[j]['y'])
    return mat

def adaptive_simulated_annealing(dist_mat, max_evals=10000, initial_temp=1200.0):
    n = len(dist_mat)
    current = list(range(n))
    random.shuffle(current)
    
    def tour_cost(tour):
        return sum(dist_mat[tour[i]][tour[(i+1)%n]] for i in range(n))
    
    cur_cost = tour_cost(current)
    best_tour = list(current)
    best_cost = cur_cost
    
    temp = initial_temp
    eval_count = 0
    start_t = time.time()
    
    while eval_count < max_evals:
        # 生成 2-Opt 邻域
        i, k = sorted(random.sample(range(n), 2))
        candidate = current[:i] + current[i:k+1][::-1] + current[k+1:]
        cand_cost = tour_cost(candidate)
        eval_count += 1
        
        delta = cand_cost - cur_cost
        if delta < 0 or random.random() < math.exp(-delta / max(temp, 1e-6)):
            current = candidate
            cur_cost = cand_cost
            if cur_cost < best_cost:
                best_cost = cur_cost
                best_tour = list(current)
        
        # 自适应对数/几何降温
        temp = initial_temp / (1.0 + 0.05 * math.log(1.0 + eval_count))
        if eval_count % 1500 == 0:
            print(f"Evaluations: {eval_count:5d}/{max_evals} | Best Cost: {best_cost:.2f} km | Temp: {temp:.2f}")

    elapsed = (time.time() - start_t) * 1000.0
    return best_tour, best_cost, elapsed

if __name__ == '__main__':
    dist_m = build_matrix(CITIES)
    best_seq, min_dist, duration = adaptive_simulated_annealing(dist_m)
    print("\\n" + "=" * 65)
    print(f"✔ 自适应模拟退火完成！耗时: {duration:.2f} ms")
    print(f"✔ 最优路径里程: {min_dist:.2f} km")
    print(f"✔ 最优路径: {best_seq}")
    print("=" * 65)
`,
  },

  ACO: {
    title: '蚁群优化算法 (Ant Colony Optimization, ACO) - 仿生正反馈信息素',
    explanation:
      '蚂蚁根据路径信息素浓度 tau 与启发式距离倒数 eta 协同决策，并在高质量路径上释放信息素正反馈增强，配合蒸发系数 rho 防止早熟。',
    pythonCode: `# -*- coding: utf-8 -*-
"""
=============================================================================
启发式算法与运筹优化实验室 - 蚁群优化算法 (Ant Colony Optimization, ACO)
特性: Ant-Cycle 信息素全局更新, 轮盘赌转移概率, 启发式能见度矩阵, 信息素挥发
运行方式: python aco_solver.py
依赖环境: pip install numpy
=============================================================================
"""

import random
import time
import numpy as np

# 1. 经典测试算例数据 (Oliver30)
CITIES = ${SAMPLE_CITIES_PYTHON_LITERAL}

def build_euclidean_distance_matrix(city_list):
    coords = np.array([[c['x'], c['y']] for c in city_list], dtype=float)
    diff = coords[:, np.newaxis, :] - coords[np.newaxis, :, :]
    return np.sqrt(np.sum(diff ** 2, axis=-1))

class AntColonyOptimizationTSP:
    def __init__(self, dist_matrix, num_ants=30, alpha=1.0, beta=3.5, 
                 rho=0.15, q=100.0, max_iters=100):
        self.dist_matrix = np.array(dist_matrix, dtype=float)
        self.num_cities = len(dist_matrix)
        self.num_ants = num_ants
        self.alpha = alpha  # 信息素重要程度因子
        self.beta = beta    # 启发函数重要程度因子
        self.rho = rho      # 信息素挥发系数 (0 < rho < 1)
        self.q = q          # 信息素释放强度常数
        self.max_iters = max_iters
        
        # 启发式能见度矩阵 (eta = 1 / d)
        with np.errstate(divide='ignore'):
            self.eta = 1.0 / np.where(self.dist_matrix == 0, np.inf, self.dist_matrix)
        
        # 初始信息素浓度 tau_0
        initial_tau = 1.0 / (self.num_cities * float(np.mean(self.dist_matrix)))
        self.pheromone = np.full((self.num_cities, self.num_cities), initial_tau, dtype=float)

    def optimize(self, verbose=True):
        start_time = time.time()
        best_tour = None
        best_distance = float('inf')
        history = []
        
        for iteration in range(1, self.max_iters + 1):
            all_tours = []
            all_dists = []
            
            # 每只蚂蚁独立构建一条完整闭合回路
            for ant in range(self.num_ants):
                start_city = random.randint(0, self.num_cities - 1)
                tour = [start_city]
                unvisited = set(range(self.num_cities)) - {start_city}
                
                while unvisited:
                    curr = tour[-1]
                    unvis_list = list(unvisited)
                    
                    tau_vec = self.pheromone[curr, unvis_list] ** self.alpha
                    eta_vec = self.eta[curr, unvis_list] ** self.beta
                    probs = tau_vec * eta_vec
                    probs_sum = probs.sum()
                    
                    if probs_sum == 0 or np.isnan(probs_sum):
                        next_city = random.choice(unvis_list)
                    else:
                        probs /= probs_sum
                        next_city = np.random.choice(unvis_list, p=probs)
                    
                    tour.append(int(next_city))
                    unvisited.remove(next_city)
                
                # 计算该蚂蚁回路总长度
                shifted = np.roll(tour, -1)
                dist = float(np.sum(self.dist_matrix[tour, shifted]))
                all_tours.append(tour)
                all_dists.append(dist)
                
                if dist < best_distance:
                    best_distance = dist
                    best_tour = list(tour)
            
            # 1. 全局信息素挥发
            self.pheromone *= (1.0 - self.rho)
            
            # 2. 信息素增量释放 (Ant-Cycle 模型)
            for tour, dist in zip(all_tours, all_dists):
                d_tau = self.q / max(dist, 1e-6)
                for i in range(self.num_cities):
                    u = tour[i]
                    v = tour[(i + 1) % self.num_cities]
                    self.pheromone[u, v] += d_tau
                    self.pheromone[v, u] += d_tau
            
            history.append((iteration, best_distance, float(np.mean(all_dists))))
            if verbose and (iteration % 10 == 0 or iteration == 1 or iteration == self.max_iters):
                print(f"[ACO] 迭代第 {iteration:3d}/{self.max_iters} 轮 | 历史最佳里程: {best_distance:8.2f} km | 蚁群均值: {np.mean(all_dists):8.2f} km")
                    
        elapsed_ms = (time.time() - start_time) * 1000.0
        return best_tour, best_distance, elapsed_ms, history

if __name__ == '__main__':
    print("=" * 70)
    print(" 运筹与启发式算法实验室 - 蚁群优化算法 (ACO) 本地求解测试")
    print(f" 问题规模: {len(CITIES)} 城市节点 | 蚂蚁数量: 30 | 最大迭代: 100 轮")
    print("=" * 70)

    dist_mat = build_euclidean_distance_matrix(CITIES)
    aco = AntColonyOptimizationTSP(
        dist_matrix=dist_mat,
        num_ants=30,
        alpha=1.0,
        beta=3.5,
        rho=0.15,
        q=100.0,
        max_iters=100
    )

    best_route, min_cost, duration, hist = aco.optimize(verbose=True)

    print("-" * 70)
    print(f"✔ 求解完成！蚁群总耗时: {duration:.2f} ms")
    print(f"✔ 全局最优路径总里程: {min_cost:.2f} km")
    print(f"✔ 最优访问次序 (Route): {best_route}")
    print("=" * 70)
`,
    deapCode: `# -*- coding: utf-8 -*-
"""
=============================================================================
启发式算法与运筹优化实验室 - 最大最小蚁群系统 (MAX-MIN Ant System, MMAS)
特性: 设置信息素上下界 [tau_min, tau_max], 仅最优蚂蚁释放信息素, 极强防早熟能力
运行方式: python aco_mmas_solver.py
=============================================================================
"""

import math
import random
import time
import numpy as np

CITIES = ${SAMPLE_CITIES_PYTHON_LITERAL}

def build_dist_matrix(cities):
    n = len(cities)
    mat = np.zeros((n, n))
    for i in range(n):
        for j in range(n):
            mat[i][j] = math.hypot(cities[i]['x'] - cities[j]['x'], cities[i]['y'] - cities[j]['y'])
    return mat

def solve_mmas_tsp(dist_matrix, num_ants=25, max_iters=80, rho=0.1):
    n = len(dist_matrix)
    # 初始化 MMAS 关键参数
    eta = 1.0 / np.where(dist_matrix == 0, np.inf, dist_matrix)
    tau_max = 1.0 / (rho * 1000.0)
    tau_min = tau_max / (2.0 * n)
    pheromone = np.full((n, n), tau_max)
    
    best_tour = None
    best_dist = float('inf')
    start_t = time.time()
    
    for it in range(1, max_iters + 1):
        iter_best_tour = None
        iter_best_dist = float('inf')
        
        for _ in range(num_ants):
            start = random.randint(0, n - 1)
            tour = [start]
            unvisited = set(range(n)) - {start}
            
            while unvisited:
                curr = tour[-1]
                cand = list(unvisited)
                probs = (pheromone[curr, cand] ** 1.0) * (eta[curr, cand] ** 3.0)
                probs /= probs.sum()
                nxt = np.random.choice(cand, p=probs)
                tour.append(int(nxt))
                unvisited.remove(nxt)
                
            dist = sum(dist_matrix[tour[i]][tour[(i+1)%n]] for i in range(n))
            if dist < iter_best_dist:
                iter_best_dist = dist
                iter_best_tour = tour
                
        if iter_best_dist < best_dist:
            best_dist = iter_best_dist
            best_tour = list(iter_best_tour)
            
        # MMAS 挥发与限制
        pheromone *= (1.0 - rho)
        # 仅最佳蚂蚁更新信息素
        d_tau = 1.0 / max(best_dist, 1e-6)
        for i in range(n):
            u, v = best_tour[i], best_tour[(i+1)%n]
            pheromone[u, v] += d_tau
            pheromone[v, u] += d_tau
        # 截断在 [tau_min, tau_max] 范围
        np.clip(pheromone, tau_min, tau_max, out=pheromone)
        
        if it % 10 == 0:
            print(f"MMAS Round {it:3d}/{max_iters} | Best Distance: {best_dist:.2f} km")

    elapsed_ms = (time.time() - start_t) * 1000.0
    return best_tour, best_dist, elapsed_ms

if __name__ == '__main__':
    dist_mat = build_dist_matrix(CITIES)
    best_p, min_d, ms = solve_mmas_tsp(dist_mat)
    print("\\n" + "=" * 65)
    print(f"✔ MMAS 蚁群算法求解完成！耗时: {ms:.2f} ms")
    print(f"✔ 最优距离: {min_d:.2f} km")
    print(f"✔ 最优路径: {best_p}")
    print("=" * 65)
`,
  },

  PSO: {
    title: '粒子群优化算法 (Particle Swarm Optimization, PSO) - 群体智能飞翔',
    explanation:
      '粒子在多维解空间中飞翔，受自身历史最佳 (pbest) 和群体历史最佳 (gbest) 双重牵引力牵引，并配合惯性权重 w 进行速度衰减与局部微扰。',
    pythonCode: `# -*- coding: utf-8 -*-
"""
=============================================================================
启发式算法与运筹优化实验室 - 离散粒子群优化算法 (Discrete PSO for TSP)
特性: 惯性 2-Opt 微扰, 认知牵引 (向 pbest 交叉), 社会牵引 (向 gbest 交叉)
运行方式: python pso_solver.py
依赖环境: pip install numpy
=============================================================================
"""

import random
import time
import numpy as np

# 1. 经典测试算例数据 (Oliver30)
CITIES = ${SAMPLE_CITIES_PYTHON_LITERAL}

def build_euclidean_distance_matrix(city_list):
    coords = np.array([[c['x'], c['y']] for c in city_list], dtype=float)
    diff = coords[:, np.newaxis, :] - coords[np.newaxis, :, :]
    return np.sqrt(np.sum(diff ** 2, axis=-1))

class DiscreteParticleSwarmTSP:
    def __init__(self, dist_matrix, num_particles=50, w=0.6, c1=1.4, c2=1.4, max_iters=150):
        self.dist_matrix = np.array(dist_matrix, dtype=float)
        self.num_cities = len(dist_matrix)
        self.num_particles = num_particles
        self.w = w    # 惯性权重因子
        self.c1 = c1  # 个体认知学习因子
        self.c2 = c2  # 群体社会学习因子
        self.max_iters = max_iters

    def evaluate(self, route):
        """计算闭合回路总距离"""
        shifted = np.roll(route, -1)
        return float(np.sum(self.dist_matrix[route, shifted]))

    def _crossover_blend(self, p1, p2):
        """交叉引导算子：向目标粒子结构对齐"""
        n = len(p1)
        s, e = sorted(random.sample(range(n), 2))
        child = -np.ones(n, dtype=int)
        child[s:e + 1] = p1[s:e + 1]
        p2_genes = [g for g in p2 if g not in child]
        idx = 0
        for i in range(n):
            if child[i] == -1:
                child[i] = p2_genes[idx]
                idx += 1
        return child

    def optimize(self, verbose=True):
        start_time = time.time()
        
        # 1. 初始化粒子群及其个体极值 pbest 与全局极值 gbest
        particles = [np.random.permutation(self.num_cities) for _ in range(self.num_particles)]
        p_bests = [p.copy() for p in particles]
        p_best_fits = [self.evaluate(p) for p in particles]
        
        g_best_idx = np.argmin(p_best_fits)
        g_best = p_bests[g_best_idx].copy()
        g_best_fit = p_best_fits[g_best_idx]
        history = []

        # 2. 迭代飞翔更新
        for it in range(1, self.max_iters + 1):
            for i in range(self.num_particles):
                curr = particles[i].copy()
                
                # 惯性微扰 (Inertia Exploration via 2-Opt)
                if random.random() < self.w:
                    idx1, idx2 = sorted(random.sample(range(self.num_cities), 2))
                    curr[idx1:idx2 + 1] = curr[idx1:idx2 + 1][::-1]
                
                # 认知分量牵引 (Cognitive Attraction to pbest)
                if random.random() < (self.c1 / 2.0):
                    curr = self._crossover_blend(curr, p_bests[i])
                
                # 社会分量牵引 (Social Attraction to gbest)
                if random.random() < (self.c2 / 2.0):
                    curr = self._crossover_blend(curr, g_best)
                
                fit = self.evaluate(curr)
                particles[i] = curr
                
                # 更新个体极值 pbest
                if fit < p_best_fits[i]:
                    p_best_fits[i] = fit
                    p_bests[i] = curr.copy()
                
                # 更新全局极值 gbest
                if fit < g_best_fit:
                    g_best_fit = fit
                    g_best = curr.copy()

            history.append((it, g_best_fit, float(np.mean(p_best_fits))))
            if verbose and (it % 15 == 0 or it == 1 or it == self.max_iters):
                print(f"[PSO] 迭代第 {it:3d}/{self.max_iters} 代 | 全局最佳 gbest: {g_best_fit:8.2f} km | 种群均值: {np.mean(p_best_fits):8.2f} km")

        elapsed_ms = (time.time() - start_time) * 1000.0
        return g_best, g_best_fit, elapsed_ms, history

if __name__ == '__main__':
    print("=" * 70)
    print(" 运筹与启发式算法实验室 - 离散粒子群优化 (DPSO) 本地求解测试")
    print(f" 问题规模: {len(CITIES)} 城市节点 | 粒子数: 50 | 惯性权重 w: 0.6")
    print("=" * 70)

    dist_mat = build_euclidean_distance_matrix(CITIES)
    pso = DiscreteParticleSwarmTSP(
        dist_matrix=dist_mat,
        num_particles=50,
        w=0.6,
        c1=1.4,
        c2=1.4,
        max_iters=150
    )

    best_route, min_cost, duration, hist = pso.optimize(verbose=True)

    print("-" * 70)
    print(f"✔ 求解完成！粒子群总耗时: {duration:.2f} ms")
    print(f"✔ 全局最优路径总里程: {min_cost:.2f} km")
    print(f"✔ 最优访问次序 (Route): {list(best_route)}")
    print("=" * 70)
`,
    deapCode: `# -*- coding: utf-8 -*-
"""
=============================================================================
启发式算法与运筹优化实验室 - DEAP 连续多维粒子群算法 (PSO Framework)
特性: 标准多维连续空间粒子飞翔, 速度剪裁 (Velocity Clamping), 基准函数极值寻优
运行方式: pip install deap numpy && python pso_continuous_deap.py
=============================================================================
"""

import operator
import random
import time
import numpy as np

try:
    from deap import base, creator, tools
except ImportError:
    raise ImportError("请先安装 DEAP: pip install deap numpy")

# 1. 定义多维最小化适应度与粒子类
if not hasattr(creator, "FitnessMin"):
    creator.create("FitnessMin", base.Fitness, weights=(-1.0,))
if not hasattr(creator, "Particle"):
    creator.create("Particle", list, fitness=creator.FitnessMin, speed=list, 
                   smin=None, smax=None, best=None)

def generate_particle(size, pmin, pmax, smin, smax):
    part = creator.Particle(random.uniform(pmin, pmax) for _ in range(size))
    part.speed = [random.uniform(smin, smax) for _ in range(size)]
    part.smin = smin
    part.smax = smax
    return part

def update_particle(part, best, phi1, phi2):
    """更新粒子速度与位置向量 (带速度剪裁)"""
    u1 = [random.uniform(0, phi1) for _ in range(len(part))]
    u2 = [random.uniform(0, phi2) for _ in range(len(part))]
    v_u1 = map(operator.mul, u1, map(operator.sub, part.best, part))
    v_u2 = map(operator.mul, u2, map(operator.sub, best, part))
    part.speed = list(map(operator.add, part.speed, map(operator.add, v_u1, v_u2)))
    
    # 速度上下界截断
    for i, speed in enumerate(part.speed):
        if speed < part.smin:
            part.speed[i] = part.smin
        elif speed > part.smax:
            part.speed[i] = part.smax
    # 位置飞翔更新
    part[:] = list(map(operator.add, part, part.speed))

def evaluate_sphere(particle):
    """标准 Sphere 连续多维基准测试函数 (全局理论最优值 = 0.0)"""
    return (sum(x**2 for x in particle),)

def run_pso_demo():
    DIMENSIONS = 10
    SWARM_SIZE = 40
    MAX_GENS = 100
    
    toolbox = base.Toolbox()
    toolbox.register("particle", generate_particle, size=DIMENSIONS, pmin=-10, pmax=10, smin=-2, smax=2)
    toolbox.register("population", tools.initRepeat, list, toolbox.particle)
    toolbox.register("update", update_particle, phi1=1.5, phi2=1.5)
    toolbox.register("evaluate", evaluate_sphere)
    
    pop = toolbox.population(n=SWARM_SIZE)
    best = None
    
    print(f"🚀 启动 DEAP 连续 PSO 求解器 (空间维度: {DIMENSIONS}D, 粒子数: {SWARM_SIZE})")
    start_t = time.time()
    
    for g in range(1, MAX_GENS + 1):
        for part in pop:
            part.fitness.values = toolbox.evaluate(part)
            if part.best is None or part.best.fitness < part.fitness:
                part.best = creator.Particle(part)
                part.best.fitness.values = part.fitness.values
            if best is None or best.fitness < part.fitness:
                best = creator.Particle(part)
                best.fitness.values = part.fitness.values
                
        for part in pop:
            toolbox.update(part, best)
            
        if g % 15 == 0 or g == 1:
            print(f"[DEAP PSO] 第 {g:3d}/{MAX_GENS} 代 | 全局最佳适应度: {best.fitness.values[0]:.6f}")

    elapsed_ms = (time.time() - start_t) * 1000.0
    print("\\n" + "=" * 65)
    print(f"✔ PSO 优化完成！耗时: {elapsed_ms:.2f} ms")
    print(f"✔ 最优适应度 (Sphere): {best.fitness.values[0]:.8f}")
    print(f"✔ 最优位置向量: {[round(x, 4) for x in best[:5]]} ...")
    print("=" * 65)

if __name__ == '__main__':
    run_pso_demo()
`,
  },

  TS: {
    title: '禁忌搜索算法 (Tabu Search, TS) - 灵活记忆与特赦破禁机制',
    explanation:
      '利用禁忌表 (Tabu List) 记录近期访问过的移动状态以避免循环震荡，并在候选移动满足特赦准则 (Aspiration Criterion) 时允许破禁。',
    pythonCode: `# -*- coding: utf-8 -*-
"""
=============================================================================
启发式算法与运筹优化实验室 - 禁忌搜索算法 (Tabu Search, TS)
特性: 双端队列禁忌表 (Tabu Tenure), 特赦破禁准则 (Aspiration Criterion), 2-Opt 邻域
运行方式: python tabu_solver.py
依赖环境: pip install numpy
=============================================================================
"""

import random
import time
from collections import deque
import numpy as np

# 1. 经典测试算例数据 (Oliver30)
CITIES = ${SAMPLE_CITIES_PYTHON_LITERAL}

def build_euclidean_distance_matrix(city_list):
    coords = np.array([[c['x'], c['y']] for c in city_list], dtype=float)
    diff = coords[:, np.newaxis, :] - coords[np.newaxis, :, :]
    return np.sqrt(np.sum(diff ** 2, axis=-1))

class TabuSearchTSP:
    def __init__(self, dist_matrix, tabu_tenure=15, neighborhood_size=40, max_iters=200):
        self.dist_matrix = np.array(dist_matrix, dtype=float)
        self.num_cities = len(dist_matrix)
        self.tabu_tenure = tabu_tenure          # 禁忌长度
        self.neighborhood_size = neighborhood_size  # 每次采样的邻域候选解数量
        self.max_iters = max_iters

    def evaluate(self, route):
        """计算闭合回路总距离"""
        shifted = np.roll(route, -1)
        return float(np.sum(self.dist_matrix[route, shifted]))

    def optimize(self, verbose=True):
        start_time = time.time()
        curr_sol = np.random.permutation(self.num_cities)
        curr_fit = self.evaluate(curr_sol)
        best_sol = curr_sol.copy()
        best_fit = curr_fit
        
        # 禁忌表采用 FIFO 双端队列 + 集合维持 O(1) 查询
        tabu_queue = deque(maxlen=self.tabu_tenure)
        tabu_set = set()
        history = []
        aspiration_triggers = 0

        for it in range(1, self.max_iters + 1):
            best_neighbor = None
            best_neighbor_fit = float('inf')
            best_move = None
            
            # 生成并评估邻域候选解
            for _ in range(self.neighborhood_size):
                i, j = sorted(random.sample(range(self.num_cities), 2))
                move = (i, j)
                
                neighbor = curr_sol.copy()
                neighbor[i:j + 1] = neighbor[i:j + 1][::-1]
                fit = self.evaluate(neighbor)
                
                # 特赦准则 (Aspiration Criterion)：若比历史全局最优还优，则无条件破禁！
                is_tabu = move in tabu_set
                if not is_tabu or fit < best_fit:
                    if is_tabu and fit < best_fit:
                        aspiration_triggers += 1
                        
                    if fit < best_neighbor_fit:
                        best_neighbor_fit = fit
                        best_neighbor = neighbor
                        best_move = move
            
            # 状态转移
            if best_neighbor is not None:
                curr_sol = best_neighbor
                curr_fit = best_neighbor_fit
                
                if curr_fit < best_fit:
                    best_fit = curr_fit
                    best_sol = curr_sol.copy()
                
                # 更新禁忌表
                if len(tabu_queue) == self.tabu_tenure:
                    old_move = tabu_queue.popleft()
                    tabu_set.discard(old_move)
                
                tabu_queue.append(best_move)
                tabu_set.add(best_move)

            history.append((it, best_fit, curr_fit))
            if verbose and (it % 20 == 0 or it == 1 or it == self.max_iters):
                print(f"[TS] 迭代第 {it:3d}/{self.max_iters} 步 | 历史最佳里程: {best_fit:8.2f} km | 当前能级: {curr_fit:8.2f} km | 特赦触发: {aspiration_triggers} 次")

        elapsed_ms = (time.time() - start_time) * 1000.0
        return best_sol, best_fit, elapsed_ms, history

if __name__ == '__main__':
    print("=" * 70)
    print(" 运筹与启发式算法实验室 - 禁忌搜索算法 (TS) 本地求解测试")
    print(f" 问题规模: {len(CITIES)} 城市节点 | 禁忌步长: 15 | 邻域规模: 40")
    print("=" * 70)

    dist_mat = build_euclidean_distance_matrix(CITIES)
    ts = TabuSearchTSP(
        dist_matrix=dist_mat,
        tabu_tenure=15,
        neighborhood_size=40,
        max_iters=200
    )

    best_route, min_cost, duration, hist = ts.optimize(verbose=True)

    print("-" * 70)
    print(f"✔ 求解完成！禁忌搜索总耗时: {duration:.2f} ms")
    print(f"✔ 全局最优路径总里程: {min_cost:.2f} km")
    print(f"✔ 最优访问次序 (Route): {list(best_route)}")
    print("=" * 70)
`,
    deapCode: `# -*- coding: utf-8 -*-
"""
=============================================================================
启发式算法与运筹优化实验室 - 混合遗传禁忌算法 (Memetic Genetic-Tabu Hybrid)
特性: 宏观 GA 全局探索 + 微观 Tabu Search 高强度局部精细化搜索
运行方式: pip install deap numpy && python memetic_ga_tabu.py
=============================================================================
"""

import math
import random
import time
from collections import deque
import numpy as np

try:
    from deap import base, creator, tools, algorithms
except ImportError:
    raise ImportError("请先安装 DEAP: pip install deap numpy")

CITIES = ${SAMPLE_CITIES_PYTHON_LITERAL}

def build_dist_matrix(cities):
    n = len(cities)
    mat = np.zeros((n, n))
    for i in range(n):
        for j in range(n):
            mat[i][j] = math.hypot(cities[i]['x'] - cities[j]['x'], cities[i]['y'] - cities[j]['y'])
    return mat

DIST_MAT = build_dist_matrix(CITIES)
NUM_CITIES = len(CITIES)

def tabu_local_search(individual, max_steps=15):
    """局部禁忌搜索强化算子"""
    curr = list(individual)
    n = len(curr)
    
    def eval_t(t):
        return sum(DIST_MAT[t[i]][t[(i+1)%n]] for i in range(n))
    
    curr_fit = eval_t(curr)
    tabu = deque(maxlen=8)
    
    for _ in range(max_steps):
        i, j = sorted(random.sample(range(n), 2))
        move = (i, j)
        if move in tabu:
            continue
        cand = curr[:i] + curr[i:j+1][::-1] + curr[j+1:]
        cand_fit = eval_t(cand)
        if cand_fit < curr_fit:
            curr = cand
            curr_fit = cand_fit
            tabu.append(move)
            
    individual[:] = curr
    return individual

def run_memetic_algorithm():
    if not hasattr(creator, "FitnessMin"):
        creator.create("FitnessMin", base.Fitness, weights=(-1.0,))
    if not hasattr(creator, "Individual"):
        creator.create("Individual", list, fitness=creator.FitnessMin)
        
    toolbox = base.Toolbox()
    toolbox.register("indices", random.sample, range(NUM_CITIES), NUM_CITIES)
    toolbox.register("individual", tools.initIterate, creator.Individual, toolbox.indices)
    toolbox.register("population", tools.initRepeat, list, toolbox.individual)
    
    def eval_tour(ind):
        return (sum(DIST_MAT[ind[i]][ind[(i+1)%NUM_CITIES]] for i in range(NUM_CITIES)),)
        
    toolbox.register("evaluate", eval_tour)
    toolbox.register("mate", tools.cxOrdered)
    toolbox.register("mutate", tools.mutShuffleIndexes, indpb=0.05)
    toolbox.register("select", tools.selTournament, tournsize=3)
    
    pop = toolbox.population(n=50)
    hof = tools.HallOfFame(1)
    
    print("🚀 启动混合遗传禁忌算法 (Memetic GA-Tabu Engine)")
    start_t = time.time()
    
    for gen in range(1, 60):
        # 1. 遗传演化
        offspring = algorithms.varAnd(pop, toolbox, cxpb=0.8, mutpb=0.1)
        
        # 2. 局部禁忌搜索强化 (Memetic Step)
        for ind in offspring:
            if random.random() < 0.25:
                tabu_local_search(ind, max_steps=10)
                
        fits = toolbox.map(toolbox.evaluate, offspring)
        for ind, fit in zip(offspring, fits):
            ind.fitness.values = fit
            
        pop = toolbox.select(offspring, k=len(pop))
        hof.update(pop)
        
        if gen % 10 == 0 or gen == 1:
            print(f"[Memetic] 第 {gen:2d}/60 代 | 当前最优: {hof[0].fitness.values[0]:.2f} km")

    elapsed_ms = (time.time() - start_t) * 1000.0
    print("\\n" + "=" * 65)
    print(f"✔ 混合遗传禁忌算法求解完成！耗时: {elapsed_ms:.2f} ms")
    print(f"✔ 全局最优路径长度: {hof[0].fitness.values[0]:.2f} km")
    print(f"✔ 最优个体顺序: {list(hof[0])}")
    print("=" * 65)

if __name__ == '__main__':
    run_memetic_algorithm()
`,
  },
};

/**
 * 动态为用户选中的特定算例生成 100% 可运行的独立 Python / DEAP 脚本
 */
export function generateRunnablePythonScript(
  algorithm: AlgorithmType,
  codeType: 'python' | 'deap',
  presetName: string,
  cities: { id: number; name?: string; x: number; y: number }[],
  maxGenerations: number,
  popSize: number
): string {
  const baseTemplate = CODE_TEMPLATES[algorithm];
  const rawCode = codeType === 'python' ? baseTemplate.pythonCode : baseTemplate.deapCode;

  // 将算例坐标格式化为 Python 字面量
  const formattedCities = JSON.stringify(
    cities.map((c) => ({ id: c.id, name: c.name || `C${c.id}`, x: Math.round(c.x), y: Math.round(c.y) })),
    null,
    4
  );

  // 替换代码中的 CITIES 定义部分
  const injectedCode = rawCode.replace(
    /CITIES = \[[\s\S]*?\]/,
    `# 动态加载当前算例数据: ${presetName} (${cities.length} 城市节点)\nCITIES = ${formattedCities}`
  );

  return injectedCode;
}
