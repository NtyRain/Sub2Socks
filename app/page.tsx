"use client";
import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatsCards } from "@/app/components/StatsCards";
import { NodeTable } from "@/app/components/NodeTable";

export interface IRenderProxy {
  account: string;
  ip: string;
  ipType: string;
  location: string;
  name: string;
  port: number;
  remark: string;
  risk: string;
  latency?: number | null;
}

export default () => {
  const [data, setData] = useState<IRenderProxy[]>([]);
  const [dockerInstalled, setDockerInstalled] = useState(false);
  const [dockerDaemonRunning, setDockerDaemonRunning] = useState(false);
  const [containerRunning, setContainerRunning] = useState(false);

  const getDockerStatus = async () => {
    setLoading("dockerStatus", true);
    try {
      const res = await fetch("/api/docker/status");
      const result = await res.json();
      if (result.success && result.data) {
        setDockerInstalled(result.data.dockerInstalled);
        setDockerDaemonRunning(result.data.dockerDaemonRunning);
        setContainerRunning(result.data.containerRunning);
      }
    } catch {
      console.error("获取Docker状态失败");
    } finally {
      setLoading("dockerStatus", false);
    }
  };

  useEffect(() => {
    getDockerStatus();
  }, []);

  // 记录当前正在编辑的行索引
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState("");

  const handleRemarkClick = (idx: number) => {
    setEditingIdx(idx);
    setEditingValue(data[idx].remark);
  };

  const handleRemarkChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditingValue(e.target.value);
  };

  // 保存备注到后端
  const handleRemarkSave = async (idx: number) => {
    const node = data[idx];
    const trimmedValue = editingValue.trim();

    // 如果备注为空且原来也为空，直接退出编辑模式
    if (!trimmedValue && !node.remark) {
      setEditingIdx(null);
      return;
    }

    // 如果备注没有变化，直接退出编辑模式
    if (trimmedValue === node.remark) {
      setEditingIdx(null);
      return;
    }

    setLoading("refresh", true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/proxy/remark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ port: node.port, remark: trimmedValue }),
      });
      const result = await res.json();
      if (result.success) {
        setSuccess(result.message || "备注已保存");
        fetchList();
      } else {
        setError(result.error || "备注保存失败");
      }
    } catch {
      setError("网络错误");
    } finally {
      setEditingIdx(null);
      setLoading("refresh", false);
    }
  };

  const handleRemarkKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    idx: number
  ) => {
    if (e.key === "Enter") {
      handleRemarkSave(idx);
    }
  };

  const [inputValue, setInputValue] = useState("");
  const [configText, setConfigText] = useState("");
  const [loadingStates, setLoadingStates] = useState({
    import: false,
    importText: false,
    deploy: false,
    stop: false,
    remove: false,
    refresh: false,
    updateIpInfo: false,
    ping: false,
    dockerStatus: false,
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const setLoading = (key: keyof typeof loadingStates, value: boolean) => {
    setLoadingStates((prev) => ({ ...prev, [key]: value }));
  };

  const isAnyLoading = Object.values(loadingStates).some(Boolean);

  function isValidUrl(url: string) {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
    setError("");
  };

  const handleConfigTextChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    setConfigText(e.target.value);
    setError("");
  };

  const handleSubmit = async () => {
    if (!isValidUrl(inputValue)) return;

    setLoading("import", true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: inputValue }),
      });
      const result = await res.json();
      if (!result.success) {
        setError(result.message || "导入失败");
      } else {
        setSuccess("导入成功");
        setInputValue("");
        fetchList();
      }
    } catch {
      setError("网络错误");
    } finally {
      setLoading("import", false);
    }
  };

  const handleSubmitText = async () => {
    const text = configText.trim();
    if (!text) return;
    setLoading("importText", true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
      });
      const result = await res.json();
      if (!result.success) {
        setError(result.message || "导入失败");
      } else {
        setSuccess("导入成功");
        setConfigText("");
        fetchList();
      }
    } catch {
      setError("网络错误");
    } finally {
      setLoading("importText", false);
    }
  };

  // 新增：请求list接口
  const fetchList = async () => {
    try {
      const res = await fetch("/api/list");
      const result = await res.json();
      if (result.success && result.data) {
        // 新API返回格式: { success: true, data: { nodes: [...], total: number } }
        setData(result.data.nodes || []);
      }
    } catch {
      console.error("获取节点列表失败");
    }
  };

  // 部署到docker
  const handleDeploy = async () => {
    setLoading("deploy", true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/docker/deploy", { method: "POST" });
      const result = await res.json();
      if (result.success) {
        setSuccess(result.message || "部署成功");
        getDockerStatus();
      } else {
        setError(result.error || "部署失败");
      }
    } catch {
      setError("网络错误");
    } finally {
      setLoading("deploy", false);
    }
  };

  // 停止服务
  const handleStop = async () => {
    setLoading("stop", true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/docker/stop", { method: "POST" });
      const result = await res.json();
      if (result.success) {
        setSuccess(result.message || "停止成功");
        getDockerStatus();
      } else {
        setError(result.error || "停止失败");
      }
    } catch {
      setError("网络错误");
    } finally {
      setLoading("stop", false);
    }
  };

  // 刷新代理节点IP
  const handleRefresh = async () => {
    setLoading("refresh", true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/proxy/refresh", { method: "POST" });
      const result = await res.json();
      if (result.success) {
        setSuccess(result.message || "刷新成功");
        fetchList();
      } else {
        setError(result.error || "刷新失败");
      }
    } catch {
      setError("网络错误");
    } finally {
      setLoading("refresh", false);
    }
  };

  // 更新IP详细信息
  const handleUpdateIpInfo = async () => {
    setLoading("updateIpInfo", true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/proxy/update-ip-info", { method: "POST" });
      const result = await res.json();
      if (result.success) {
        setSuccess(result.message || "IP信息更新成功");
        fetchList();
      } else {
        setError(result.error || "IP信息更新失败");
      }
    } catch {
      setError("网络错误");
    } finally {
      setLoading("updateIpInfo", false);
    }
  };

  // 删除服务
  const handleRemove = async () => {
    setLoading("remove", true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/docker/remove", { method: "POST" });
      const result = await res.json();
      if (result.success) {
        setSuccess(result.message || "删除成功");
        getDockerStatus();
        fetchList();
      } else {
        setError(result.error || "删除失败");
      }
    } catch {
      setError("网络错误");
    } finally {
      setLoading("remove", false);
    }
  };

  // 测试所有节点延迟
  const handleTestAllLatency = async () => {
    setLoading("ping", true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/proxy/ping", {
        method: "POST",
      });
      const result = await res.json();
      if (result.success && result.data) {
        // 新API直接返回测试结果，数据库已自动更新
        setSuccess(result.message || "延迟测试完成");
        fetchList(); // 重新获取更新后的数据
      } else {
        setError(result.error || "测试失败");
      }
    } catch {
      setError("网络错误");
    } finally {
      setLoading("ping", false);
    }
  };

  useEffect(() => {
    fetchList();
  }, []);

  // 自动清除消息
  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => {
        setSuccess("");
        setError("");
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  return (
    <div className="min-h-screen p-6 md:p-10 mx-auto space-y-8">
      {/* iOS Style Large Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-bold tracking-tight text-foreground">
          代理节点
        </h1>
        <div className="flex items-center gap-2 text-muted-foreground text-sm font-medium">
          <div className="flex items-center gap-2 bg-muted px-3 py-1 rounded-full">
            <div
              className={`w-2 h-2 rounded-full ${
                containerRunning ? "bg-green-500" : "bg-red-500"
              }`}
            ></div>
            <span>{containerRunning ? "运行中" : "已停止"}</span>
          </div>
          <div className="flex items-center gap-2 bg-muted px-3 py-1 rounded-full">
            <span>{data.length} 个节点</span>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <StatsCards data={data} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Main Content: Node List (8 cols) */}
        <div className="xl:col-span-8 rounded-xl border bg-card p-6 min-h-[600px] flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
              <span>节点列表</span>
            </h2>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-muted-foreground hover:bg-muted"
                onClick={handleRefresh}
                disabled={
                  loadingStates.refresh || !containerRunning || isAnyLoading
                }
              >
                {loadingStates.refresh ? "刷新中..." : "刷新列表"}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-muted-foreground hover:bg-muted"
                onClick={handleUpdateIpInfo}
                disabled={
                  loadingStates.updateIpInfo ||
                  !containerRunning ||
                  isAnyLoading
                }
              >
                {loadingStates.updateIpInfo ? "更新中..." : "更新IP"}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-muted-foreground hover:bg-muted"
                onClick={handleTestAllLatency}
                disabled={
                  loadingStates.ping || !containerRunning || isAnyLoading
                }
              >
                {loadingStates.ping ? "测试中..." : "测试延迟"}
              </Button>
            </div>
          </div>

          <NodeTable
            data={data}
            editingIdx={editingIdx}
            editingValue={editingValue}
            onRemarkClick={handleRemarkClick}
            onRemarkChange={handleRemarkChange}
            onRemarkKeyDown={handleRemarkKeyDown}
            setEditingIdx={setEditingIdx}
            onRemarkBlur={handleRemarkSave}
          />
        </div>

        {/* Sidebar: Controls (4 cols) */}
        <div className="xl:col-span-4 space-y-6">
          {/* Control Center */}
          <div className="rounded-xl border bg-card p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">
                控制中心
              </h3>
              <div className="flex gap-2">
                <div
                  className={`w-2 h-2 rounded-full ${
                    dockerInstalled ? "bg-green-500" : "bg-red-300"
                  }`}
                  title="Docker Installed"
                />
                <div
                  className={`w-2 h-2 rounded-full ${
                    dockerDaemonRunning ? "bg-green-500" : "bg-red-300"
                  }`}
                  title="Docker Daemon"
                />
                <div
                  className={`w-2 h-2 rounded-full ${
                    containerRunning ? "bg-green-500" : "bg-red-300"
                  }`}
                  title="Container"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="secondary"
                className={`h-20 flex flex-col items-center justify-center gap-2 rounded-xl transition-all ${
                  containerRunning
                    ? "bg-green-500/10 text-green-700 hover:bg-green-500/20"
                    : "bg-muted text-muted-foreground"
                }`}
                onClick={handleDeploy}
                disabled={
                  loadingStates.deploy ||
                  !dockerInstalled ||
                  !dockerDaemonRunning ||
                  containerRunning ||
                  isAnyLoading
                }
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    containerRunning ? "bg-green-500 text-white" : "bg-muted"
                  }`}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polygon points="5 3 19 12 5 21 5 3"></polygon>
                  </svg>
                </div>
                <span className="text-xs font-medium">启动服务</span>
              </Button>

              <Button
                variant="secondary"
                className={`h-20 flex flex-col items-center justify-center gap-2 rounded-xl transition-all ${
                  !containerRunning && dockerDaemonRunning
                    ? "bg-red-500/10 text-red-700 hover:bg-red-500/20"
                    : "bg-muted text-muted-foreground"
                }`}
                onClick={handleStop}
                disabled={
                  loadingStates.stop ||
                  !dockerInstalled ||
                  !dockerDaemonRunning ||
                  !containerRunning ||
                  isAnyLoading
                }
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    !containerRunning ? "bg-muted" : "bg-red-500 text-white"
                  }`}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="6" y="4" width="4" height="16"></rect>
                    <rect x="14" y="4" width="4" height="16"></rect>
                  </svg>
                </div>
                <span className="text-xs font-medium">停止服务</span>
              </Button>

              <Button
                variant="secondary"
                className="h-20 flex flex-col items-center justify-center gap-2 rounded-xl bg-muted text-muted-foreground hover:bg-muted/70"
                onClick={getDockerStatus}
                disabled={loadingStates.dockerStatus || isAnyLoading}
              >
                <div className="w-8 h-8 rounded-full bg-card flex items-center justify-center shadow-sm">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={loadingStates.dockerStatus ? "animate-spin" : ""}
                  >
                    <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.3" />
                  </svg>
                </div>
                <span className="text-xs font-medium">刷新状态</span>
              </Button>

              <Button
                variant="ghost"
                className="h-20 flex flex-col items-center justify-center gap-2 rounded-xl bg-muted text-muted-foreground hover:bg-muted/70"
                onClick={() =>
                  window.open(
                    "https://chromewebstore.google.com/detail/proxy-switchyomega-3-zero/pfnededegaaopdmhkdmcofjmoldfiped",
                    "_blank"
                  )
                }
              >
                <div className="w-8 h-8 rounded-full bg-card flex items-center justify-center shadow-sm">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10"></circle>
                    <circle cx="12" cy="12" r="4"></circle>
                    <line x1="21.17" y1="8" x2="12" y2="8"></line>
                    <line x1="3.95" y1="6.06" x2="8.54" y2="14"></line>
                    <line x1="10.88" y1="21.94" x2="15.46" y2="14"></line>
                  </svg>
                </div>
                <span className="text-xs font-medium">插件下载</span>
              </Button>
            </div>

            <Button
              variant="destructive"
              className="w-full rounded-xl"
              onClick={handleRemove}
              disabled={loadingStates.remove || isAnyLoading}
            >
              彻底删除服务
            </Button>
          </div>

          {/* Import Config */}
          <div className="rounded-xl border bg-card p-6 space-y-4">
            <h3 className="text-lg font-semibold text-foreground">配置导入</h3>

            <div className="space-y-3">
              <div className="relative">
                <Input
                  placeholder="Clash 订阅地址 URL"
                  className="h-12 pl-10 text-sm"
                  value={inputValue}
                  onChange={handleInputChange}
                  disabled={isAnyLoading}
                />
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                  </svg>
                </div>
              </div>
              <Button
                className="w-full h-10 rounded-xl"
                onClick={handleSubmit}
                disabled={
                  loadingStates.import ||
                  !isValidUrl(inputValue) ||
                  !dockerInstalled ||
                  !dockerDaemonRunning ||
                  containerRunning ||
                  isAnyLoading
                }
              >
                {loadingStates.import ? "正在导入..." : "导入订阅链接"}
              </Button>
            </div>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-border"></div>
              <span className="flex-shrink-0 mx-4 text-muted-foreground text-xs">
                或者
              </span>
              <div className="flex-grow border-t border-border"></div>
            </div>

            <div className="space-y-3">
              <textarea
                placeholder="粘贴 Clash 配置文件内容"
                className="w-full min-h-[100px] rounded-md px-3 py-3 text-sm resize-none border border-input bg-transparent text-foreground placeholder:text-muted-foreground outline-none shadow-xs transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50"
                value={configText}
                onChange={handleConfigTextChange}
                disabled={isAnyLoading}
              />
              <Button
                variant="outline"
                className="w-full h-10 rounded-xl"
                onClick={handleSubmitText}
                disabled={
                  loadingStates.importText ||
                  !configText.trim() ||
                  !dockerInstalled ||
                  !dockerDaemonRunning ||
                  containerRunning ||
                  isAnyLoading
                }
              >
                {loadingStates.importText ? "正在导入..." : "导入文本配置"}
              </Button>
            </div>
          </div>

          {/* Notifications Area */}
          <div className="space-y-3">
            {(!dockerInstalled ||
              (dockerInstalled && !dockerDaemonRunning)) && (
              <div className="rounded-xl border bg-card p-4">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium text-muted-foreground">
                    {!dockerInstalled
                      ? "请先安装 Docker"
                      : "请先启动 Docker Desktop"}
                  </span>
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border bg-card p-4">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                  <span className="text-sm text-muted-foreground">{error}</span>
                </div>
              </div>
            )}

            {success && (
              <div className="rounded-xl border bg-card p-4">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm text-muted-foreground">
                    {success}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
