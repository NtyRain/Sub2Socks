import { NextResponse } from "next/server"
import { CONTAINER_NAME } from "@/app/const"
import { createSuccessResponse, createErrorResponse, execAsync } from "@/app/utils/api"
import { API, ErrorCode, HttpStatus } from "@/app/types/api"

export async function POST(): Promise<NextResponse<API.DockerOperationResponse>> {
  try {
    // 停止容器
    try {
      await execAsync(`docker stop ${CONTAINER_NAME}`)
      console.log(`容器 ${CONTAINER_NAME} 已停止`)
    } catch (error) {
      console.log(`停止容器失败或容器未运行: ${error}`)
    }

    // 删除容器
    try {
      await execAsync(`docker rm ${CONTAINER_NAME}`)
      console.log(`容器 ${CONTAINER_NAME} 已删除`)
    } catch (error) {
      console.log(`删除容器失败或容器不存在: ${error}`)
    }

    return createSuccessResponse({
      status: 'stopped'
    }, '服务已停止')

  } catch (error) {
    console.error('Stop API error:', error)
    return createErrorResponse({
      code: ErrorCode.DOCKER_ERROR,
      message: error instanceof Error ? error.message : '停止服务失败'
    }, HttpStatus.INTERNAL_ERROR)
  }
} 