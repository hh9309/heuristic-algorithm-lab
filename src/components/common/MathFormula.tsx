import React, { useMemo } from 'react';
import katex from 'katex';

interface MathFormulaProps {
  math: string;
  block?: boolean;
  className?: string;
  copyable?: boolean;
}

export const MathFormula: React.FC<MathFormulaProps> = ({
  math,
  block = false,
  className = '',
  copyable = false,
}) => {
  const [copied, setCopied] = React.useState(false);

  const html = useMemo(() => {
    if (!math) return '';
    try {
      // 清理两端的 $$ 或 $
      let cleaned = math.trim();
      if (cleaned.startsWith('$$') && cleaned.endsWith('$$') && cleaned.length >= 4) {
        cleaned = cleaned.slice(2, -2).trim();
      } else if (cleaned.startsWith('$') && cleaned.endsWith('$') && cleaned.length >= 2) {
        cleaned = cleaned.slice(1, -1).trim();
      }

      return katex.renderToString(cleaned, {
        displayMode: block,
        throwOnError: false,
        output: 'htmlAndMathml',
        trust: true,
        strict: false,
      });
    } catch (err) {
      console.warn('KaTeX render error:', err);
      return `<span class="text-rose-500 font-mono text-xs">${math}</span>`;
    }
  }, [math, block]);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(math);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (!block) {
    return (
      <span
        className={`inline-katex inline-flex items-baseline ${className}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <div className={`relative group/math my-2 ${className}`}>
      <div
        className="katex-block-wrapper overflow-x-auto py-2.5 px-3 rounded-lg text-center"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {copyable && (
        <button
          onClick={handleCopy}
          type="button"
          title="复制 LaTeX 源码"
          className="absolute right-2 top-2 opacity-0 group-hover/math:opacity-100 transition-opacity px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800/80 hover:bg-slate-900 text-slate-200 cursor-pointer shadow-xs"
        >
          {copied ? '已复制' : '复制 LaTeX'}
        </button>
      )}
    </div>
  );
};
