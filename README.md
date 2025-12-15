# Sub2Socks — SOCKS5 代理节点管理与监控

Sub2Socks 是一个用于管理与监控 SOCKS5 代理节点的轻量级 Web 应用。它支持从 Clash/Mihomo 订阅导入节点，自动生成配置并通过 Docker 一键启动 Mihomo，将每个远程节点映射为本地连续端口（默认从 52000 起），便于快速测试与在浏览器/系统中直接使用。

## 特性

- 导入订阅：解析 `proxies`，生成本地端口映射、`config.yml` 与 `db.json`
- 容器控制：一键部署、停止、删除 Mihomo 容器
- 节点信息：通过代理检索出口 IP 与地理位置
- IP 详情：标注是否数据中心、VPN、爬虫等，展示风险等级
- 延迟测试：并发测试可用率与平均延迟，结果写回并在 UI 呈现
- 备注与复制：行内备注保存，复制 `socks5://127.0.0.1:<port>` 快速使用

## 快速开始

### 先决条件

- 安装并运行 Docker（建议 Docker Desktop）
- Node.js 18+ 与包管理器（npm、pnpm 或 yarn）

### 安装与启动

```bash
npm install
npm run dev
# 在浏览器打开 http://localhost:3000
```

### 使用流程

- 输入订阅地址并导入节点（生成端口范围与本地配置）
- 点击“部署服务”启动 Mihomo 容器并映射端口区间
- 在“节点管理”中：
  - 获取节点信息（出口 IP 与位置）
  - 更新 IP 详情（是否数据中心、风险等级等）
  - 测试延迟（统计可用率与平均值）
- 在列表中复制代理地址 `socks5://127.0.0.1:<port>`，用于浏览器或系统代理

## 浏览器代理

- 推荐扩展：

  - Chrome：Proxy SwitchyOmega 3 Zero（页面“Chrome 插件”按钮可直达）
  - Firefox/Chrome：FoxyProxy Standard（在各自扩展商店搜索）
  - Edge：SwitchyOmega（在 Edge 扩展商店搜索）

- 快速配置（以 SwitchyOmega 为例）：

  - 新建情景模式，类型选择 `SOCKS5`
  - 服务器填 `127.0.0.1`
  - 端口填需要的本地端口，如 `52000`
  - 启用该情景模式并访问外网验证

- 批量节点使用：

  - 节点端口从 `52000` 起连续分配，可在列表中“复制代理”快速获取 `socks5://127.0.0.1:<port>`
  - 可为不同站点配置规则，按域名切换不同端口（不同出口节点）

- 验证建议：
  - 打开 `https://ping0.cc/geo` 查看当前出口 IP 与地理位置（与“获取节点信息”功能一致）
  - 如需更详细风险信息，可在页面中“更新 IP 详情”后查看风险标注

## 工作原理

- 根据订阅生成监听端口（默认从 `52000` 起），并将节点名称与本地端口对应
- 通过 Docker 启动 `metacubex/mihomo`，挂载生成的 `config.yml` 并暴露端口区间
- 以本地代理方式发起外网请求，采集出口 IP/位置、IP 详情与延迟信息
- 使用 `lowdb` 持久化数据，`js-yaml` 生成配置，`p-limit` 控制并发避免限速

## 数据与文件

- `config.yml`：自动生成的 Mihomo 配置（包含 listeners 与 proxies）
- `db.json`：应用的持久化数据（节点渲染列表、端口范围、延迟与 IP 详情）

## 常见问题

- 无法部署：确保 Docker 已安装并正在运行
- 无法获取节点信息：先导入订阅并成功部署容器
- 延迟测试失败：检查节点是否可用、网络连通性与外网目标站点

## 界面预览

![Sub2Socks Screenshot](./public/screenshots/overview.png)

## 致谢

- Mihomo 镜像：`metacubex/mihomo`
- 网络与并发：`undici`、`p-limit`

本项目旨在为批量代理节点的落地使用与质量评估提供开箱即用的可视化平台。请在遵守当地法律法规与服务条款的前提下使用。
