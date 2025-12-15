import { NextResponse } from "next/server"
import { ApiResponse, ApiError, ErrorCode, HttpStatus } from "@/app/types/api"

// 统一的成功响应
export function createSuccessResponse<T>(
  data?: T,
  message?: string
): NextResponse<ApiResponse<T>> {
  return NextResponse.json({
    success: true,
    message: message || 'Success',
    data,
    timestamp: new Date().toISOString()
  })
}

// 统一的错误响应
export function createErrorResponse(
  error: string | ApiError,
  status: HttpStatus = HttpStatus.INTERNAL_ERROR
): NextResponse<ApiResponse> {
  const errorObj = typeof error === 'string' 
    ? { code: ErrorCode.INTERNAL_ERROR, message: error }
    : error

  return NextResponse.json({
    success: false,
    error: errorObj.message,
    timestamp: new Date().toISOString()
  }, { status })
}

// 参数验证函数
export function validateRequired<T extends Record<string, any>>(
  data: T,
  requiredFields: (keyof T)[]
): { isValid: boolean; missing?: string[] } {
  const missing = requiredFields.filter(field => 
    data[field] === undefined || data[field] === null || data[field] === ''
  )

  return {
    isValid: missing.length === 0,
    missing: missing.length > 0 ? missing as string[] : undefined
  }
}

// URL验证函数
export function isValidUrl(url: string): boolean {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}

// 异步执行命令的包装函数
export function execAsync(command: string): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const { exec } = require('child_process')
    exec(command, (error: any, stdout: string, stderr: string) => {
      if (error) {
        reject(error)
      } else {
        resolve({ stdout, stderr })
      }
    })
  })
}

// Docker 检查工具函数
export async function checkDockerStatus(): Promise<{
  dockerInstalled: boolean
  dockerDaemonRunning: boolean
}> {
  try {
    // 检查 Docker 是否安装
    await execAsync('docker --version')
    const dockerInstalled = true

    try {
      // 检查 Docker Daemon 是否运行
      await execAsync('docker info')
      return { dockerInstalled, dockerDaemonRunning: true }
    } catch {
      return { dockerInstalled, dockerDaemonRunning: false }
    }
  } catch {
    return { dockerInstalled: false, dockerDaemonRunning: false }
  }
}

// 容器状态检查
export async function checkContainerStatus(containerName: string): Promise<boolean> {
  try {
    const { stdout } = await execAsync(
      `docker inspect -f '{{.State.Running}}' ${containerName}`
    )
    const isRunning = stdout.replace(/[\'\"\r\n]/g, '').trim() === 'true'
    return isRunning
  } catch {
    return false
  }
}