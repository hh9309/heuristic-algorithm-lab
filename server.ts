import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // Initialize Gemini safely
  const getGemini = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return null;
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  };

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', hasGeminiKey: !!process.env.GEMINI_API_KEY });
  });

  // AI Chat endpoint (for heuristic algorithm Q&A, math modeling, formula derivation, parameter advice)
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { messages, context } = req.body;
      const ai = getGemini();

      if (!ai) {
        // Fallback rich simulated response if key is not configured
        return res.json({
          reply: `【系统提示：未检测到 GEMINI_API_KEY，已启用离线专家知识库】\n\n针对您关于「${messages?.[messages.length - 1]?.content?.slice(0, 30) || '启发式算法'}」的问题：\n\n1. **算法机理分析**：在组合优化（如 TSP/VRP/JSP）中，NP-Hard 问题解空间呈指数级膨胀（$O(n!)$）。元启发式算法（Meta-heuristics）通过在**全局探索 (Exploration)**与**局部开发 (Exploitation)**之间构建平衡杠杆，避免遍历全部搜索空间。\n2. **参数调优法则**：\n   - **遗传算法 (GA)**：推荐交叉率 $P_c \\in [0.7, 0.9]$，变异率 $P_m \\in [0.01, 0.05]$，并搭配精英保留策略 (Elitism)。\n   - **模拟退火 (SA)**：初始温度 $T_0$ 使初始接受率约 80%，降温系数 $\\alpha \\in [0.90, 0.99]$。\n   - **蚁群算法 (ACO)**：信息素重要度 $\\alpha \\in [1, 2]$，启发式因子 $\\beta \\in [2, 5]$，挥发系数 $\\rho \\in [0.1, 0.5]$。\n   - **粒子群 (PSO)**：惯性权重 $w$ 建议从 0.9 线性递减至 0.4，$c_1=c_2=1.5\\sim 2.0$。\n3. **早熟防范**：若出现早熟收敛，可引入自适应变异（Adaptive Mutation）、岛屿模型（Island Model）或禁忌表（Tabu List）机制。`,
        });
      }

      const systemInstruction = `你是一位顶级的运筹优化与启发式算法（Heuristic & Meta-heuristic Algorithms）资深教授与算法架构师。
你精通遗传算法 (GA)、模拟退火 (SA)、蚁群算法 (ACO)、粒子群优化 (PSO)、禁忌搜索 (TS) 等元启发式算法，以及 TSP、VRP、JSP、3D装箱、电网路由、投资组合等 NP-hard 运筹数学建模（MTZ模型、DFJ模型、时空约束、Pareto前沿）。
请用专业、精确、结构清晰且具有数学美感的中文简体回答用户的问题。
适度使用 LaTeX 格式公式（如 $x_{ij} \\in \\{0, 1\\}$, $\\min \\sum c_{ij} x_{ij}$, $\\Delta E$, $\\tau_{ij}^{\\alpha} \\eta_{ij}^{\\beta}$）。
当前实验室上下文信息：${JSON.stringify(context || {})}`;

      const contents = (messages || []).map((m: { role: string; content: string }) => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }],
      }));

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      res.json({ reply: response.text || '未能生成有效回复，请重试。' });
    } catch (error: any) {
      console.error('AI Chat Error:', error);
      res.status(500).json({ error: error.message || 'AI 诊断服务异常' });
    }
  });

  // AI Diagnostic endpoint (analyzing iteration convergence, stagnation, diversity, hyperparameter advice)
  app.post('/api/ai/diagnose', async (req, res) => {
    try {
      const { problemName, algorithmName, metrics, params, historySnippet } = req.body;
      const ai = getGemini();

      if (!ai) {
        // Fallback analytical diagnostic
        const isStagnant = metrics.stagnationIters > 30;
        const diversityLow = metrics.diversity < 0.15;
        let diagnosis = `### 🔍 算法离线智能诊断报告\n\n- **当前运行算法**：${algorithmName} on ${problemName}\n- **当前最优适应度 / 目标值**：${metrics.bestFitness?.toFixed(2) || 'N/A'}\n- **代数进度**：${metrics.currentIter} / ${metrics.maxIters}\n\n`;

        if (isStagnant || diversityLow) {
          diagnosis += `⚠️ **早熟收敛与停滞警告 (Premature Convergence)**：\n- 连续 ${metrics.stagnationIters || 25} 代未产生新最优解，种群多样性下降至 ${(metrics.diversity * 100).toFixed(1)}%。\n- **调优建议**：\n  1. 提高变异率或扰动步长（如变异率提升至 0.08~0.15）；\n  2. 引入灾变重启机制（Cataclysmic Mutation）或增加邻域算子（如 2-opt, 3-opt 反转）；\n  3. 增加退火重升温（Re-annealing）或降低蚁群信息素挥发残留下界（$\\tau_{min}$）。`;
        } else {
          diagnosis += `✅ **收敛状态健康**：\n- 搜索轨迹展现出良好的“勘探-开发”平衡，当前迭代适应度平稳下降，未见异常震荡。\n- **建议**：可适度加快降温或降低惯性权重 $w$，加速向局部最优域极值逼近。`;
        }

        return res.json({ diagnosis });
      }

      const prompt = `请对以下启发式算法的实时运行状态进行专业深度诊断：
- 问题案例：${problemName}
- 执行算法：${algorithmName}
- 当前超参数：${JSON.stringify(params)}
- 运行指标：
  * 当前代数：${metrics.currentIter} / ${metrics.maxIters}
  * 最优目标值(Best Fitness)：${metrics.bestFitness}
  * 平均目标值(Avg Fitness)：${metrics.avgFitness}
  * 连续停滞代数：${metrics.stagnationIters}
  * 种群/搜索多样性度量：${metrics.diversity}
  * 收敛历史概览：${JSON.stringify(historySnippet || [])}

请输出结构化诊断：
1. **收敛态势评估**（是否早熟收敛、停滞震荡、发散或正常收敛）；
2. **瓶颈机理分析**（从探索 vs 开发、选择压强、邻域结构解析）；
3. **针对性超参数调优建议与操作方案**。`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: prompt,
        config: {
          systemInstruction: '你是一位顶级运筹学与智能优化算法调优专家，输出精炼、专业且有指导意义的Markdown诊断。',
          temperature: 0.6,
        },
      });

      res.json({ diagnosis: response.text || '诊断完成，当前状态稳定。' });
    } catch (error: any) {
      console.error('AI Diagnose Error:', error);
      res.status(500).json({ error: error.message || '诊断服务请求失败' });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`启发式算法实验室服务已就绪: http://localhost:${PORT}`);
  });
}

startServer();
