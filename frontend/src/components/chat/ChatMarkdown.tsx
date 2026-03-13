import { memo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface ChatMarkdownProps {
  content: string;
}

export const ChatMarkdown = memo(function ChatMarkdown({ content }: ChatMarkdownProps) {
  return (
    <div className="chat-md prose prose-sm max-w-none text-foreground dark:prose-invert [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_pre_code]:rounded-none [&_pre_code]:border-0 [&_pre_code]:bg-transparent [&_pre_code]:p-0">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          strong: ({ children }) => (
            <strong className="font-semibold text-blue-700/80 dark:text-blue-300/80">{children}</strong>
          ),
          h2: ({ children }) => (
            <h2 className="mb-2 mt-5 text-[15px] font-semibold tracking-[-0.01em] text-teal-700/90 dark:text-teal-300/90">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="mb-1.5 mt-4 text-[14px] font-semibold text-violet-700/80 dark:text-violet-300/80">{children}</h3>
          ),
          a: ({ children, href }) => (
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-600/90 underline decoration-blue-400/30 hover:decoration-blue-600 dark:text-blue-400/90 dark:decoration-blue-500/30 dark:hover:decoration-blue-400">{children}</a>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-3 border-l-2 border-teal-400/40 pl-3 text-foreground/70 dark:border-teal-500/30">{children}</blockquote>
          ),
          ul: ({ children }) => (
            <ul className="my-2.5 space-y-1 pl-5">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="my-2.5 space-y-1 pl-5">{children}</ol>
          ),
          li: ({ children }) => (
            <li className="leading-5 marker:text-violet-400/60 dark:marker:text-violet-400/40">{children}</li>
          ),
          p: ({ children }) => (
            <p className="my-2 leading-5 text-foreground/90">{children}</p>
          ),
          table: ({ children }) => (
            <div className="my-3 overflow-x-auto rounded-xl border border-teal-200/35 bg-teal-50/20 dark:border-teal-500/10 dark:bg-teal-950/10">
              <table className="min-w-full text-[12px]">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-teal-100/30 dark:bg-teal-900/15">{children}</thead>
          ),
          th: ({ children }) => (
            <th className="whitespace-nowrap px-3 py-2 text-left font-medium text-teal-700/60 dark:text-teal-300/50">{children}</th>
          ),
          td: ({ children }) => (
            <td className="whitespace-nowrap border-t border-teal-200/25 px-3 py-2 dark:border-teal-500/8">{children}</td>
          ),
          code: ({ children, className }) => {
            const isBlock = className?.includes('language-');
            if (isBlock) {
              return (
                <code className={`${className} text-[12px]`}>{children}</code>
              );
            }
            return (
              <code className="rounded-md bg-violet-100/35 px-1.5 py-0.5 text-[12px] font-mono text-violet-700/80 dark:bg-violet-800/15 dark:text-violet-300/80">
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre className="my-3 overflow-x-auto rounded-xl border border-blue-200/30 bg-blue-50/15 p-3 text-[12px] leading-6 dark:border-blue-500/8 dark:bg-blue-950/10">
              {children}
            </pre>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});
