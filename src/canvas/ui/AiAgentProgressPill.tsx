import { useEffect, useRef, useState } from 'react';
import type { ThemeMode } from '../core/types';
import type { PipelineProgressEvent } from '../ai/pipeline/types';
import { summarizePipelineProgress } from '../ai/pipeline/progressPresentation';

interface AiAgentProgressPillProps {
  progress: PipelineProgressEvent | null;
  theme: ThemeMode;
  onCancel: () => void;
}

export function AiAgentProgressPill({
  progress,
  theme,
  onCancel,
}: AiAgentProgressPillProps) {
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const snapshotRef = useRef<{ sig: string; at: number }>({
    sig: '',
    at: Date.now(),
  });

  const progressSig = progress
    ? `${progress.runId}:${progress.currentStage}:${progress.elapsedMs}:${progress.percent}`
    : '';

  useEffect(() => {
    if (!progressSig) return;
    const now = Date.now();
    if (snapshotRef.current.sig !== progressSig) {
      snapshotRef.current = { sig: progressSig, at: now };
      setNowTick(now);
    }
    const id = window.setInterval(() => {
      setNowTick(Date.now());
    }, 250);
    return () => window.clearInterval(id);
  }, [progressSig]);

  if (!progress) return null;

  const isDark = theme === 'dark';
  const liveDelta =
    snapshotRef.current.sig === progressSig ? Math.max(0, nowTick - snapshotRef.current.at) : 0;
  const liveElapsedMs = progress.elapsedMs + liveDelta;
  const elapsedSec = (liveElapsedMs / 1000).toFixed(1);
  const { phases, completed, skipped, percent } = summarizePipelineProgress(progress);
  const subtitleText = progress.detail
    ? progress.detail
    : progress.currentStage === 3 && liveDelta >= 7500
      ? 'Oczekiwanie na odpowiedź modelu AI... (możesz w dowolnej chwili kliknąć Anuluj)'
      : 'Przygotowywanie wyniku poza aktywnym płótnem';

  return (
    <div className="studio-ai-progress pointer-events-none fixed bottom-20 left-1/2 z-40 -translate-x-1/2">
      <div
        className={`pointer-events-auto flex w-[460px] max-w-[92vw] flex-col gap-2 rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur-md transition-all ${
          isDark
            ? 'border-indigo-500/40 bg-slate-900/95 text-slate-100'
            : 'border-indigo-200 bg-white/95 text-slate-800'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-indigo-500" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-bold">
                {progress.stageTitle}
              </div>
              <div className="text-[10px] opacity-65">
                {subtitleText}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                isDark ? 'bg-indigo-500/20 text-indigo-300' : 'bg-indigo-50 text-indigo-700'
              }`}
            >
              {progress.currentStage}/16 · {elapsedSec}s
            </span>
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg bg-rose-500/15 px-2.5 py-1 text-[10px] font-bold text-rose-500 transition hover:bg-rose-500 hover:text-white"
            >
              Anuluj
            </button>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-1" role="group" aria-label="Fazy potoku AI">
          {phases.map((phase) => {
            let colorCls = isDark ? 'bg-slate-700' : 'bg-slate-200';
            if (phase.status === 'completed') colorCls = 'bg-emerald-500';
            else if (phase.status === 'skipped') colorCls = 'bg-sky-400/80';
            else if (phase.status === 'running') colorCls = 'bg-indigo-500 animate-pulse';
            else if (phase.status === 'failed' || phase.status === 'cancelled') colorCls = 'bg-rose-500';
            const statusLabel = { completed: 'ukończona', skipped: 'pominięta', running: 'w toku', failed: 'błąd', cancelled: 'anulowana', pending: 'oczekuje' }[phase.status];
            return <div key={phase.title} title={`${phase.title}: ${statusLabel}`}>
              <div className={`h-1.5 rounded-full ${colorCls}`} />
              <div className="mt-1 truncate text-center text-[10px] opacity-80">{phase.title}</div>
            </div>;
          })}
        </div>
        <div className="flex items-center justify-between text-[10px] opacity-70">
          <span>
            Ukończono: {completed} / {progress.totalStages} · Pominięto: {skipped}
          </span>
          <span className="font-semibold text-indigo-500">{percent}%</span>
        </div>
      </div>
    </div>
  );
}
