import type { PipelineProgressEvent, PipelineStageStatus } from './types';

const PHASES = [
  { title: 'Analiza', from: 1, to: 2 },
  { title: 'Plan', from: 3, to: 6 },
  { title: 'Generacja', from: 7, to: 8 },
  { title: 'Weryfikacja', from: 9, to: 15 },
  { title: 'Wynik', from: 16, to: 16 },
] as const;

/** A skipped stage is not a completed stage; a prepared result is not a commit. */
export function summarizePipelineProgress(event: PipelineProgressEvent) {
  const phases = PHASES.map((phase) => {
    const stages = event.stages.filter((s) => s.stage >= phase.from && s.stage <= phase.to);
    const statuses = stages.map((s) => s.status);
    let status: PipelineStageStatus = 'pending';
    if (statuses.includes('failed')) status = 'failed';
    else if (statuses.includes('cancelled')) status = 'cancelled';
    else if (statuses.includes('running')) status = 'running';
    else if (stages.length === phase.to - phase.from + 1 && statuses.every((s) => s === 'completed' || s === 'skipped')) {
      status = statuses.includes('completed') ? 'completed' : 'skipped';
    } else if (statuses.includes('completed') || statuses.includes('skipped')) status = 'running';
    return { ...phase, status };
  });
  return {
    phases,
    completed: event.stages.filter((s) => s.status === 'completed').length,
    skipped: event.stages.filter((s) => s.status === 'skipped').length,
    percent: Number.isFinite(event.percent) ? Math.min(100, Math.max(0, event.percent)) : 0,
  };
}
