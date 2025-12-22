import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { IRenderProxy } from "../page";
import { riskMap } from "../config";
import { cn } from "@/lib/utils";

interface NodeTableProps {
  data: IRenderProxy[];
  editingIdx: number | null;
  editingValue: string;
  onRemarkClick: (idx: number) => void;
  onRemarkChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemarkKeyDown: (
    e: React.KeyboardEvent<HTMLInputElement>,
    idx: number
  ) => void;
  setEditingIdx: (idx: number | null) => void;
  onRemarkBlur?: (idx: number) => void;
}

/**
 * 风险 → 背景色 + 字体色 (iOS 风格：柔和背景 + 深色文字)
 */
const riskStyleMap: Record<string, string> = {
  "Very Low": "bg-green-100 text-green-700 border border-green-200",
  Low: "bg-green-100 text-green-700 border border-green-200",
  Medium: "bg-yellow-100 text-yellow-700 border border-yellow-200",
  Elevated: "bg-orange-100 text-orange-700 border border-orange-200",
  High: "bg-red-100 text-red-700 border border-red-200",
  "High Risk": "bg-red-100 text-red-700 border border-red-200",
  "Very High": "bg-red-100 text-red-700 border border-red-200",
  DoS: "bg-red-100 text-red-700 border border-red-200",
  Suspicious: "bg-orange-100 text-orange-700 border border-orange-200",
  Risky: "bg-red-100 text-red-700 border border-red-200",
};

const ipTypeTagStyle = (ipType: string) => {
  if (ipType === "原生IP")
    return "bg-blue-100 text-blue-700 border border-blue-200";
  if (ipType === "广播IP")
    return "bg-purple-100 text-purple-700 border border-purple-200";
  return "bg-slate-100 text-slate-700 border border-slate-200";
};

const riskTagStyle = (risk: string) => {
  const style = riskStyleMap[risk];
  return style || "bg-slate-100 text-slate-700 border border-slate-200";
};

export function NodeTable({
  data,
  editingIdx,
  editingValue,
  onRemarkClick,
  onRemarkChange,
  onRemarkKeyDown,
  onRemarkBlur,
}: NodeTableProps) {
  const [copyStates, setCopyStates] = useState<Record<string, boolean>>({});

  const handleCopySocksProxy = async (port: number, idx: number) => {
    const proxyUrl = `socks5://127.0.0.1:${port}`;

    try {
      await navigator.clipboard.writeText(proxyUrl);
      setCopyStates((prev) => ({ ...prev, [`${idx}-socks`]: true }));
      setTimeout(() => {
        setCopyStates((prev) => ({ ...prev, [`${idx}-socks`]: false }));
      }, 2000);
    } catch (error) {
      console.error("复制失败:", error);
    }
  };

  const handleCopyHttpProxy = async (port: number, idx: number) => {
    const proxyUrl = `http://127.0.0.1:${port}`;

    try {
      await navigator.clipboard.writeText(proxyUrl);
      setCopyStates((prev) => ({ ...prev, [`${idx}-http`]: true }));
      setTimeout(() => {
        setCopyStates((prev) => ({ ...prev, [`${idx}-http`]: false }));
      }, 2000);
    } catch (error) {
      console.error("复制失败:", error);
    }
  };
  return (
    <TooltipProvider>
      <div className="w-full relative max-h-[calc(100vh-260px)] overflow-auto rounded-xl border border-black/5 bg-white/50">
        <Table>
          <TableHeader className="sticky top-0 z-20 bg-white/90 backdrop-blur-md shadow-sm">
            <TableRow className="h-11 border-b border-black/5 hover:bg-transparent">
              <TableHead className="font-semibold text-slate-900 px-4 py-2 text-sm w-[150px]">
                名字
              </TableHead>
              {/* <TableHead className="font-semibold text-slate-900 px-4 py-2 text-sm w-[140px] max-w-[140px]">
              位置
            </TableHead> */}
              <TableHead className="font-semibold text-slate-900 px-4 py-2 text-sm w-[130px]">
                IP地址
              </TableHead>
              <TableHead className="font-semibold text-slate-900 px-4 py-2 text-sm w-[90px]">
                IP类型
              </TableHead>
              <TableHead className="font-semibold text-slate-900 px-4 py-2 text-sm w-[100px]">
                风险值
              </TableHead>
              <TableHead className="font-semibold text-slate-900 px-4 py-2 text-sm w-[90px]">
                延迟(ms)
              </TableHead>
              <TableHead className="font-semibold text-slate-900 px-4 py-2 text-sm w-[90px]">
                本地端口
              </TableHead>
              <TableHead className="font-semibold text-slate-900 px-4 py-2 text-sm min-w-[200px] max-w-[320px]">
                备注
              </TableHead>
              <TableHead className="font-semibold text-slate-900 px-4 py-2 pr-8 text-sm w-[200px]">
                操作
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {data.length === 0 ? (
              <TableRow className="border-b border-black/5 hover:bg-transparent">
                <TableCell
                  colSpan={9}
                  className="text-center text-slate-500 py-12 text-sm"
                >
                  暂无数据
                </TableCell>
              </TableRow>
            ) : (
              data.map((item, idx) => {
                return (
                  <TableRow
                    key={idx}
                    className={cn(
                      "h-12 align-middle border-b border-black/5 text-sm transition-colors hover:bg-black/[0.02]",
                      idx % 2 === 0 ? "bg-transparent" : "bg-black/[0.01]"
                    )}
                  >
                    <TableCell className="px-4 py-2 font-medium text-slate-700 max-w-[150px]">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="truncate cursor-default">
                            {item.name || "-"}
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{item.name}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                    {/* <TableCell className="px-4 py-2 max-w-[140px] overflow-hidden text-slate-600">
                    <div className="truncate" title={item.location || "-"}>
                      {item.location || "-"}
                    </div>
                  </TableCell> */}
                    <TableCell className="px-4 py-2 text-slate-600 font-mono text-xs">
                      {item.ip || "-"}
                    </TableCell>
                    <TableCell className="px-4 py-2">
                      {item.ipType ? (
                        <span
                          className={`inline-block rounded-md px-2.5 py-1 text-xs font-medium ${ipTypeTagStyle(
                            item.ipType
                          )}`}
                        >
                          {item.ipType}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </TableCell>

                    <TableCell className="px-4 py-2">
                      {item.risk ? (
                        <span
                          className={`inline-block rounded-md px-2.5 py-1 text-xs font-medium ${riskTagStyle(
                            item.risk
                          )}`}
                        >
                          {riskMap[item.risk as keyof typeof riskMap] ||
                            item.risk}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-2">
                      {item.latency !== undefined && item.latency !== null ? (
                        <span
                          className={`font-mono ${
                            item.latency < 200
                              ? "text-green-600"
                              : item.latency < 500
                              ? "text-yellow-600"
                              : "text-red-600"
                          }`}
                        >
                          {item.latency}ms
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-2 text-slate-600 font-mono text-xs">
                      {item.port || "-"}
                    </TableCell>
                    <TableCell className="min-w-[200px] max-w-[320px] px-4 py-2 text-slate-600">
                      {editingIdx === idx ? (
                        <Input
                          autoFocus
                          value={editingValue}
                          onChange={onRemarkChange}
                          onKeyDown={(e) => onRemarkKeyDown(e, idx)}
                          onBlur={() => onRemarkBlur && onRemarkBlur(idx)}
                          className="glass-input h-8 text-sm px-3 rounded-lg"
                        />
                      ) : (
                        <div
                          className="cursor-pointer hover:text-blue-600 transition-colors flex items-center gap-1 group"
                          onClick={() => onRemarkClick(idx)}
                        >
                          {item.remark ? (
                            <span>{item.remark}</span>
                          ) : (
                            <span className="text-slate-400/70 italic text-xs group-hover:text-blue-400">
                              添加备注...
                            </span>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-2 pr-8">
                      <div className="flex gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          className="h-7 px-3 text-xs bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 shadow-sm transition-all active:scale-95"
                          onClick={() => handleCopySocksProxy(item.port, idx)}
                        >
                          {copyStates[`${idx}-socks`] ? "已复制" : "SOCKS5"}
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="h-7 px-3 text-xs bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 shadow-sm transition-all active:scale-95"
                          onClick={() => handleCopyHttpProxy(item.port, idx)}
                        >
                          {copyStates[`${idx}-http`] ? "已复制" : "HTTP"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </TooltipProvider>
  );
}
