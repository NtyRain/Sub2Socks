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
 * 风险 → 背景色 + 字体色
 * 绿色表示安全，橙色表示中等风险，红色表示高风险
 */
const riskStyleMap: Record<string, string> = {
  "Very Low": "bg-green-600",
  Low: "bg-green-500",
  Medium: "bg-yellow-400",
  Elevated: "bg-orange-400",
  High: "bg-red-500",
  "High Risk": "bg-red-600",
  "Very High": "bg-red-700",
  DoS: "bg-red-800",
  Suspicious: "bg-orange-500",
  Risky: "bg-red-400",
};

const ipTypeTagStyle = (ipType: string) => {
  if (ipType === "原生IP") return "bg-green-100 text-green-800";
  if (ipType === "广播IP") return "bg-orange-100 text-orange-800";
  return "bg-gray-100 text-gray-800";
};

const riskTagStyle = (risk: string) => {
  const color = riskStyleMap[risk];
  if (!color) return "bg-gray-100 text-gray-800";
  if (color.includes("green")) return `${color} text-white`;
  if (color.includes("yellow")) return `${color} text-yellow-800`;
  if (color.includes("orange")) return `${color} text-white`;
  if (color.includes("red")) return `${color} text-white`;
  return `${color} text-gray-800`;
};

export function NodeTable({
  data,
  editingIdx,
  editingValue,
  onRemarkClick,
  onRemarkChange,
  onRemarkKeyDown,
  setEditingIdx,
  onRemarkBlur,
}: NodeTableProps) {
  const [copyStates, setCopyStates] = useState<Record<number, boolean>>({});

  const handleCopyProxy = async (port: number, idx: number) => {
    const proxyUrl = `socks5://127.0.0.1:${port}`;

    try {
      await navigator.clipboard.writeText(proxyUrl);
      setCopyStates((prev) => ({ ...prev, [idx]: true }));
      setTimeout(() => {
        setCopyStates((prev) => ({ ...prev, [idx]: false }));
      }, 2000);
    } catch (error) {
      console.error("复制失败:", error);
    }
  };
  return (
    <div className="w-full rounded-md border border-slate-200 shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="bg-slate-100 h-10">
            <TableHead className="font-semibold text-slate-800 px-3 py-1 text-sm w-[120px]">
              名字
            </TableHead>
            <TableHead className="font-semibold text-slate-800 px-3 py-1 text-sm w-[140px] max-w-[140px]">
              位置
            </TableHead>
            <TableHead className="font-semibold text-slate-800 px-3 py-1 text-sm w-[120px]">
              IP地址
            </TableHead>
            <TableHead className="font-semibold text-slate-800 px-3 py-1 text-sm w-[90px]">
              IP类型
            </TableHead>
            <TableHead className="font-semibold text-slate-800 px-3 py-1 text-sm w-[80px]">
              本地端口
            </TableHead>
            <TableHead className="font-semibold text-slate-800 px-3 py-1 text-sm w-[100px]">
              风险值
            </TableHead>
            <TableHead className="font-semibold text-slate-800 px-3 py-1 text-sm w-[90px]">
              延迟(ms)
            </TableHead>
            <TableHead className="font-semibold text-slate-800 px-3 py-1 text-sm min-w-[200px] max-w-[320px]">
              备注
            </TableHead>
            <TableHead className="font-semibold text-slate-800 px-3 py-1 text-sm w-[100px]">
              操作
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {data.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={9}
                className="text-center text-slate-500 py-6 text-sm"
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
                    "h-10 align-middle border-b border-slate-200 text-sm",
                    idx % 2 === 0 ? "bg-white" : "bg-slate-50"
                  )}
                >
                  <TableCell className="px-3 py-1">
                    {item.name || "-"}
                  </TableCell>
                  <TableCell className="px-3 py-1 max-w-[140px] overflow-hidden">
                    <div className="truncate" title={item.location || "-"}>
                      {item.location || "-"}
                    </div>
                  </TableCell>
                  <TableCell className="px-3 py-1">{item.ip || "-"}</TableCell>
                  <TableCell className="px-3 py-1">
                    {item.ipType ? (
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${ipTypeTagStyle(
                          item.ipType
                        )}`}
                      >
                        {item.ipType}
                      </span>
                    ) : (
                      "-"
                    )}
                  </TableCell>
                  <TableCell className="px-3 py-1">
                    {item.port || "-"}
                  </TableCell>
                  <TableCell className="px-3 py-1">
                    {item.risk ? (
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${riskTagStyle(
                          item.risk
                        )}`}
                      >
                        {riskMap[item.risk as keyof typeof riskMap] ||
                          item.risk}
                      </span>
                    ) : (
                      "-"
                    )}
                  </TableCell>
                  <TableCell className="px-3 py-1">
                    {item.latency !== undefined && item.latency !== null
                      ? `${item.latency}ms`
                      : "-"}
                  </TableCell>
                  <TableCell className="min-w-[200px] max-w-[320px] px-3 py-1">
                    {editingIdx === idx ? (
                      <Input
                        autoFocus
                        value={editingValue}
                        onChange={onRemarkChange}
                        onKeyDown={(e) => onRemarkKeyDown(e, idx)}
                        onBlur={() => onRemarkBlur && onRemarkBlur(idx)}
                        className="h-7 text-sm px-2"
                      />
                    ) : (
                      <span
                        className="cursor-pointer"
                        onClick={() => onRemarkClick(idx)}
                      >
                        {item.remark || (
                          <span className="text-slate-400 italic">
                            点击填写备注
                          </span>
                        )}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="px-3 py-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={() => handleCopyProxy(item.port, idx)}
                    >
                      {copyStates[idx] ? "已复制" : "复制代理地址"}
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
