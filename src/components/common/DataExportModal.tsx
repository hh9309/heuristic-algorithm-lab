import React, { useState } from 'react';
import {
  ExportDataPayload,
  triggerFileDownload,
  generateJsonExport,
  generateCsvExport,
  generateBenchmarkExport,
  generatePythonScript,
} from '../../utils/dataExporter';
import {
  Download,
  FileText,
  FileSpreadsheet,
  FileCode,
  Check,
  Copy,
  X,
  Database,
  Terminal,
  ExternalLink,
  Sparkles,
  Layers,
} from 'lucide-react';

interface DataExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  payload: ExportDataPayload;
}

export const DataExportModal: React.FC<DataExportModalProps> = ({
  isOpen,
  onClose,
  payload,
}) => {
  const [selectedFormat, setSelectedFormat] = useState<'json' | 'csv' | 'benchmark' | 'python'>('json');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const jsonContent = generateJsonExport(payload);
  const csvContent = generateCsvExport(payload);
  const benchmarkData = generateBenchmarkExport(payload);
  const pythonScript = generatePythonScript(payload);

  const getCurrentContent = () => {
    switch (selectedFormat) {
      case 'json':
        return { content: jsonContent, filename: `${payload.problemType.toLowerCase()}_data.json`, mime: 'application/json' };
      case 'csv':
        return { content: csvContent, filename: `${payload.problemType.toLowerCase()}_dataset.csv`, mime: 'text/csv' };
      case 'benchmark':
        return { content: benchmarkData.content, filename: benchmarkData.filename, mime: 'text/plain' };
      case 'python':
        return { content: pythonScript, filename: `solve_${payload.problemType.toLowerCase()}.py`, mime: 'text/x-python' };
    }
  };

  const handleDownload = (format: 'json' | 'csv' | 'benchmark' | 'python') => {
    let content = '';
    let filename = '';
    let mime = 'text/plain';

    if (format === 'json') {
      content = jsonContent;
      filename = `${payload.problemType.toLowerCase()}_data.json`;
      mime = 'application/json';
    } else if (format === 'csv') {
      content = csvContent;
      filename = `${payload.problemType.toLowerCase()}_dataset.csv`;
      mime = 'text/csv';
    } else if (format === 'benchmark') {
      content = benchmarkData.content;
      filename = benchmarkData.filename;
      mime = 'text/plain';
    } else if (format === 'python') {
      content = pythonScript;
      filename = `solve_${payload.problemType.toLowerCase()}.py`;
      mime = 'text/x-python';
    }

    triggerFileDownload(content, filename, mime);
  };

  const handleCopyPreview = () => {
    const current = getCurrentContent();
    navigator.clipboard.writeText(current.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadAll = () => {
    handleDownload('json');
    setTimeout(() => handleDownload('csv'), 300);
    setTimeout(() => handleDownload('benchmark'), 600);
    setTimeout(() => handleDownload('python'), 900);
  };

  const activeContent = getCurrentContent();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* 顶部标题栏 */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shadow-xs">
              <Download className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2">
                <span>导出问题数据到本地</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-blue-500/30 text-blue-200 border border-blue-400/30">
                  {payload.problemType}
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                {payload.title} · 支持 JSON / CSV / OR 标准基准与 Python 求解脚本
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

        {/* 中间主体内容 */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* 四种导出格式卡片选择 */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              onClick={() => setSelectedFormat('json')}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                selectedFormat === 'json'
                  ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Database className={`w-4 h-4 ${selectedFormat === 'json' ? 'text-blue-600' : 'text-slate-500'}`} />
                  <span className="text-[10px] font-mono font-bold text-blue-600">.json</span>
                </div>
                <div className="text-xs font-bold text-slate-900">结构化 JSON</div>
                <div className="text-[10px] text-slate-500 mt-0.5">全量参数与解向量</div>
              </div>
            </button>

            <button
              onClick={() => setSelectedFormat('csv')}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                selectedFormat === 'csv'
                  ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500/20 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <FileSpreadsheet className={`w-4 h-4 ${selectedFormat === 'csv' ? 'text-emerald-600' : 'text-slate-500'}`} />
                  <span className="text-[10px] font-mono font-bold text-emerald-600">.csv</span>
                </div>
                <div className="text-xs font-bold text-slate-900">表格 CSV</div>
                <div className="text-[10px] text-slate-500 mt-0.5">Excel / Pandas 分析</div>
              </div>
            </button>

            <button
              onClick={() => setSelectedFormat('benchmark')}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                selectedFormat === 'benchmark'
                  ? 'border-purple-600 bg-purple-50/60 ring-2 ring-purple-500/20 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <FileText className={`w-4 h-4 ${selectedFormat === 'benchmark' ? 'text-purple-600' : 'text-slate-500'}`} />
                  <span className="text-[10px] font-mono font-bold text-purple-600">.txt / .tsp</span>
                </div>
                <div className="text-xs font-bold text-slate-900">OR 标准基准</div>
                <div className="text-[10px] text-slate-500 mt-0.5">Gurobi / TSPLIB / Solomon</div>
              </div>
            </button>

            <button
              onClick={() => setSelectedFormat('python')}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                selectedFormat === 'python'
                  ? 'border-amber-600 bg-amber-50/60 ring-2 ring-amber-500/20 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <FileCode className={`w-4 h-4 ${selectedFormat === 'python' ? 'text-amber-600' : 'text-slate-500'}`} />
                  <span className="text-[10px] font-mono font-bold text-amber-600">.py</span>
                </div>
                <div className="text-xs font-bold text-slate-900">Python 求解脚本</div>
                <div className="text-[10px] text-slate-500 mt-0.5">本地即开即用算法</div>
              </div>
            </button>
          </div>

          {/* 数据预览区域 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-bold text-slate-800">
                <Terminal className="w-4 h-4 text-blue-600" />
                <span>数据文件内容实时预览 ({activeContent.filename})</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyPreview}
                  className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? '已复制' : '复制内容'}</span>
                </button>
              </div>
            </div>

            <div className="relative">
              <pre className="p-4 rounded-xl bg-slate-950 text-slate-200 font-mono text-xs max-h-56 overflow-auto border border-slate-800 shadow-inner leading-relaxed">
                <code>{activeContent.content}</code>
              </pre>
            </div>
          </div>
        </div>

        {/* 底部操作工具栏 */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between flex-wrap gap-3">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>下载后的数据可直接用于本地 Python、DEAP、OR-Tools、Gurobi 或 Excel 建模实验</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleDownloadAll}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-white text-slate-700 hover:bg-slate-100 border border-slate-300 transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
            >
              <Layers className="w-3.5 h-3.5 text-slate-600" />
              <span>打包下载全部 (4种格式)</span>
            </button>

            <button
              onClick={() => handleDownload(selectedFormat)}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>下载当前 {selectedFormat.toUpperCase()} 文件</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
