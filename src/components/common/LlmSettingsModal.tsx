import React, { useState, useEffect } from 'react';
import {
  LlmConfig,
  SupportedModelId,
  saveLlmConfig,
} from '../../core/llmService';
import {
  Settings,
  Key,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Cpu,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  X,
  Sliders,
} from 'lucide-react';

interface LlmSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: LlmConfig;
  onSave: (newConfig: LlmConfig) => void;
  noticeMessage?: string | null;
}

export const LlmSettingsModal: React.FC<LlmSettingsModalProps> = ({
  isOpen,
  onClose,
  config,
  onSave,
  noticeMessage,
}) => {
  const [selectedModel, setSelectedModel] = useState<SupportedModelId>(config.selectedModel);
  const [geminiApiKey, setGeminiApiKey] = useState<string>(config.geminiApiKey);
  const [geminiModelName, setGeminiModelName] = useState<string>(config.geminiModelName || 'gemini-2.5-flash');
  const [deepseekApiKey, setDeepseekApiKey] = useState<string>(config.deepseekApiKey);
  const [deepseekBaseUrl, setDeepseekBaseUrl] = useState<string>(config.deepseekBaseUrl || 'https://api.deepseek.com/v1');
  const [deepseekModelName, setDeepseekModelName] = useState<string>(config.deepseekModelName || 'deepseek-chat');
  const [temperature, setTemperature] = useState<number>(config.temperature ?? 0.7);

  const [showGeminiKey, setShowGeminiKey] = useState<boolean>(false);
  const [showDeepseekKey, setShowDeepseekKey] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedModel(config.selectedModel);
      setGeminiApiKey(config.geminiApiKey || '');
      setGeminiModelName(config.geminiModelName || 'gemini-2.5-flash');
      setDeepseekApiKey(config.deepseekApiKey || '');
      setDeepseekBaseUrl(config.deepseekBaseUrl || 'https://api.deepseek.com/v1');
      setDeepseekModelName(config.deepseekModelName || 'deepseek-chat');
      setTemperature(config.temperature ?? 0.7);
      setSaveSuccess(false);
    }
  }, [isOpen, config]);

  if (!isOpen) return null;

  const currentActiveKey = selectedModel === 'gemini-3-flash' ? geminiApiKey : deepseekApiKey;
  const isKeyEmpty = !currentActiveKey || currentActiveKey.trim().length === 0;

  const handleConfirmSave = () => {
    const updated: LlmConfig = {
      selectedModel,
      geminiApiKey: geminiApiKey.trim(),
      geminiModelName: geminiModelName.trim() || 'gemini-2.5-flash',
      deepseekApiKey: deepseekApiKey.trim(),
      deepseekBaseUrl: deepseekBaseUrl.trim() || 'https://api.deepseek.com/v1',
      deepseekModelName: deepseekModelName.trim() || 'deepseek-chat',
      temperature,
    };

    saveLlmConfig(updated);
    onSave(updated);
    setSaveSuccess(true);

    setTimeout(() => {
      onClose();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* 顶部标题 */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-600/30 text-blue-400 border border-blue-500/30">
              <Settings className="w-5 h-5 animate-spin-slow" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-100 flex items-center gap-2">
                大模型调用与 API-Key 设置
              </h3>
              <p className="text-xs text-slate-400">
                GitHub 静态部署专属 · 浏览器纯客户端直连调用
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 弹窗主体 */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1 text-xs">
          {noticeMessage && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <strong className="block font-semibold">请先完成配置：</strong>
                {noticeMessage}
              </div>
            </div>
          )}

          {/* 步骤 1：选择大模型 */}
          <div className="space-y-2.5">
            <label className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
              <Cpu className="w-4 h-4 text-blue-600" />
              <span>1. 选择大模型 (Select LLM Engine)</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Gemini 3 Flash */}
              <div
                onClick={() => setSelectedModel('gemini-3-flash')}
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                  selectedModel === 'gemini-3-flash'
                    ? 'border-blue-600 bg-blue-50/50 shadow-xs ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-blue-600" />
                    <span className="font-bold text-slate-900 text-sm">gemini 3 flash</span>
                  </div>
                  {selectedModel === 'gemini-3-flash' && (
                    <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500 leading-normal">
                  Google 新一代超高速推理模型，专精于运筹组合优化、数学推导与参数分析。
                </p>
                <div className="mt-2 text-[10px] text-blue-700 font-mono bg-blue-100/60 px-1.5 py-0.5 rounded inline-block">
                  gemini-2.5-flash / gemini-3.0
                </div>
              </div>

              {/* DeepSeek V4 Pro */}
              <div
                onClick={() => setSelectedModel('deepseek-v4-pro')}
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                  selectedModel === 'deepseek-v4-pro'
                    ? 'border-indigo-600 bg-indigo-50/50 shadow-xs ring-2 ring-indigo-500/20'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-indigo-600" />
                    <span className="font-bold text-slate-900 text-sm">deepseek-v4-pro</span>
                  </div>
                  {selectedModel === 'deepseek-v4-pro' && (
                    <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500 leading-normal">
                  DeepSeek 顶级代码生成与数学逻辑模型，强力支持 DEAP/NumPy 算法构建。
                </p>
                <div className="mt-2 text-[10px] text-indigo-700 font-mono bg-indigo-100/60 px-1.5 py-0.5 rounded inline-block">
                  deepseek-chat / reasoner
                </div>
              </div>
            </div>
          </div>

          {/* 步骤 2：手工输入 API-Key */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <label className="font-bold text-slate-800 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5">
                <Key className="w-4 h-4 text-amber-500" />
                <span>
                  2. 手工输入 API-Key ({selectedModel === 'gemini-3-flash' ? 'Gemini' : 'DeepSeek'})
                </span>
              </span>
              <a
                href={
                  selectedModel === 'gemini-3-flash'
                    ? 'https://aistudio.google.com/app/apikey'
                    : 'https://platform.deepseek.com/api_keys'
                }
                target="_blank"
                rel="noreferrer"
                className="text-blue-600 hover:text-blue-800 font-normal flex items-center gap-1 text-[11px]"
              >
                <span>获取免费 API Key</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </label>

            {selectedModel === 'gemini-3-flash' ? (
              <div className="space-y-2">
                <div className="relative">
                  <input
                    type={showGeminiKey ? 'text' : 'password'}
                    value={geminiApiKey}
                    onChange={(e) => setGeminiApiKey(e.target.value)}
                    placeholder="输入您的 Gemini API-Key (例如: AIzaSy...)"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs font-mono text-slate-800 shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowGeminiKey(!showGeminiKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showGeminiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative">
                  <input
                    type={showDeepseekKey ? 'text' : 'password'}
                    value={deepseekApiKey}
                    onChange={(e) => setDeepseekApiKey(e.target.value)}
                    placeholder="输入您的 DeepSeek API-Key (例如: sk-...)"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs font-mono text-slate-800 shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowDeepseekKey(!showDeepseekKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showDeepseekKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-500 mb-1 block">API Base URL (端点)</label>
                    <input
                      type="text"
                      value={deepseekBaseUrl}
                      onChange={(e) => setDeepseekBaseUrl(e.target.value)}
                      placeholder="https://api.deepseek.com/v1"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-mono text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 mb-1 block">模型标识 (Model ID)</label>
                    <input
                      type="text"
                      value={deepseekModelName}
                      onChange={(e) => setDeepseekModelName(e.target.value)}
                      placeholder="deepseek-chat"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-mono text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 安全提示说明 */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <strong>纯浏览器客户端直连安全保障</strong>：
                您的 API-Key 仅加密保存在当前浏览器的 LocalStorage 中，所有请求直接由浏览器向官方 API 发送，完全不需要任何后端中转，支持直接部署在 GitHub Pages / Netlify。
              </div>
            </div>
          </div>

          {/* 步骤 3：温度与创造力配置 */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-slate-600" />
                <span>3. 采样温度 (Temperature): {temperature}</span>
              </span>
              <span className="text-[11px] text-slate-500">
                {temperature <= 0.3 ? '严谨精准数学推导' : temperature <= 0.7 ? '运筹学通用平衡' : '发散探索策略'}
              </span>
            </div>
            <input
              type="range"
              min="0.1"
              max="1.0"
              step="0.05"
              value={temperature}
              onChange={(e) => setTemperature(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
          </div>
        </div>

        {/* 底部确认栏 */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            {isKeyEmpty ? (
              <span className="text-amber-600 font-medium">⚠️ 尚未输入 API-Key</span>
            ) : (
              <span className="text-emerald-600 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>API-Key 已就绪</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-200/70 text-xs font-semibold transition-colors cursor-pointer"
            >
              取消
            </button>
            <button
              onClick={handleConfirmSave}
              className={`px-5 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer ${
                saveSuccess
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {saveSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>已确认并保存配置</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>确认大模型与保存设置</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
