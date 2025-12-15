import { NextResponse } from "next/server"
import { db } from "@/app/lib"
import { createSuccessResponse, createErrorResponse } from "@/app/utils/api"
import { API, ErrorCode, HttpStatus } from "@/app/types/api"

export async function GET(): Promise<NextResponse<API.ProxyListResponse>> {
  try {
    await db.read()
    
    // 处理节点数据，提取风险分数
    const nodes = (db.data?.renderList || []).map((item: any) => {
      // 解析风险分数百分比
      let riskScore = "-"
      if (item.ipInfo?.company?.abuser_score) {
        const abuserScore = item.ipInfo.company.abuser_score
        const scoreMatch = abuserScore.match(/^([0-9.]+) \(([^)]+)\)/)
        if (scoreMatch) {
          riskScore = scoreMatch[2]
        }
      }

      return {
        name: item.name || "",
        location: item.location || "",
        ip: item.ip || "",
        ipType: item.ipType || "",
        port: item.port || 0,
        risk: riskScore,
        account: item.account || "",
        remark: item.remark || "",
        latency: item.latency || null
      }
    })

    return createSuccessResponse({
      nodes,
      total: nodes.length
    })
  } catch (error) {
    console.error('List API error:', error)
    return createErrorResponse({
      code: ErrorCode.FILE_ERROR,
      message: error instanceof Error ? error.message : '读取数据失败'
    }, HttpStatus.INTERNAL_ERROR)
  }
}
