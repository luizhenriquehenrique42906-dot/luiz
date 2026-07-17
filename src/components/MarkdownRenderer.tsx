import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { FolderCode, Copy, Check } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
}

const CodeBlock = ({ node, inline, className, children, ...props }: any) => {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || '');
  
  const handleCopy = () => {
    navigator.clipboard.writeText(String(children).replace(/\n$/, ''));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!inline && match) {
    return (
      <div className="my-3 rounded-xl overflow-hidden border border-zinc-700/50 bg-[#1e1f20] shadow-lg">
        <div className="flex items-center justify-between px-3 py-2 bg-[#2d2e30] border-b border-zinc-700/50">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-zinc-300 tracking-wider uppercase">
            <FolderCode size={14} className="text-pink-400" />
            <span>{match[1] === 'prompt' ? 'Prompt' : (match[1] === 'sh' || match[1] === 'bash' ? 'Script' : match[1])}</span>
          </div>
          <button 
            onClick={handleCopy}
            className="p-1.5 rounded-md hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors flex items-center gap-1 text-[10px]"
            title="Copiar código"
          >
            {copied ? (
              <><Check size={12} className="text-emerald-400" /> Copiado</>
            ) : (
              <><Copy size={12} /> Copiar</>
            )}
          </button>
        </div>
        <div className="text-[11px]">
           <SyntaxHighlighter
             children={String(children).replace(/\n$/, '')}
             style={vscDarkPlus}
             language={match[1]}
             PreTag="div"
             customStyle={{ margin: 0, background: 'transparent', padding: '12px' }}
             {...props}
           />
        </div>
      </div>
    );
  }
  
  // For un-language-tagged blocks or inline code, fallback
  if (!inline) {
    return (
      <div className="my-3 rounded-xl overflow-hidden border border-zinc-700/50 bg-[#1e1f20] shadow-lg">
        <div className="flex items-center justify-between px-3 py-2 bg-[#2d2e30] border-b border-zinc-700/50">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-zinc-300 tracking-wider uppercase">
            <FolderCode size={14} className="text-pink-400" />
            <span>Texto / Script</span>
          </div>
          <button 
            onClick={handleCopy}
            className="p-1.5 rounded-md hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors flex items-center gap-1 text-[10px]"
          >
            {copied ? (
              <><Check size={12} className="text-emerald-400" /> Copiado</>
            ) : (
              <><Copy size={12} /> Copiar</>
            )}
          </button>
        </div>
        <pre className="p-3 overflow-x-auto text-[11px] text-zinc-300 font-mono" {...props}>
          {children}
        </pre>
      </div>
    );
  }

  return (
    <code className="bg-zinc-800 text-pink-300 px-1 py-0.5 rounded text-[11px]" {...props}>
      {children}
    </code>
  );
};

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <ReactMarkdown 
      components={{ 
        code: CodeBlock,
        p: ({node, ...props}) => <p className="mb-2 last:mb-0" {...props} />,
        a: ({node, ...props}) => <a className="text-blue-400 hover:underline" {...props} />,
        ul: ({node, ...props}) => <ul className="list-disc pl-4 mb-2" {...props} />,
        ol: ({node, ...props}) => <ol className="list-decimal pl-4 mb-2" {...props} />,
        li: ({node, ...props}) => <li className="mb-1" {...props} />,
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
