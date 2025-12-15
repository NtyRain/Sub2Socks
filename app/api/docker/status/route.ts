import { NextResponse } from "next/server"
import { CONTAINER_NAME } from "@/app/const"
import { 
  createSuccessResponse, 
  createErrorResponse, 
  checkDockerStatus, 
  checkContainerStatus 
} from "@/app/utils/api"
import { API, ErrorCode, HttpStatus } from "@/app/types/api"

export async function GET(): Promise<NextResponse<API.DockerStatusResponse>> {
  try {
    // 检查 Docker 状态
    const { dockerInstalled, dockerDaemonRunning } = await checkDockerStatus()
    
    // 检查容器状态
    let containerRunning = false
    if (dockerInstalled && dockerDaemonRunning) {
      containerRunning = await checkContainerStatus(CONTAINER_NAME)
    }

    return createSuccessResponse({
      dockerInstalled,
      dockerDaemonRunning,
      containerRunning,
    })
  } catch (error) {
    console.error('Docker status check failed:', error)
    return createErrorResponse({
      code: ErrorCode.DOCKER_ERROR,
      message: error instanceof Error ? error.message : 'Docker状态检查失败'
    }, HttpStatus.INTERNAL_ERROR)
  }
}
