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

  const handleConfigTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* 页面头部 - 精简版 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">代理节点管理</h1>
            <p className="text-slate-600 text-sm">SOCKS5 代理管理平台</p>
          </div>
          
          {/* 快速状态指示 */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${dockerInstalled && dockerDaemonRunning && containerRunning ? 'bg-green-500' : 'bg-red-500'}`}></div>
              <span className="text-sm text-slate-600">{containerRunning ? '服务运行中' : '服务未启动'}</span>
            </div>
            <div className="text-sm text-slate-500">
              {data.length} 个节点
            </div>
          </div>
        </div>

        {/* 统计卡片 */}
        <StatsCards data={data} />

        {/* 系统状态 */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-xl font-semibold text-slate-800 mb-4">
            系统状态
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center space-x-2">
              <div
                className={`w-3 h-3 rounded-full ${
                  dockerInstalled ? "bg-green-500" : "bg-red-500"
                }`}
              ></div>
              <span className="text-sm text-slate-600">Docker 安装</span>
            </div>
            <div className="flex items-center space-x-2">
              <div
                className={`w-3 h-3 rounded-full ${
                  dockerDaemonRunning ? "bg-green-500" : "bg-red-500"
                }`}
              ></div>
              <span className="text-sm text-slate-600">Docker 运行</span>
            </div>
            <div className="flex items-center space-x-2">
              <div
                className={`w-3 h-3 rounded-full ${
                  containerRunning ? "bg-green-500" : "bg-red-500"
                }`}
              ></div>
              <span className="text-sm text-slate-600">容器运行</span>
            </div>
            <div className="flex items-center space-x-2">
              <div
                className={`w-3 h-3 rounded-full ${
                  loadingStates.dockerStatus
                    ? "bg-yellow-500 animate-pulse"
                    : isAnyLoading
                    ? "bg-slate-300"
                    : ""
                }`}
              ></div>
              <span className="text-sm text-slate-600">系统状态</span>
            </div>
          </div>
        </div>

        {/* 配置导入区 */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-xl font-semibold text-slate-800 mb-4">
            配置导入
          </h2>
          <div className="flex flex-col sm:flex-row gap-4">
            <Input
              placeholder="请输入 Clash 配置文件地址"
              className="flex-1 h-12 text-base"
              value={inputValue}
              onChange={handleInputChange}
              disabled={isAnyLoading}
            />
            <Button
              className="h-12 px-6 font-medium"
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
              {loadingStates.import ? "导入中..." : "导入节点"}
            </Button>
          </div>
          <div className="mt-4 space-y-3">
            <textarea
              placeholder="粘贴 Clash 配置内容"
              className="w-full min-h-[140px] rounded-md border border-slate-300 bg-transparent px-3 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50"
              value={configText}
              onChange={handleConfigTextChange}
              disabled={isAnyLoading}
            />
            <div className="flex justify-end">
              <Button
                className="h-10 px-5 font-medium"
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
                {loadingStates.importText ? "导入中..." : "导入节点（字符串）"}
              </Button>
            </div>
          </div>
        </div>

        {/* 服务控制区 */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-xl font-semibold text-slate-800 mb-4">
            服务控制
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Button
              variant="secondary"
              className="h-12 font-medium bg-green-500 text-white"
              onClick={handleDeploy}
              disabled={
                loadingStates.deploy ||
                !dockerInstalled ||
                !dockerDaemonRunning ||
                containerRunning ||
                isAnyLoading
              }
            >
              {loadingStates.deploy ? "部署中..." : "部署服务"}
            </Button>
            <Button
              variant="secondary"
              className="h-12 font-medium bg-yellow-500 text-white"
              onClick={handleStop}
              disabled={
                loadingStates.stop ||
                !dockerInstalled ||
                !dockerDaemonRunning ||
                !containerRunning ||
                isAnyLoading
              }
            >
              {loadingStates.stop ? "停止中..." : "停止服务"}
            </Button>
            <Button
              variant="destructive"
              className="h-12 font-medium"
              onClick={handleRemove}
              disabled={loadingStates.remove || isAnyLoading}
            >
              {loadingStates.remove ? "删除中..." : "删除服务"}
            </Button>
            <Button
              variant="secondary"
              className="h-12 font-medium"
              onClick={getDockerStatus}
              disabled={loadingStates.dockerStatus || isAnyLoading}
            >
              {loadingStates.dockerStatus ? "刷新中..." : "刷新状态"}
            </Button>
          </div>
        </div>

        {/* 节点管理区 */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-slate-800">节点管理</h2>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="h-10 font-medium"
                onClick={handleRefresh}
                disabled={
                  loadingStates.refresh || !containerRunning || isAnyLoading
                }
              >
                {loadingStates.refresh ? "获取中..." : "获取节点信息"}
              </Button>
              <Button
                variant="secondary"
                className="h-10 font-medium bg-indigo-500 text-white"
                onClick={handleUpdateIpInfo}
                disabled={
                  loadingStates.updateIpInfo || !containerRunning || isAnyLoading
                }
              >
                {loadingStates.updateIpInfo ? "更新中..." : "更新IP详情"}
              </Button>
              <Button
                variant="secondary"
                className="h-10 font-medium bg-purple-500 text-white"
                onClick={handleTestAllLatency}
                disabled={
                  loadingStates.ping || !containerRunning || isAnyLoading
                }
              >
                {loadingStates.ping ? "测试中..." : "测试延迟"}
              </Button>
              <Button
                variant="outline"
                className="h-10 font-medium"
                onClick={() =>
                  window.open(
                    "https://chromewebstore.google.com/detail/proxy-switchyomega-3-zero/pfnededegaaopdmhkdmcofjmoldfiped",
                    "_blank"
                  )
                }
                disabled={isAnyLoading}
              >
                Chrome 插件
              </Button>
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg bg-slate-50/50 overflow-hidden">
            <div className="max-h-[600px] overflow-y-auto">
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
          </div>
        </div>

        {/* 状态提示 */}
        {(!dockerInstalled || (dockerInstalled && !dockerDaemonRunning)) && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-amber-500 rounded-full"></div>
              <span className="text-amber-800 font-medium">
                {!dockerInstalled
                  ? "请先安装 Docker"
                  : "请先启动 Docker Desktop"}
              </span>
            </div>
          </div>
        )}

        {/* 消息提示 */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-red-500 rounded-full"></div>
              <span className="text-red-800">{error}</span>
            </div>
          </div>
        )}
        {success && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-green-500 rounded-full"></div>
              <span className="text-green-800">{success}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
