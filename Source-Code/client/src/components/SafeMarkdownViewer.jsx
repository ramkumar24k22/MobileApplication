import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

function renderInline(text, keyPrefix = '') {
  if (!text) return null;
  // Tokenize inline code, links, bold, and italic safely without HTML injection
  const pattern = /(`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\)|\*\*[^*]+\*\*|\*[^*\n]+\*)/g;
  const parts = String(text).split(pattern);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (!part) return null;

    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={key}
          className="rounded bg-[#21262d] border border-[#30363d] px-1.5 py-0.5 font-mono text-[12px] text-[#e6edf3]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={key}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#58a6ff] hover:underline break-words"
        >
          {linkMatch[1]}
        </a>
      );
    }

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className="font-semibold text-[#e6edf3]">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={key} className="italic text-[#c9d1d9]">
          {part.slice(1, -1)}
        </em>
      );
    }

    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

function CodeBlock({ code, language }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="my-3 rounded-md border border-[#30363d] bg-[#010409] overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#21262d] px-3 py-1 text-[11px] text-[#8b949e]">
        <span className="font-mono uppercase">{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-[#58a6ff] hover:underline"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[#3fb950]" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="p-3 overflow-x-auto font-mono text-xs leading-relaxed text-[#e6edf3]">
        {code}
      </pre>
    </div>
  );
}

export default function SafeMarkdownViewer({ content, emptyMessage = 'No content available.' }) {
  if (!content || !content.trim()) {
    return <p className="text-sm text-[#8b949e]">{emptyMessage}</p>;
  }

  // Strip HTML comments before rendering block elements
  const cleaned = content.replace(/<!--[\s\S]*?-->/g, '');
  const lines = cleaned.split(/\r?\n/);
  const blocks = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    const fenceMatch = line.match(/^```([a-zA-Z0-9_+-]*)\s*$/);
    if (fenceMatch) {
      const lang = fenceMatch[1];
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1; // skip closing fence
      blocks.push({ type: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    // Heading
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        text: headingMatch[2],
      });
      i += 1;
      continue;
    }

    // Blockquote
    if (line.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].startsWith('>')) {
        quoteLines.push(lines[i].replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'quote', text: quoteLines.join('\n') });
      continue;
    }

    // Unordered / task list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Empty line
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Paragraph (collapse consecutive non-special lines)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].startsWith('```') &&
      !lines[i].startsWith('>') &&
      !/^#{1,6}\s+/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^(-{3,}|\*{3,}|_{3,})\s*$/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }
    blocks.push({ type: 'p', text: paraLines.join(' ') });
  }

  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-[#c9d1d9] break-words">
      {blocks.map((block, idx) => {
        if (block.type === 'code') {
          return <CodeBlock key={idx} code={block.code} language={block.lang} />;
        }
        if (block.type === 'hr') {
          return <hr key={idx} className="my-4 border-[#21262d]" />;
        }
        if (block.type === 'heading') {
          const classes = {
            1: 'text-xl font-bold text-[#e6edf3] pt-2 pb-1 border-b border-[#21262d]',
            2: 'text-lg font-semibold text-[#e6edf3] pt-2 pb-1 border-b border-[#21262d]',
            3: 'text-base font-semibold text-[#e6edf3] pt-1.5',
            4: 'text-sm font-semibold text-[#e6edf3] pt-1',
            5: 'text-xs font-semibold text-[#e6edf3] uppercase tracking-wider pt-1',
            6: 'text-xs font-medium text-[#8b949e] uppercase tracking-wider pt-1',
          };
          return (
            <div key={idx} className={classes[block.level] || classes[4]}>
              {renderInline(block.text, `h-${idx}`)}
            </div>
          );
        }
        if (block.type === 'quote') {
          return (
            <blockquote
              key={idx}
              className="border-l-4 border-[#30363d] bg-[#0d1117]/60 pl-3.5 pr-2 py-2 text-[#8b949e] whitespace-pre-wrap"
            >
              {renderInline(block.text, `q-${idx}`)}
            </blockquote>
          );
        }
        if (block.type === 'ul') {
          return (
            <ul key={idx} className="list-disc pl-5 space-y-1">
              {block.items.map((item, itemIdx) => {
                const taskMatch = item.match(/^\[( |x|X)\]\s+(.*)$/);
                if (taskMatch) {
                  const checked = taskMatch[1].toLowerCase() === 'x';
                  return (
                    <li key={itemIdx} className="list-none -ml-5 flex items-start gap-2">
                      <span
                        className={`mt-1 inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border text-[10px] ${
                          checked
                            ? 'border-[#2ea043] bg-[#238636] text-white'
                            : 'border-[#30363d] bg-[#0d1117]'
                        }`}
                      >
                        {checked ? '✓' : ''}
                      </span>
                      <span>{renderInline(taskMatch[2], `ul-${idx}-${itemIdx}`)}</span>
                    </li>
                  );
                }
                return <li key={itemIdx}>{renderInline(item, `ul-${idx}-${itemIdx}`)}</li>;
              })}
            </ul>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol key={idx} className="list-decimal pl-5 space-y-1">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInline(item, `ol-${idx}-${itemIdx}`)}</li>
              ))}
            </ol>
          );
        }
        return <p key={idx}>{renderInline(block.text, `p-${idx}`)}</p>;
      })}
    </div>
  );
}
