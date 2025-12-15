import { NextResponse } from "next/server"
import fs from "fs/promises"
import path from "path"
import { CONFIG_FILE, CONTAINER_NAME, DB_FILE } from "@/app/const"
import { createSuccessResponse, createErrorResponse, execAsync } from "@/app/utils/api"
import { API, ErrorCode, HttpStatus } from "@/app/types/api"

export async function POST(): Promise<NextResponse<API.DockerOperationResponse>> {
  try {
    // 1. 读取端口配置
    const dbPath = path.join(process.cwd(), DB_FILE)
    let dbData: any
    try {
      const dbRaw = await fs.readFile(dbPath, "utf-8")
      dbData = JSON.parse(dbRaw)
    } catch (error) {
      return createErrorResponse({
        code: ErrorCode.FILE_ERROR,
        message: "无法读取数据库文件，请先导入配置"
      }, HttpStatus.BAD_REQUEST)
    }

    const startPort = dbData.startPort
    const endPort = dbData.endPort
    if (!startPort || !endPort) {
      return createErrorResponse({
        code: ErrorCode.CONFIG_ERROR,
        message: "未找到有效的端口配置，请先导入节点"
      }, HttpStatus.BAD_REQUEST)
    }

    // 2. 检查配置文件是否存在
    const configPath = path.join(process.cwd(), CONFIG_FILE)
    try {
      await fs.access(configPath)
    } catch {
      return createErrorResponse({
        code: ErrorCode.FILE_ERROR,
        message: "配置文件不存在，请先导入节点"
      }, HttpStatus.BAD_REQUEST)
    }

    // 3. 删除旧容器（如果存在）
    try {
      await execAsync(`docker rm -f ${CONTAINER_NAME}`)
      console.log(`已删除旧容器: ${CONTAINER_NAME}`)
    } catch {
      // 容器不存在时会报错，这是正常的
      console.log(`容器 ${CONTAINER_NAME} 不存在，继续部署`)
    }

    // 4. 启动新容器
    const dockerCmd = `docker run -d --name ${CONTAINER_NAME} -v ${configPath}:/data/config.yml -p ${startPort}-${endPort}:${startPort}-${endPort} metacubex/mihomo -f /data/config.yml`
    
    console.log(`执行Docker命令: ${dockerCmd}`)
    
    let containerId: string
    try {
      const { stdout } = await execAsync(dockerCmd)
      containerId = stdout.trim()
      console.log(`Docker容器创建成功，ID: ${containerId}`)
    } catch (error) {
      return createErrorResponse({
        code: ErrorCode.DOCKER_ERROR,
        message: `Docker部署失败: ${error instanceof Error ? error.message : '未知错误'}`
      }, HttpStatus.INTERNAL_ERROR)
    }

    // 5. 等待容器启动
    await new Promise(resolve => setTimeout(resolve, 3000))

    // 6. 验证容器状态
    let containerRunning = false
    try {
      const { stdout } = await execAsync(`docker inspect -f '{{.State.Running}}' ${CONTAINER_NAME}`)
      containerRunning = stdout.replace(/[\'\"\r\n]/g, '').trim() === 'true'
      console.log(`容器运行状态: ${containerRunning}`)
    } catch (error) {
      console.warn(`验证容器状态失败: ${error}`)
    }

    if (!containerRunning) {
      // 获取容器日志进行调试
      try {
        const { stdout: logs } = await execAsync(`docker logs ${CONTAINER_NAME}`)
        console.error(`容器日志: ${logs}`)
      } catch {
        // 忽略日志获取错误
      }
      
      return createErrorResponse({
        code: ErrorCode.DOCKER_ERROR,
        message: "容器启动失败，请检查配置文件和Docker状态"
      }, HttpStatus.INTERNAL_ERROR)
    }

    return createSuccessResponse({
      containerId,
      status: 'running'
    }, `服务部署成功，端口范围: ${startPort}-${endPort}`)

  } catch (error) {
    console.error('Deploy API error:', error)
    return createErrorResponse({
      code: ErrorCode.INTERNAL_ERROR,
      message: error instanceof Error ? error.message : '部署过程中发生未知错误'
    }, HttpStatus.INTERNAL_ERROR)
  }
}
