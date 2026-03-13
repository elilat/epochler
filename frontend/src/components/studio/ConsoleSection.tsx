import { useExperiments } from '@/stores/experiments';

export function ConsoleSection() {
  const trainingOutput = useExperiments((s) => s.trainingOutput);

  if (trainingOutput.length === 0) {
    return (
      <p className="px-1 py-2 text-center text-[12px] leading-6 text-muted-foreground/65">
        Runtime output will appear here when a phase is running.
      </p>
    );
  }

  return (
    <div className="rounded-[10px] border border-border/60 bg-black">
      <div className="max-h-[600px] overflow-auto">
        <pre className="px-4 py-3.5 text-[11px] font-mono leading-6 text-white whitespace-pre-wrap">
          {trainingOutput.slice(-2000).join('').split('\n').reverse().map((line, i) => {
            const isError = /error|exception|traceback|failed/i.test(line);
            const isSuccess = /success|completed|done|saved/i.test(line);
            const isMetric = /accuracy|loss|epoch|step/i.test(line);
            const cls = isError
              ? 'text-red-400'
              : isSuccess
                ? 'text-emerald-400'
                : isMetric
                  ? 'text-cyan-300'
                  : 'text-white/90';
            return <span key={i} className={cls}>{line}{'\n'}</span>;
          })}
        </pre>
      </div>
    </div>
  );
}
