import { NextResponse } from "next/server"
import fs from "fs/promises"
import path from "path"
import { CONTAINER_NAME, CONFIG_FILE, DB_FILE } from "@/app/const"
import { createSuccessResponse, createErrorResponse, execAsync } from "@/app/utils/api"
import { API, ErrorCode, HttpStatus } from "@/app/types/api"

export async function POST(): Promise<NextResponse<API.DockerOperationResponse>> {
  try {
    // 1. 停止容器
    try {
      await execAsync(`docker stop ${CONTAINER_NAME}`)
      console.log(`容器 ${CONTAINER_NAME} 已停止`)
    } catch (error) {
      console.log(`停止容器失败或容器未运行: ${error}`)
    }

    // 2. 删除容器
    try {
      await execAsync(`docker rm ${CONTAINER_NAME}`)
      console.log(`容器 ${CONTAINER_NAME} 已删除`)
    } catch (error) {
      console.log(`删除容器失败或容器不存在: ${error}`)
    }

    // 3. 删除配置文件
    try {
      await fs.unlink(path.join(process.cwd(), CONFIG_FILE))
      console.log(`配置文件 ${CONFIG_FILE} 已删除`)
    } catch (error) {
      console.log(`配置文件删除失败或不存在: ${error}`)
    }

    // 4. 删除数据库文件
    try {
      await fs.unlink(path.join(process.cwd(), DB_FILE))
      console.log(`数据库文件 ${DB_FILE} 已删除`)
    } catch (error) {
      console.log(`数据库文件删除失败或不存在: ${error}`)
    }

    return createSuccessResponse({
      status: 'removed'
    }, '服务和所有数据已完全删除')

  } catch (error) {
    console.error('Remove API error:', error)
    return createErrorResponse({
      code: ErrorCode.DOCKER_ERROR,
      message: error instanceof Error ? error.message : '删除服务失败'
    }, HttpStatus.INTERNAL_ERROR)
  }
} 