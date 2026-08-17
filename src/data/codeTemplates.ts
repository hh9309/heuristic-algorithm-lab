import { AlgorithmType, ProblemType } from '../types';

export const CODE_TEMPLATES: Record<AlgorithmType, { title: string; pythonCode: string; deapCode: string; explanation: string }> = {
  GA: {
    title: '遗传算法 (Genetic Algorithm) - NumPy向量化 & DEAP框架',
    explanation: '采用实数/置换编码，基于锦标赛选择 (Tournament Selection)、顺序交叉 (OX Crossover)、2-opt 变异和精英保留策略 (Elitism)。',
    pythonCode: `import numpy as np
import random
import time

class GeneticAlgorithmTSP:
    """
    NumPy 向量化加速遗传算法求解 TSP / 组合优化
    """
    def __init__(self, dist_matrix, pop_size=100, crossover_rate=0.85, 
                 mutation_rate=0.05, elitism_count=2, tournament_size=3):
        self.dist_matrix = np.array(dist_matrix)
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
        # 初始化随机全排列种群
        return [np.random.permutation(self.num_cities) for _ in range(self.pop_size)]

    def evaluate(self, route):
        # 向量化计算巡回路径总欧氏距离
        shifted = np.roll(route, -1)
        return float(np.sum(self.dist_matrix[route, shifted]))

    def order_crossover(self, parent1, parent2):
        # OX 顺序交叉算子
        n = len(parent1)
        start, end = sorted(random.sample(range(n), 2))
        child = -np.ones(n, dtype=int)
        child[start:end+1] = parent1[start:end+1]
        
        # 填充 parent2 中未出现的基因
        p2_genes = [g for g in parent2 if g not in child]
        p2_idx = 0
        for i in range(n):
            if child[i] == -1:
                child[i] = p2_genes[p2_idx]
                p2_idx += 1
        return child

    def mutate_2opt(self, route):
        # 2-opt 局部反转变异算子
        n = len(route)
        i, j = sorted(random.sample(range(n), 2))
        mutated = route.copy()
        mutated[i:j+1] = mutated[i:j+1][::-1]
        return mutated

    def tournament_selection(self, fitnesses):
        candidates = random.sample(range(self.pop_size), self.tournament_size)
        best_idx = min(candidates, key=lambda idx: fitnesses[idx])
        return self.population[best_idx]

    def evolve(self, generations=200):
        start_time = time.time()
        for gen in range(generations):
            fitnesses = [self.evaluate(ind) for ind in self.population]
            
            # 更新全局历史最优
            gen_best_idx = np.argmin(fitnesses)
            if fitnesses[gen_best_idx] < self.best_fitness:
                self.best_fitness = fitnesses[gen_best_idx]
                self.best_solution = self.population[gen_best_idx].copy()
            
            self.history.append((gen, self.best_fitness, np.mean(fitnesses)))
            
            # 1. 精英保留 (Elitism)
            sorted_indices = np.argsort(fitnesses)
            new_population = [self.population[idx].copy() for idx in sorted_indices[:self.elitism_count]]
            
            # 2. 交叉与变异繁殖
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
            
        elapsed = time.time() - start_time
        return self.best_solution, self.best_fitness, elapsed
`,
    deapCode: `import random
import numpy as np
from deap import base, creator, tools, algorithms

def solve_tsp_with_deap(dist_matrix, pop_size=100, ngen=200, cxpb=0.85, mutpb=0.1):
    num_cities = len(dist_matrix)
    
    # 1. 定义最小化单目标适应度与个体类型
    creator.create("FitnessMin", base.Fitness, weights=(-1.0,))
    creator.create("Individual", list, fitness=creator.FitnessMin)
    
    toolbox = base.Toolbox()
    # 2. 注册基因编码：0 到 n-1 的不重复整数排列
    toolbox.register("indices", random.sample, range(num_cities), num_cities)
    toolbox.register("individual", tools.initIterate, creator.Individual, toolbox.indices)
    toolbox.register("population", tools.initRepeat, list, toolbox.individual)
    
    # 3. 定义适应度评估函数
    def evalTSP(individual):
        dist = 0
        for i in range(num_cities):
            dist += dist_matrix[individual[i]][individual[(i + 1) % num_cities]]
        return (dist,)
    
    toolbox.register("evaluate", evalTSP)
    # 4. 注册遗传算子：OX 顺序交叉, 2-opt/反转变换, 锦标赛选择
    toolbox.register("mate", tools.cxOrdered)
    toolbox.register("mutate", tools.mutShuffleIndexes, indpb=0.05)
    toolbox.register("select", tools.selTournament, tournsize=3)
    
    # 5. 运行 DEAP 进化算法引擎
    pop = toolbox.population(n=pop_size)
    hof = tools.HallOfFame(1)
    stats = tools.Statistics(lambda ind: ind.fitness.values[0])
    stats.register("min", np.min)
    stats.register("avg", np.mean)
    
    pop, logbook = algorithms.eaSimple(pop, toolbox, cxpb=cxpb, mutpb=mutpb, 
                                       ngen=ngen, stats=stats, halloffame=hof, verbose=False)
    
    return hof[0], hof[0].fitness.values[0], logbook
`,
  },

  SA: {
    title: '模拟退火算法 (Simulated Annealing) - Metropolis准则与降温调度',
    explanation: '受固体物理退火启发，高温阶段以概率 exp(-ΔE/T) 接受恶化解以跳脱局部最优陷阱，随着温度衰减平稳收敛到基态。',
    pythonCode: `import math
import random
import numpy as np

class SimulatedAnnealingTSP:
    def __init__(self, dist_matrix, t_initial=1000.0, cooling_rate=0.985, 
                 t_min=0.01, iters_per_temp=50):
        self.dist_matrix = np.array(dist_matrix)
        self.num_cities = len(dist_matrix)
        self.t_initial = t_initial
        self.cooling_rate = cooling_rate
        self.t_min = t_min
        self.iters_per_temp = iters_per_temp

    def evaluate(self, route):
        shifted = np.roll(route, -1)
        return float(np.sum(self.dist_matrix[route, shifted]))

    def get_neighbor_2opt(self, route):
        # 2-opt 反转邻域生成
        i, j = sorted(random.sample(range(self.num_cities), 2))
        neighbor = route.copy()
        neighbor[i:j+1] = neighbor[i:j+1][::-1]
        return neighbor

    def optimize(self):
        curr_sol = np.random.permutation(self.num_cities)
        curr_fit = self.evaluate(curr_sol)
        best_sol = curr_sol.copy()
        best_fit = curr_fit
        
        temperature = self.t_initial
        history = []

        while temperature > self.t_min:
            for _ in range(self.iters_per_temp):
                neighbor = self.get_neighbor_2opt(curr_sol)
                neighbor_fit = self.evaluate(neighbor)
                delta_e = neighbor_fit - curr_fit

                # Metropolis 接受准则
                if delta_e < 0 or random.random() < math.exp(-delta_e / temperature):
                    curr_sol = neighbor
                    curr_fit = neighbor_fit
                    if curr_fit < best_fit:
                        best_fit = curr_fit
                        best_sol = curr_sol.copy()

            history.append((temperature, best_fit, curr_fit))
            # 几何降温调度 (Geometric Cooling)
            temperature *= self.cooling_rate

        return best_sol, best_fit, history
`,
    deapCode: `# DEAP 原生侧重演化计算，可通过自定义退火选择算子或 SciPy optimize 封装
from scipy.optimize import dual_annealing

def run_scipy_dual_annealing(objective_func, bounds):
    # 针对连续空间或罚函数投影组合优化问题
    res = dual_annealing(objective_func, bounds=bounds, maxiter=1000)
    return res.x, res.fun
`,
  },

  ACO: {
    title: '蚁群优化算法 (Ant Colony Optimization, ACO) - 仿生正反馈信息素',
    explanation: '蚂蚁根据路径信息素浓度 tau 与距离倒数启发式 eta 协同决策，并在高质量路径上释放信息素正反馈增强，配合蒸发系数 rho 防止早熟。',
    pythonCode: `import numpy as np
import random

class AntColonyOptimizationTSP:
    def __init__(self, dist_matrix, num_ants=25, alpha=1.0, beta=3.5, 
                 rho=0.15, q=100.0, max_iters=150):
        self.dist_matrix = np.array(dist_matrix)
        self.num_cities = len(dist_matrix)
        self.num_ants = num_ants
        self.alpha = alpha  # 信息素重要性
        self.beta = beta    # 启发因子重要性
        self.rho = rho      # 挥发系数
        self.q = q          # 信息素常数
        self.max_iters = max_iters
        
        # 启发式能见度矩阵 (eta = 1 / d)
        with np.errstate(divide='ignore'):
            self.eta = 1.0 / np.where(self.dist_matrix == 0, np.inf, self.dist_matrix)
        
        # 初始信息素浓度 tau_0
        initial_tau = 1.0 / (self.num_cities * np.mean(self.dist_matrix))
        self.pheromone = np.full((self.num_cities, self.num_cities), initial_tau)

    def optimize(self):
        best_tour = None
        best_distance = float('inf')
        
        for iteration in range(self.max_iters):
            all_tours = []
            all_dists = []
            
            for ant in range(self.num_ants):
                tour = [random.randint(0, self.num_cities - 1)]
                unvisited = set(range(self.num_cities)) - {tour[0]}
                
                while unvisited:
                    curr = tour[-1]
                    unvis_list = list(unvisited)
                    
                    tau_vec = self.pheromone[curr, unvis_list] ** self.alpha
                    eta_vec = self.eta[curr, unvis_list] ** self.beta
                    probs = tau_vec * eta_vec
                    probs_sum = probs.sum()
                    
                    if probs_sum == 0:
                        next_city = random.choice(unvis_list)
                    else:
                        probs /= probs_sum
                        next_city = np.random.choice(unvis_list, p=probs)
                    
                    tour.append(next_city)
                    unvisited.remove(next_city)
                
                # 计算回路总距离
                shifted = np.roll(tour, -1)
                dist = np.sum(self.dist_matrix[tour, shifted])
                all_tours.append(tour)
                all_dists.append(dist)
                
                if dist < best_distance:
                    best_distance = dist
                    best_tour = tour.copy()
            
            # 信息素挥发
            self.pheromone *= (1.0 - self.rho)
            
            # 信息素增量更新 (Ant-Cycle 模型)
            for tour, dist in zip(all_tours, all_dists):
                d_tau = self.q / dist
                for i in range(self.num_cities):
                    u, v = tour[i], tour[(i+1)%self.num_cities]
                    self.pheromone[u, v] += d_tau
                    self.pheromone[v, u] += d_tau
                    
        return best_tour, best_distance
`,
    deapCode: `# ACO 亦可通过自定义 DEAP Population 矩阵算子实现
# 工业界常使用 ACO-TSP (MAX-MIN Ant System, MMAS) 增加信息素上下限 [tau_min, tau_max]
`,
  },

  PSO: {
    title: '粒子群优化算法 (Particle Swarm Optimization, PSO) - 群体智能飞翔',
    explanation: '个体粒子在多维解空间中飞翔，受自身历史最佳 (pbest) 和群体历史最佳 (gbest) 双重吸引力牵引，并配合惯性权重 w 进行速度衰减。',
    pythonCode: `import numpy as np
import random

class DiscreteParticleSwarmTSP:
    def __init__(self, dist_matrix, num_particles=40, w=0.7, c1=1.5, c2=1.5, max_iters=150):
        self.dist_matrix = np.array(dist_matrix)
        self.num_cities = len(dist_matrix)
        self.num_particles = num_particles
        self.w = w
        self.c1 = c1
        self.c2 = c2
        self.max_iters = max_iters

    def evaluate(self, route):
        shifted = np.roll(route, -1)
        return float(np.sum(self.dist_matrix[route, shifted]))

    def optimize(self):
        particles = [np.random.permutation(self.num_cities) for _ in range(self.num_particles)]
        p_bests = [p.copy() for p in particles]
        p_best_fits = [self.evaluate(p) for p in particles]
        
        g_best_idx = np.argmin(p_best_fits)
        g_best = p_bests[g_best_idx].copy()
        g_best_fit = p_best_fits[g_best_idx]

        for it in range(self.max_iters):
            for i in range(self.num_particles):
                curr = particles[i].copy()
                
                # 1. 惯性微扰 (2-opt)
                if random.random() < self.w:
                    idx1, idx2 = sorted(random.sample(range(self.num_cities), 2))
                    curr[idx1:idx2+1] = curr[idx1:idx2+1][::-1]
                
                # 2. 认知牵引 (向 pbest 交叉)
                if random.random() < (self.c1 / 2.0):
                    curr = self._crossover_blend(curr, p_bests[i])
                
                # 3. 社会牵引 (向 gbest 交叉)
                if random.random() < (self.c2 / 2.0):
                    curr = self._crossover_blend(curr, g_best)
                
                fit = self.evaluate(curr)
                particles[i] = curr
                
                if fit < p_best_fits[i]:
                    p_best_fits[i] = fit
                    p_bests[i] = curr.copy()
                
                if fit < g_best_fit:
                    g_best_fit = fit
                    g_best = curr.copy()

        return g_best, g_best_fit

    def _crossover_blend(self, p1, p2):
        n = len(p1)
        s, e = sorted(random.sample(range(n), 2))
        child = -np.ones(n, dtype=int)
        child[s:e+1] = p1[s:e+1]
        p2_genes = [g for g in p2 if g not in child]
        idx = 0
        for i in range(n):
            if child[i] == -1:
                child[i] = p2_genes[idx]
                idx += 1
        return child
`,
    deapCode: `import operator
import numpy as np
from deap import base, creator, tools

# 连续函数多维空间标准 PSO 模板 (如 Rastrigin / Sphere Benchmark)
creator.create("FitnessMin", base.Fitness, weights=(-1.0,))
creator.create("Particle", list, fitness=creator.FitnessMin, speed=list, 
               smin=None, smax=None, best=None)

def init_particle(size, pmin, pmax, smin, smax):
    part = creator.Particle(random.uniform(pmin, pmax) for _ in range(size))
    part.speed = [random.uniform(smin, smax) for _ in range(size)]
    part.smin = smin
    part.smax = smax
    return part
`,
  },

  TS: {
    title: '禁忌搜索算法 (Tabu Search, TS) - 灵活记忆与特赦破禁机制',
    explanation: '利用禁忌表 (Tabu List) 记录近期访问过的移动状态以避免循环震荡，并在候选移动满足特赦准则 (Aspiration Criterion) 时允许破禁。',
    pythonCode: `import numpy as np
import random
from collections import deque

class TabuSearchTSP:
    def __init__(self, dist_matrix, tabu_tenure=15, neighborhood_size=40, max_iters=200):
        self.dist_matrix = np.array(dist_matrix)
        self.num_cities = len(dist_matrix)
        self.tabu_tenure = tabu_tenure
        self.neighborhood_size = neighborhood_size
        self.max_iters = max_iters

    def evaluate(self, route):
        shifted = np.roll(route, -1)
        return float(np.sum(self.dist_matrix[route, shifted]))

    def optimize(self):
        curr_sol = np.random.permutation(self.num_cities)
        curr_fit = self.evaluate(curr_sol)
        best_sol = curr_sol.copy()
        best_fit = curr_fit
        
        tabu_queue = deque(maxlen=self.tabu_tenure)
        tabu_set = set()

        for it in range(self.max_iters):
            best_neighbor = None
            best_neighbor_fit = float('inf')
            best_move = None
            
            # 生成邻域候选解
            for _ in range(self.neighborhood_size):
                i, j = sorted(random.sample(range(self.num_cities), 2))
                move = (i, j)
                
                neighbor = curr_sol.copy()
                neighbor[i:j+1] = neighbor[i:j+1][::-1]
                fit = self.evaluate(neighbor)
                
                # 特赦准则：若优于全局历史最优则直接破禁
                is_tabu = move in tabu_set
                if not is_tabu or fit < best_fit:
                    if fit < best_neighbor_fit:
                        best_neighbor_fit = fit
                        best_neighbor = neighbor
                        best_move = move
            
            if best_neighbor is not None:
                curr_sol = best_neighbor
                curr_fit = best_neighbor_fit
                
                if curr_fit < best_fit:
                    best_fit = curr_fit
                    best_sol = curr_sol.copy()
                
                # 更新禁忌表
                if len(tabu_queue) == self.tabu_tenure:
                    old_move = tabu_queue.popleft()
                    tabu_set.remove(old_move)
                
                tabu_queue.append(best_move)
                tabu_set.add(best_move)

        return best_sol, best_fit
`,
    deapCode: `# 禁忌搜索常作为混合遗传算法 (Memetic Algorithm) 中的高强度局部搜索强化算子
`,
  },
};
