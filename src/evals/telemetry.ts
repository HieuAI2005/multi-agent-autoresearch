export interface PhaseTelemetry {
  phase: string;
  startedAt: string;
  completedAt?: string;
  durationMs?: number;
  status: "pending" | "running" | "completed" | "failed";
  metadata?: Record<string, unknown>;
}

export interface PipelineTelemetry {
  startedAt: string;
  completedAt?: string;
  totalDurationMs?: number;
  phases: PhaseTelemetry[];
}

export function startPhase(
  phases: PhaseTelemetry[],
  phase: string,
  metadata?: Record<string, unknown>,
): PhaseTelemetry {
  const entry: PhaseTelemetry = {
    phase,
    startedAt: new Date().toISOString(),
    status: "running",
    metadata,
  };
  phases.push(entry);
  return entry;
}

export function completePhase(
  phases: PhaseTelemetry[],
  phase: string,
  status: "completed" | "failed",
  metadata?: Record<string, unknown>,
): void {
  const entry = [...phases].reverse().find((item) => item.phase === phase && item.status === "running");
  if (!entry) return;

  const completedAt = new Date().toISOString();
  entry.completedAt = completedAt;
  entry.status = status;
  entry.durationMs = new Date(completedAt).getTime() - new Date(entry.startedAt).getTime();
  entry.metadata = {
    ...(entry.metadata ?? {}),
    ...(metadata ?? {}),
  };
}
