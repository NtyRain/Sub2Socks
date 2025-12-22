import { Activity, Gauge, Zap, Boxes } from "lucide-react";

export function StatsCards({ data }: { data: any[] }) {
  // 统计逻辑
  const total = data?.length;
  const running = data.filter((item) => item.ip).length;
  const avgLatency =
    data.filter((item) => item.latency && item.latency > 0).length > 0
      ? Math.round(
          data
            .filter((item) => item.latency && item.latency > 0)
            .map((item) => item.latency || 0)
            .reduce((a, b) => a + b, 0) /
            data.filter((item) => item.latency && item.latency > 0).length
        )
      : null;

  const fastNodes = data.filter(
    (item) => item.latency && item.latency < 200
  ).length;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
      <div className="relative overflow-hidden rounded-xl border bg-card p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-medium text-muted-foreground">
              总节点
            </div>
            <div className="mt-1 text-3xl font-semibold tracking-tight text-foreground">
              {total}
            </div>
          </div>
          <div className="flex size-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600 backdrop-blur-sm">
            <Boxes className="size-5" />
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-blue-500/5 to-transparent" />
      </div>

      <div className="relative overflow-hidden rounded-xl border bg-card p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-medium text-muted-foreground">
              运行中
            </div>
            <div className="mt-1 text-3xl font-semibold tracking-tight text-emerald-700">
              {running}
            </div>
          </div>
          <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 backdrop-blur-sm">
            <Activity className="size-5" />
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-emerald-500/5 to-transparent" />
      </div>

      <div className="relative overflow-hidden rounded-xl border bg-card p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-medium text-muted-foreground">
              快速节点
            </div>
            <div className="mt-1 text-3xl font-semibold tracking-tight text-violet-700">
              {fastNodes}
            </div>
            <div className="mt-1 text-xs text-slate-500">延迟 &lt; 200ms</div>
          </div>
          <div className="flex size-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-600 backdrop-blur-sm">
            <Zap className="size-5" />
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-violet-500/5 to-transparent" />
      </div>

      <div className="relative overflow-hidden rounded-xl border bg-card p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-medium text-muted-foreground">
              平均延迟
            </div>
            <div className="mt-1 text-3xl font-semibold tracking-tight text-amber-700">
              {avgLatency ? `${avgLatency}ms` : "--"}
            </div>
          </div>
          <div className="flex size-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 backdrop-blur-sm">
            <Gauge className="size-5" />
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-amber-500/5 to-transparent" />
      </div>
    </div>
  );
}
