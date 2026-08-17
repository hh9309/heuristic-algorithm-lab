export type SupportedModelId = 'gemini-3-flash' | 'deepseek-v4-pro';

export interface LlmConfig {
  selectedModel: SupportedModelId;
  geminiApiKey: string;
  geminiModelName: string;
  deepseekApiKey: string;
  deepseekBaseUrl: string;
  deepseekModelName: string;
  temperature: number;
}

export interface ChatMessageItem {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

const STORAGE_KEY = 'heuristic_lab_llm_config_v1';

export const DEFAULT_LLM_CONFIG: LlmConfig = {
  selectedModel: 'gemini-3-flash',
  geminiApiKey: '',
  geminiModelName: 'gemini-2.5-flash',
  deepseekApiKey: '',
  deepseekBaseUrl: 'https://api.deepseek.com/v1',
  deepseekModelName: 'deepseek-chat',
  temperature: 0.7,
};

export function loadLlmConfig(): LlmConfig {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...DEFAULT_LLM_CONFIG, ...parsed };
    }
  } catch (e) {
    console.warn('Failed to load LLM config from localStorage:', e);
  }
  return DEFAULT_LLM_CONFIG;
}

export function saveLlmConfig(config: LlmConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch (e) {
    console.error('Failed to save LLM config to localStorage:', e);
  }
}

export function isApiKeyConfigured(config: LlmConfig): boolean {
  if (config.selectedModel === 'gemini-3-flash') {
    return Boolean(config.geminiApiKey && config.geminiApiKey.trim().length > 0);
  } else if (config.selectedModel === 'deepseek-v4-pro') {
    return Boolean(config.deepseekApiKey && config.deepseekApiKey.trim().length > 0);
  }
  return false;
}

export function getCurrentModelDisplayName(config: LlmConfig): string {
  if (config.selectedModel === 'gemini-3-flash') {
    return 'Gemini 3 Flash';
  } else if (config.selectedModel === 'deepseek-v4-pro') {
    return 'DeepSeek V4 Pro';
  }
  return '未选择模型';
}

const SYSTEM_INSTRUCTION = `你是一位世界顶级的运筹优化（Operations Research）与启发式算法（Meta-heuristics）首席科学家及算法导师。
你精通以下理论与实践领域：
1. 经典运筹数学建模：旅行商问题 (TSP, MTZ/DFJ 约束模型)、车辆路径规划 (CVRP/VRPTW/MDVRP)、作业车间调度 (JSP/FJSP 析取图模型)、三维装箱 (3D-BPP)、投资组合优化 (Markowitz 均值-方差前沿)、电网管网流路由。
2. 五大主流启发式算法机理：
   - 遗传算法 (GA)：染色体编码 (OX/PMX/CX)、自适应交叉变异算子、轮盘赌/锦标赛选择、精英保留策略、灾变重启。
   - 模拟退火算法 (SA)：Metropolis 准则、几何/对数降温曲线、马尔可夫链长、回火与自适应升温 (Re-annealing)。
   - 蚁群算法 (ACO)：信息素轨迹更新、启发式期望矩阵、MMAS 上下界约束、局部/全局信息素挥发。
   - 粒子群算法 (PSO)：惯性权重非线性递减策略、认知与社会加速常数、离散置换粒子群速度更新。
   - 禁忌搜索 (TS)：禁忌表长度自适应、特赦准则 (Aspiration Criterion)、集中性与多样性搜索驱动。
3. 算法工程化与代码实现：NumPy 向量化矩阵并行计算、DEAP 进化计算框架设计、2-opt/3-opt/Lin-Kernighan 混合局部搜索。

请用专业、精确、结构清晰、逻辑严密的中文解答。必要时请输出数学公式（LaTeX 风格，如 $O(n!)$, $\\min \\sum c_{ij} x_{ij}$, $\\Delta E < 0$）以及高质量可执行 Python 代码片段。`;

/**
 * 纯前端浏览器直接调用 Gemini API
 */
async function callGeminiApi(
  messages: ChatMessageItem[],
  config: LlmConfig,
  customSystemPrompt?: string
): Promise<string> {
  const apiKey = config.geminiApiKey.trim();
  if (!apiKey) {
    throw new Error('未配置 Gemini API Key，请点击右上角齿轮图标进行配置。');
  }

  // 优先使用用户配置或默认的 gemini-2.5-flash / gemini-1.5-flash
  const modelName = config.geminiModelName?.trim() || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;

  const contents = messages
    .filter((m) => m.role === 'user' || m.role === 'assistant')
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

  const systemPrompt = customSystemPrompt || SYSTEM_INSTRUCTION;

  const payload = {
    contents,
    systemInstruction: {
      parts: [{ text: systemPrompt }],
    },
    generationConfig: {
      temperature: config.temperature ?? 0.7,
      maxOutputTokens: 2048,
    },
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMsg =
      errorData?.error?.message ||
      `Gemini API 请求失败 (HTTP ${response.status}): ${response.statusText}`;
    throw new Error(errorMsg);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Gemini 模型返回了空内容，请尝试重新提问。');
  }
  return text;
}

/**
 * 纯前端浏览器直接调用 DeepSeek / OpenAI 兼容 API
 */
async function callDeepSeekApi(
  messages: ChatMessageItem[],
  config: LlmConfig,
  customSystemPrompt?: string
): Promise<string> {
  const apiKey = config.deepseekApiKey.trim();
  if (!apiKey) {
    throw new Error('未配置 DeepSeek API Key，请点击右上角齿轮图标进行配置。');
  }

  let baseUrl = config.deepseekBaseUrl?.trim() || 'https://api.deepseek.com/v1';
  // 移除结尾斜杠
  baseUrl = baseUrl.replace(/\/+$/, '');
  const endpoint = baseUrl.endsWith('/chat/completions')
    ? baseUrl
    : `${baseUrl}/chat/completions`;

  const systemPrompt = customSystemPrompt || SYSTEM_INSTRUCTION;

  const apiMessages = [
    { role: 'system', content: systemPrompt },
    ...messages.map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content,
    })),
  ];

  const payload = {
    model: config.deepseekModelName?.trim() || 'deepseek-chat',
    messages: apiMessages,
    temperature: config.temperature ?? 0.7,
    stream: false,
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMsg =
      errorData?.error?.message ||
      `DeepSeek API 请求失败 (HTTP ${response.status}): ${response.statusText}`;
    throw new Error(errorMsg);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error('DeepSeek 模型返回了空内容，请尝试重新提问。');
  }
  return text;
}

/**
 * 统一大模型对话入口（完全支持 GitHub Pages / Netlify 纯前端无后端运行）
 */
export async function executeLlmChat(
  messages: ChatMessageItem[],
  config: LlmConfig,
  contextInfo?: string
): Promise<string> {
  if (!isApiKeyConfigured(config)) {
    throw new Error(
      `请先输入 API-Key：当前选中的【${getCurrentModelDisplayName(config)}】未配置有效 API-Key，请点击右上角设置齿轮⚙️进行配置。`
    );
  }

  let specializedPrompt = SYSTEM_INSTRUCTION;
  if (contextInfo) {
    specializedPrompt += `\n\n【当前求解运行态上下文】：\n${contextInfo}`;
  }

  if (config.selectedModel === 'gemini-3-flash') {
    return await callGeminiApi(messages, config, specializedPrompt);
  } else if (config.selectedModel === 'deepseek-v4-pro') {
    return await callDeepSeekApi(messages, config, specializedPrompt);
  } else {
    throw new Error('未识别的大模型类型');
  }
}

/**
 * 统一大模型算法诊断入口
 */
export async function executeLlmDiagnostic(
  diagnosticData: {
    algorithm: string;
    problem: string;
    currentIteration: number;
    maxIterations: number;
    bestFitness: number;
    initialFitness?: number;
    stagnationCount: number;
    diversity: number;
    parameters: Record<string, any>;
  },
  config: LlmConfig
): Promise<string> {
  if (!isApiKeyConfigured(config)) {
    throw new Error(
      `请先输入 API-Key：当前选中的【${getCurrentModelDisplayName(config)}】未配置有效 API-Key，请点击右上角设置齿轮⚙️进行配置。`
    );
  }

  const userQuery = `请针对以下启发式优化算法的实时运行态数据进行深度诊断分析，并给出针对性的超参数调优与算子改进策略：
- 优化问题：${diagnosticData.problem}
- 当前求解算法：${diagnosticData.algorithm}
- 当前迭代代数：${diagnosticData.currentIteration} / ${diagnosticData.maxIterations}
- 初始目标函数值：${diagnosticData.initialFitness ?? '未知'}
- 当前全局最优目标值：${diagnosticData.bestFitness}
- 连续停滞代数 (Stagnation Count)：${diagnosticData.stagnationCount} 代
- 种群基因多样性指数 (Diversity)：${(diagnosticData.diversity * 100).toFixed(1)}%
- 超参数配置：${JSON.stringify(diagnosticData.parameters, null, 2)}

请输出格式清晰的诊断报告，包括：
1. 【运行态势评估】收敛状态、勘探(Exploration)与开发(Exploitation)平衡性。
2. 【瓶颈与异常归因】是否发生早熟收敛、多样性急剧丧失或局部极值陷入。
3. 【具体调参方案】推荐调整哪些超参数及量化推荐值（如变异率、降温系数、信息素下界等）。
4. 【混合算子建议】推荐引入哪些经典局部搜索算子（如 2-opt, 变邻域搜索 VNS, 禁忌短名单等）。`;

  const messages: ChatMessageItem[] = [
    {
      role: 'user',
      content: userQuery,
    },
  ];

  return await executeLlmChat(messages, config);
}
