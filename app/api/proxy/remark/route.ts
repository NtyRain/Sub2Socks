import { NextRequest, NextResponse } from "next/server"
import { db } from "@/app/lib"
import { createSuccessResponse, createErrorResponse, validateRequired } from "@/app/utils/api"
import { API, ErrorCode, HttpStatus } from "@/app/types/api"

export async function POST(req: NextRequest): Promise<NextResponse<API.RemarkResponse>> {
  try {
    // 1. 参数验证
    const body = await req.json().catch(() => ({}))
    const validation = validateRequired(body, ['port'])
    
    if (!validation.isValid) {
      return createErrorResponse({
        code: ErrorCode.INVALID_PARAMS,
        message: `缺少必需参数: ${validation.missing?.join(', ')}`
      }, HttpStatus.BAD_REQUEST)
    }

    const { port, remark } = body as API.RemarkRequest

    if (typeof port !== 'number' || port <= 0) {
      return createErrorResponse({
        code: ErrorCode.INVALID_PARAMS,
        message: '端口号必须是有效的正整数'
      }, HttpStatus.BAD_REQUEST)
    }

    // 2. 查找并更新节点
    try {
      await db.read()
      const renderList = db.data?.renderList || []
      const node = renderList.find((item: any) => item.port === port)
      
      if (!node) {
        return createErrorResponse({
          code: ErrorCode.INVALID_PARAMS,
          message: `未找到端口为 ${port} 的节点`
        }, HttpStatus.NOT_FOUND)
      }

      // 更新备注
      node.remark = (remark || "").toString().trim()
      await db.write()

      return createSuccessResponse(undefined, '备注更新成功')
    } catch (dbError) {
      return createErrorResponse({
        code: ErrorCode.FILE_ERROR,
        message: `数据库操作失败: ${dbError instanceof Error ? dbError.message : '未知错误'}`
      }, HttpStatus.INTERNAL_ERROR)
    }

  } catch (error) {
    console.error('Remark API error:', error)
    return createErrorResponse({
      code: ErrorCode.INTERNAL_ERROR,
      message: error instanceof Error ? error.message : '服务器内部错误'
    }, HttpStatus.INTERNAL_ERROR)
  }
}
