import React from "react";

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
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      {/* 总节点 */}
      <div className="rounded-xl shadow-sm border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-slate-600 text-sm font-medium">总节点</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {total}
            </div>
          </div>
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
            <span className="text-blue-600 text-lg">📦</span>
          </div>
        </div>
      </div>

      {/* 运行中节点 */}
      <div className="rounded-xl shadow-sm border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-slate-600 text-sm font-medium">运行中</div>
            <div className="text-2xl font-bold text-green-600 mt-1">
              {running}
            </div>
          </div>
          <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
            <span className="text-green-600 text-lg">🟢</span>
          </div>
        </div>
      </div>

      {/* 快速节点 */}
      <div className="rounded-xl shadow-sm border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-slate-600 text-sm font-medium">快速节点</div>
            <div className="text-2xl font-bold text-purple-600 mt-1">
              {fastNodes}
            </div>
            <div className="text-xs text-slate-500 mt-1">延迟 &lt; 200ms</div>
          </div>
          <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
            <span className="text-purple-600 text-lg">⚡</span>
          </div>
        </div>
      </div>

      {/* 平均延迟 */}
      <div className="rounded-xl shadow-sm border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-slate-600 text-sm font-medium">平均延迟</div>
            <div className="text-2xl font-bold text-orange-600 mt-1">
              {avgLatency ? `${avgLatency}ms` : "--"}
            </div>
          </div>
          <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
            <span className="text-orange-600 text-lg">📊</span>
          </div>
        </div>
      </div>
    </div>
  );
}
