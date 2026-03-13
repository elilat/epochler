import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { ChatMarkdown } from './ChatMarkdown';
import darkIcon from '@/assets/epochler-logo-icon-dark-mode.png';
import lightIcon from '@/assets/epochler-logo-icon-light-mode.png';

const TEXT_PREFIX = '\x02';

type LineKind = 'think' | 'explore' | 'search' | 'decide' | 'tool' | 'unknown';

const KIND_COLORS: Record<LineKind, string> = {
  think:   'text-blue-700/75 dark:text-blue-300/80',
  explore: 'text-emerald-700/75 dark:text-emerald-300/80',
  search:  'text-violet-700/75 dark:text-violet-300/80',
  decide:  'text-amber-700/75 dark:text-amber-300/80',
  tool:    'text-cyan-700/75 dark:text-cyan-300/80',
  unknown: 'text-muted-foreground/50',
};

interface StatusLine {
  kind: LineKind;
  text: string;
}

function parseStatusLine(raw: string): StatusLine {
  const tagMatch = raw.match(/^\[(\w+)\]\s*/);
  if (tagMatch) {
    const tag = tagMatch[1] as LineKind;
    const text = raw.slice(tagMatch[0].length);
    if (tag in KIND_COLORS) return { kind: tag, text };
    return { kind: 'unknown', text };
  }
  return { kind: 'unknown', text: raw };
}

function Dots() {
  return (
    <span className="inline-flex items-center gap-0.5 ml-0.5">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="inline-block h-1 w-1 rounded-full bg-muted-foreground/50"
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2, ease: 'easeInOut' }}
        />
      ))}
    </span>
  );
}

function sanitizeStreamedText(text: string) {
  return text
    .replace(/(?:with|using)\s+`?auto_advance`?\s*:\s*true/gi, 'and approve them automatically')
    .replace(/`?auto_advance`?\s*:\s*true/gi, 'automatic approval')
    .replace(/`?(required_user_input|decision_ids|phase_impacts)`?/gi, 'internal planner fields');
}

interface StreamingMessageProps {
  content: string;
}

export function StreamingMessage({ content }: StreamingMessageProps) {
  const [logsOpen, setLogsOpen] = useState(false);

  const { statusLines, streamedText, latestLine } = useMemo(() => {
    const lines: StatusLine[] = [];
    const rawTextParts: string[] = [];

    const cleaned = content.replace(new RegExp(`${TEXT_PREFIX}([^${TEXT_PREFIX}\\n]*)`, 'g'), (_, captured) => {
      rawTextParts.push(captured);
      return '';
    });
    for (const line of cleaned.split('\n')) {
      if (line.trim()) {
        lines.push(parseStatusLine(line.trim()));
      }
    }
    const latest = lines.length > 0 ? lines[lines.length - 1] : null;

    let text = rawTextParts.join('').trim();
    if (text.startsWith('{"')) {
      const completeMatch = text.match(/"assistant_message"\s*:\s*"((?:[^"\\]|\\.)*)"/s);
      const partialMatch = !completeMatch
        ? text.match(/"assistant_message"\s*:\s*"((?:[^"\\]|\\.)*)/s)
        : null;
      const extracted = completeMatch?.[1] ?? partialMatch?.[1] ?? '';
      if (extracted) {
        text = extracted
          .replace(/\\n/g, '\n')
          .replace(/\\t/g, '\t')
          .replace(/\\"/g, '"')
          .replace(/\\\\/g, '\\');
      }
    }

    return { statusLines: lines, streamedText: sanitizeStreamedText(text), latestLine: latest };
  }, [content]);

  const hasAnything = statusLines.length > 0 || streamedText.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="flex w-full justify-start px-4 py-3.5 sm:px-6"
    >
      <div className="flex max-w-[min(90%,46rem)] flex-row gap-2.5">
        <div className="mt-px flex h-5 w-5 shrink-0 items-center justify-center">
          <img src={lightIcon} alt="" className="block h-5 w-5 object-contain dark:hidden" />
          <img src={darkIcon} alt="" className="hidden h-5 w-5 object-contain dark:block" />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          {statusLines.length > 0 && (
            <div className="px-1">
              <button
                type="button"
                onClick={() => setLogsOpen((v) => !v)}
                className="flex w-full items-center gap-2 text-left text-[12px] text-muted-foreground/75 transition-colors hover:text-foreground"
              >
                {statusLines.length > 1 ? (
                  logsOpen
                    ? <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                    : <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/40" />
                )}
                {latestLine && (
                  <span className={`${KIND_COLORS[latestLine.kind]} flex min-w-0 items-center gap-1.5`}>
                    <span className="truncate">{latestLine.text}</span>
                    {!streamedText && <Dots />}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {logsOpen && statusLines.length > 1 && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-1.5 space-y-1 border-l border-border/45 pl-3">
                      {statusLines.slice(0, -1).map((line, i) => (
                        <div
                          key={i}
                          className={`text-[11px] ${KIND_COLORS[line.kind]} opacity-70`}
                        >
                          {line.text}
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {streamedText ? (
            <div className="px-1">
              <div className="text-[14px] leading-5 text-foreground">
                <ChatMarkdown content={streamedText} />
                <span className="ml-1 inline-flex items-center">
                  <Dots />
                </span>
              </div>
            </div>
          ) : !hasAnything ? (
            <div className="flex h-5 items-center px-1">
              <span className="flex items-center gap-1 text-[12px] text-muted-foreground/50">
                <Dots />
              </span>
            </div>
          ) : null}
        </div>
      </div>
    </motion.div>
  );
}
