import React, { useMemo } from 'react';
import katex from 'katex';
import { MathFormula } from './MathFormula';

interface MathMarkdownProps {
  content: string;
  className?: string;
}

/**
 * 智能解析包含 Markdown 语法以及 KaTeX 数学公式 ($...$ 与 $$...$$) 的富文本渲染组件
 */
export const MathMarkdown: React.FC<MathMarkdownProps> = ({ content, className = '' }) => {
  // 1. 将文本按段落与块级结构拆解
  const parsedSections = useMemo(() => {
    if (!content) return [];

    // 针对 ``` 代码块以及 $$ 块级公式进行分词解析
    const lines = content.split('\n');
    const sections: {
      type: 'header' | 'paragraph' | 'block_math' | 'code' | 'list_item';
      level?: number;
      text: string;
    }[] = [];

    let inCodeBlock = false;
    let codeBuffer: string[] = [];
    let inBlockMath = false;
    let mathBuffer: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // 处理 ``` 代码块
      if (line.trim().startsWith('```')) {
        if (inCodeBlock) {
          sections.push({ type: 'code', text: codeBuffer.join('\n') });
          codeBuffer = [];
          inCodeBlock = false;
        } else {
          inCodeBlock = true;
          codeBuffer = [];
        }
        continue;
      }

      if (inCodeBlock) {
        codeBuffer.push(line);
        continue;
      }

      // 处理独立的 $$ 块级数学公式行
      const trimmed = line.trim();
      if (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) {
        sections.push({
          type: 'block_math',
          text: trimmed.slice(2, -2).trim(),
        });
        continue;
      }

      if (trimmed === '$$') {
        if (inBlockMath) {
          sections.push({
            type: 'block_math',
            text: mathBuffer.join('\n').trim(),
          });
          mathBuffer = [];
          inBlockMath = false;
        } else {
          inBlockMath = true;
          mathBuffer = [];
        }
        continue;
      }

      if (inBlockMath) {
        mathBuffer.push(line);
        continue;
      }

      // 处理 Markdown 标题
      const h3Match = line.match(/^###\s+(.*)$/);
      if (h3Match) {
        sections.push({ type: 'header', level: 3, text: h3Match[1] });
        continue;
      }
      const h2Match = line.match(/^##\s+(.*)$/);
      if (h2Match) {
        sections.push({ type: 'header', level: 2, text: h2Match[1] });
        continue;
      }
      const h1Match = line.match(/^#\s+(.*)$/);
      if (h1Match) {
        sections.push({ type: 'header', level: 1, text: h1Match[1] });
        continue;
      }

      // 处理列表项
      const listMatch = line.match(/^[-*]\s+(.*)$/);
      if (listMatch) {
        sections.push({ type: 'list_item', text: listMatch[1] });
        continue;
      }

      const numListMatch = line.match(/^(\d+)\.\s+(.*)$/);
      if (numListMatch) {
        sections.push({
          type: 'list_item',
          text: `${numListMatch[1]}. ${numListMatch[2]}`,
        });
        continue;
      }

      // 普通文本行 (若非空)
      if (trimmed.length > 0) {
        sections.push({ type: 'paragraph', text: line });
      }
    }

    if (codeBuffer.length > 0) {
      sections.push({ type: 'code', text: codeBuffer.join('\n') });
    }
    if (mathBuffer.length > 0) {
      sections.push({ type: 'block_math', text: mathBuffer.join('\n') });
    }

    return sections;
  }, [content]);

  // 渲染单行内的行内文本（包含 $math$、**bold**、`code`、链接）
  const renderInline = (raw: string) => {
    // 匹配 $...$ 之间的数学公式或标准文本
    const parts: React.ReactNode[] = [];
    const regex = /(\$[^$]+\$|`[^`]+`|\*\*[^*]+\*\*)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    let keyIdx = 0;
    while ((match = regex.exec(raw)) !== null) {
      const matchText = match[0];
      const matchIndex = match.index;

      // 前置普通文本
      if (matchIndex > lastIndex) {
        parts.push(
          <span key={`text-${keyIdx++}`}>{raw.substring(lastIndex, matchIndex)}</span>
        );
      }

      if (matchText.startsWith('$') && matchText.endsWith('$')) {
        // 行内 KaTeX 公式
        const mathExpr = matchText.slice(1, -1);
        parts.push(
          <MathFormula
            key={`math-${keyIdx++}`}
            math={mathExpr}
            block={false}
            className="text-blue-700 font-semibold px-0.5"
          />
        );
      } else if (matchText.startsWith('`') && matchText.endsWith('`')) {
        // 行内代码
        parts.push(
          <code
            key={`code-${keyIdx++}`}
            className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-100 border border-slate-200 text-slate-800 font-mono text-[11px]"
          >
            {matchText.slice(1, -1)}
          </code>
        );
      } else if (matchText.startsWith('**') && matchText.endsWith('**')) {
        // 加粗文本
        parts.push(
          <strong key={`bold-${keyIdx++}`} className="font-bold text-slate-900">
            {matchText.slice(2, -2)}
          </strong>
        );
      }

      lastIndex = matchIndex + matchText.length;
    }

    if (lastIndex < raw.length) {
      parts.push(<span key={`text-${keyIdx++}`}>{raw.substring(lastIndex)}</span>);
    }

    return parts;
  };

  return (
    <div className={`space-y-3 text-slate-800 ${className}`}>
      {parsedSections.map((sec, idx) => {
        if (sec.type === 'header') {
          if (sec.level === 1) {
            return (
              <h2
                key={idx}
                className="text-base font-bold text-slate-900 pt-2 pb-1 border-b border-slate-200"
              >
                {renderInline(sec.text)}
              </h2>
            );
          }
          if (sec.level === 2) {
            return (
              <h3 key={idx} className="text-sm font-bold text-slate-900 pt-1.5">
                {renderInline(sec.text)}
              </h3>
            );
          }
          return (
            <h4 key={idx} className="text-xs font-bold text-blue-900 uppercase tracking-wide">
              {renderInline(sec.text)}
            </h4>
          );
        }

        if (sec.type === 'block_math') {
          return (
            <div
              key={idx}
              className="my-3 p-3.5 bg-slate-900 text-amber-300 rounded-xl border border-slate-800 overflow-x-auto shadow-inner"
            >
              <MathFormula math={sec.text} block={true} copyable={true} />
            </div>
          );
        }

        if (sec.type === 'code') {
          return (
            <pre
              key={idx}
              className="my-2 p-3 bg-slate-950 text-slate-200 font-mono text-xs rounded-xl overflow-x-auto border border-slate-800"
            >
              <code>{sec.text}</code>
            </pre>
          );
        }

        if (sec.type === 'list_item') {
          return (
            <div key={idx} className="flex items-start gap-2 text-xs leading-relaxed pl-1">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0"></span>
              <div className="flex-1">{renderInline(sec.text)}</div>
            </div>
          );
        }

        return (
          <p key={idx} className="text-xs leading-relaxed text-slate-700">
            {renderInline(sec.text)}
          </p>
        );
      })}
    </div>
  );
};
