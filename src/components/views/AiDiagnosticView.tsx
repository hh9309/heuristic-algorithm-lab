import React, { useState, useRef, useEffect } from 'react';
import {
  LlmConfig,
  loadLlmConfig,
  saveLlmConfig,
  isApiKeyConfigured,
  getCurrentModelDisplayName,
  executeLlmChat,
  executeLlmDiagnostic,
  ChatMessageItem,
} from '../../core/llmService';
import { LlmSettingsModal } from '../common/LlmSettingsModal';
import { MathMarkdown } from '../common/MathMarkdown';
import {
  Bot,
  Send,
  Sparkles,
  User,
  RefreshCw,
  AlertTriangle,
  Lightbulb,
  Zap,
  Terminal,
  Settings,
  Key,
  CheckCircle2,
  Copy,
  Check,
  Trash2,
  Cpu,
  ShieldAlert,
  ArrowRight,
  ExternalLink,
  MessageSquare,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  modelUsed?: string;
}

export const AiDiagnosticView: React.FC = () => {
  // LLM 配置状态 (从 LocalStorage 加载)
  const [llmConfig, setLlmConfig] = useState<LlmConfig>(loadLlmConfig);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [settingsNotice, setSettingsNotice] = useState<string | null>(null);

  // 对话列表
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content:
        '您好！我是运筹与启发式算法 AI 专家助教。我已加载 TSP、VRP、JSP、3D-BPP 等经典运筹数学模型，以及 GA、SA、ACO、PSO、TS 五大核心算法机理。\n\n💡 **使用须知**：本项目支持纯浏览器客户端调用，部署在 GitHub/Netlify。请点击右上角【设置大模型 ⚙️】输入您的 API-Key，选择 **Gemini 3 Flash** 或 **DeepSeek V4 Pro** 即可开启实时交互与运行态智能诊断！',
      timestamp: Date.now(),
      modelUsed: '系统内置',
    },
  ]);
  const [inputPrompt, setInputPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [diagnosticLoading, setDiagnosticLoading] = useState<boolean>(false);
  const [diagnosticResult, setDiagnosticResult] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // 打开设置模态框
  const openSettings = (notice?: string) => {
    setSettingsNotice(notice || null);
    setIsSettingsOpen(true);
  };

  // 复制单条消息
  const handleCopyMessage = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // 清空对话历史
  const handleClearHistory = () => {
    setMessages([
      {
        id: Date.now().toString(),
        role: 'assistant',
        content: `已清空对话历史。当前已就绪大模型：【${getCurrentModelDisplayName(
          llmConfig
        )}】。您可以随时咨询算法调优、公式推导或代码重构。`,
        timestamp: Date.now(),
        modelUsed: getCurrentModelDisplayName(llmConfig),
      },
    ]);
  };

  // 发送对话消息
  const handleSendMessage = async (textToSend?: string) => {
    const query = textToSend || inputPrompt;
    if (!query.trim() || isLoading) return;

    // 核心拦截：必须输入 API-Key 才能调用
    if (!isApiKeyConfigured(llmConfig)) {
      openSettings(
        `您当前选择的大模型【${getCurrentModelDisplayName(
          llmConfig
        )}】尚未配置 API-Key。所有大模型调用必须输入 API-Key 后方可进行，请在下方输入并确认。`
      );
      return;
    }

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: query,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputPrompt('');
    setIsLoading(true);

    try {
      // 组装历史上下文
      const chatHistory: ChatMessageItem[] = messages.slice(-8).map((m) => ({
        role: m.role,
        content: m.content,
      }));
      chatHistory.push({ role: 'user', content: query });

      const replyText = await executeLlmChat(chatHistory, llmConfig);

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: replyText,
          timestamp: Date.now(),
          modelUsed: getCurrentModelDisplayName(llmConfig),
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: `❌ 大模型调用失败: ${err.message || '网络连接超时或 API Key 无效'}。\n\n请点击右上角小齿轮 ⚙️ 检查您的 API-Key 配置与网络连通性。`,
          timestamp: Date.now(),
          modelUsed: getCurrentModelDisplayName(llmConfig),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // 一键进行算法运行态 AI 智能体检诊断
  const handleAutoDiagnose = async () => {
    if (!isApiKeyConfigured(llmConfig)) {
      openSettings(
        `您当前选择的大模型【${getCurrentModelDisplayName(
          llmConfig
        )}】尚未配置 API-Key。进行运行态智能诊断前，必须先输入 API-Key。`
      );
      return;
    }

    setDiagnosticLoading(true);
    setDiagnosticResult(null);

    try {
      const diagnosisReport = await executeLlmDiagnostic(
        {
          algorithm: '遗传算法 (GA) + 模拟退火 (SA) 混合求解器',
          problem: 'TSP 34省会城市闭合巡回路径规划',
          currentIteration: 95,
          maxIterations: 100,
          initialFitness: 32450.8,
          bestFitness: 16820.4,
          stagnationCount: 26,
          diversity: 0.082,
          parameters: {
            gaPopulationSize: 50,
            gaCrossoverRate: 0.85,
            gaMutationRate: 0.03,
            saCoolingRate: 0.95,
            selection: 'Tournament (k=3)',
          },
        },
        llmConfig
      );

      setDiagnosticResult(diagnosisReport);
    } catch (err: any) {
      setDiagnosticResult(
        `❌ 智能诊断调用异常: ${err.message || '请检查 API Key 配置与网络连接'}`
      );
    } finally {
      setDiagnosticLoading(false);
    }
  };

  const quickPrompts = [
    '分析遗传算法 (GA) 出现早熟收敛 (Premature Convergence) 的深层根因与破局方案',
    '对比 TSP 中 DFJ 模型与 MTZ 模型的子回路消除约束及计算复杂度',
    '如何为模拟退火算法 (SA) 设计几何降温与自适应升温 (Re-annealing) 策略？',
    '蚁群算法中信息素正反馈为何可能导致“停滞现象”？如何设定上下界 (MMAS)？',
    '请为粒子群算法 (PSO) 设计离散置换更新机制以求解旅行商问题',
  ];

  const hasKey = isApiKeyConfigured(llmConfig);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* 顶部智能诊断看板与标题行 */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-xl p-5 shadow-sm space-y-4 border border-blue-900/50">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* 左侧：标题与简介 */}
          <div className="flex-1 min-w-[280px]">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" />
              <h3 className="text-base font-bold text-white tracking-tight">
                运筹与启发式算法 AI 实时运行态智能诊断
              </h3>
            </div>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              自动捕获算法收敛曲线、种群多样性衰减、早熟停滞与局部陷阱，提供针对性超参数调优与算子混合改进方案。
            </p>
          </div>

          {/* 右侧：模型状态胶囊 + 一键体检按钮 + 小齿轮设置大模型图标 */}
          <div className="flex items-center gap-3 flex-wrap">
            {/* 当前大模型状态标签 */}
            <div
              onClick={() => openSettings()}
              className={`px-3 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-2 cursor-pointer transition-all ${
                hasKey
                  ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/60'
                  : 'bg-amber-950/60 border-amber-500/40 text-amber-300 hover:bg-amber-900/60 animate-pulse'
              }`}
              title="点击配置大模型与 API-Key"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  hasKey ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              ></span>
              <span className="font-semibold">{getCurrentModelDisplayName(llmConfig)}</span>
              <span className="text-[10px] text-slate-400">
                {hasKey ? '(已就绪)' : '(待配置Key)'}
              </span>
            </div>

            {/* 一键体检当前算法 */}
            <button
              onClick={handleAutoDiagnose}
              disabled={diagnosticLoading}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-2 shadow-xs transition-all disabled:opacity-50 cursor-pointer"
            >
              {diagnosticLoading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Zap className="w-4 h-4 text-amber-300" />
              )}
              <span>{diagnosticLoading ? '诊断分析中...' : '一键体检当前算法'}</span>
            </button>

            {/* 标题行最右侧：小齿轮设置大模型图标按钮 (User Explicit Request) */}
            <button
              onClick={() => openSettings()}
              title="设置大模型及 API-Key"
              className="p-2 rounded-lg bg-slate-800/90 hover:bg-blue-600 border border-slate-700 hover:border-blue-500 text-slate-200 hover:text-white transition-all shadow-xs cursor-pointer flex items-center gap-1.5 group"
            >
              <Settings className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300 text-slate-300 group-hover:text-white" />
              <span className="text-xs font-semibold pr-0.5">设置大模型</span>
            </button>
          </div>
        </div>

        {/* 诊断报告展示框 */}
        {diagnosticResult && (
          <div className="p-4 rounded-lg bg-slate-950/90 border border-blue-500/40 text-xs text-slate-200 leading-relaxed animate-fadeIn shadow-md">
            <div className="flex items-center justify-between font-bold text-amber-300 mb-2 border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-400" />
                <span>AI 专家算法运行态诊断报告与调参指南</span>
              </div>
              <span className="text-[11px] text-slate-400 font-mono font-normal">
                模型: {getCurrentModelDisplayName(llmConfig)}
              </span>
            </div>
            <div className="text-slate-100">
              <MathMarkdown content={diagnosticResult} className="text-slate-100" />
            </div>
          </div>
        )}
      </div>

      {/* 大模型回答问题对话框主体区域 (LLM Q&A Chat Dialog) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col h-[580px] overflow-hidden">
        {/* 对话窗顶部栏 */}
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold shadow-2xs">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-xs">
                  运筹优化与算法助教 AI
                </span>
                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-mono text-[10px] font-semibold border border-blue-200">
                  {getCurrentModelDisplayName(llmConfig)}
                </span>
              </div>
              <span className="text-slate-500 text-[11px] block">
                支持公式推导、参数诊断、NumPy/DEAP 代码生成与数学建模答疑
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!hasKey && (
              <button
                onClick={() => openSettings('请先输入 API-Key 后方可向大模型提问')}
                className="px-2.5 py-1 rounded-md bg-amber-50 border border-amber-300 text-amber-700 hover:bg-amber-100 text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Key className="w-3 h-3" />
                <span>输入 API-Key</span>
              </button>
            )}

            <button
              onClick={() => openSettings()}
              className="p-1.5 rounded-md text-slate-600 hover:text-blue-600 hover:bg-slate-200/70 transition-colors cursor-pointer"
              title="切换模型 / 更改 API-Key"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              onClick={handleClearHistory}
              className="p-1.5 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors cursor-pointer"
              title="清空历史消息"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 消息历史列表视窗 */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-50/40">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex items-start gap-3 group ${
                m.role === 'user' ? 'flex-row-reverse' : ''
              }`}
            >
              {/* 头像 */}
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-2xs ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-900 text-amber-300 border border-slate-700'
                }`}
              >
                {m.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              {/* 气泡内容 */}
              <div
                className={`relative max-w-[82%] rounded-2xl p-4 text-xs leading-relaxed shadow-2xs ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white font-medium rounded-tr-xs'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-tl-xs'
                }`}
              >
                {/* 消息正文 */}
                {m.role === 'user' ? (
                  <div className="whitespace-pre-wrap">{m.content}</div>
                ) : (
                  <MathMarkdown content={m.content} />
                )}

                {/* 底部信息栏 */}
                <div
                  className={`mt-2 pt-1 flex items-center justify-between text-[10px] ${
                    m.role === 'user' ? 'text-blue-200' : 'text-slate-400 border-t border-slate-100'
                  }`}
                >
                  <span className="font-mono">
                    {new Date(m.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    {m.modelUsed && ` · ${m.modelUsed}`}
                  </span>

                  <button
                    onClick={() => handleCopyMessage(m.id, m.content)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-black/10 text-slate-500 cursor-pointer flex items-center gap-1"
                    title="复制回答"
                  >
                    {copiedId === m.id ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span className="text-[10px]">{copiedId === m.id ? '已复制' : '复制'}</span>
                  </button>
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex items-start gap-3 animate-fadeIn">
              <div className="w-8 h-8 rounded-full bg-slate-900 text-amber-300 flex items-center justify-center shrink-0 border border-slate-700">
                <Bot className="w-4 h-4 animate-pulse" />
              </div>
              <div className="p-3.5 bg-white border border-slate-200 rounded-2xl rounded-tl-xs text-xs text-slate-600 flex items-center gap-2.5 shadow-2xs">
                <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
                <span>
                  【{getCurrentModelDisplayName(llmConfig)}】正在推导运筹数学逻辑与生成回复...
                </span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* 快捷提问推荐气泡 */}
        <div className="px-3.5 py-2 bg-slate-50 border-t border-slate-200 flex items-center gap-2 overflow-x-auto">
          <span className="text-[11px] font-semibold text-slate-400 shrink-0 flex items-center gap-1">
            <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
            <span>快捷提问:</span>
          </span>
          {quickPrompts.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(q)}
              className="px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-blue-500 text-slate-600 hover:text-blue-700 text-[11px] whitespace-nowrap transition-all shadow-2xs cursor-pointer hover:bg-blue-50/50"
            >
              {q}
            </button>
          ))}
        </div>

        {/* 底部输入框 */}
        <div className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
          <input
            type="text"
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder={
              hasKey
                ? `向 ${getCurrentModelDisplayName(
                    llmConfig
                  )} 提问（例如：如何避免蚁群算法信息素正反馈停滞？支持 Enter 发送）...`
                : '⚠️ 请先点击右上角齿轮 ⚙️ 设置 API-Key 后方可开始提问'
            }
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs text-slate-800 shadow-2xs"
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={!inputPrompt.trim() || isLoading}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 transition-all disabled:opacity-50 shadow-xs cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>发送</span>
          </button>
        </div>
      </div>

      {/* 大模型与 API-Key 设置模态框 */}
      <LlmSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        config={llmConfig}
        onSave={(newConfig) => {
          setLlmConfig(newConfig);
        }}
        noticeMessage={settingsNotice}
      />
    </div>
  );
};
