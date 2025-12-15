import { NextRequest, NextResponse } from "next/server";
import { db } from "@/app/lib";
import { fetch, ProxyAgent } from "undici";
import pLimit from "p-limit";
import { createSuccessResponse, createErrorResponse } from "@/app/utils/api";
import { API, ErrorCode, HttpStatus } from "@/app/types/api";

const limit = pLimit(5); // 最多5个并发

// 测试单个节点延迟
async function testNodeLatency(
  port: number
): Promise<{ port: number; latency: number | null; success: boolean }> {
  try {
    const startTime = Date.now();
    const proxyAgent = new ProxyAgent(`http://127.0.0.1:${port}`);

    const response = await fetch("https://www.google.com", {
      dispatcher: proxyAgent,
      signal: AbortSignal.timeout(10000), // 10秒超时
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const latency = Date.now() - startTime;
    return { port, latency, success: true };
  } catch (error) {
    console.log(
      `节点 ${port} 测试失败:`,
      error instanceof Error ? error.message : error
    );
    return { port, latency: null, success: false };
  }
}

export async function POST(): Promise<NextResponse<API.PingResponse>> {
  try {
    // 读取节点数据
    await db.read();
    const renderList = db.data?.renderList || [];

    if (renderList.length === 0) {
      return createErrorResponse(
        {
          code: ErrorCode.CONFIG_ERROR,
          message: "没有可测试的节点，请先导入配置",
        },
        HttpStatus.BAD_REQUEST
      );
    }

    // 过滤有效节点（有IP地址的节点）
    const validNodes = renderList.filter((node: any) => node.ip && node.port);

    if (validNodes.length === 0) {
      return createErrorResponse(
        {
          code: ErrorCode.CONFIG_ERROR,
          message: "没有有效的节点，请先获取节点信息",
        },
        HttpStatus.BAD_REQUEST
      );
    }

    console.log(`开始测试 ${validNodes.length} 个节点的延迟`);

    // 并发测试所有节点
    const testPromises = validNodes.map((node: any) =>
      limit(() => testNodeLatency(node.port))
    );

    const results = await Promise.allSettled(testPromises);

    // 处理测试结果
    const testResults = results.map((result, index) => {
      if (result.status === "fulfilled") {
        return result.value;
      } else {
        const node = validNodes[index];
        console.error(`节点 ${node.port} 测试异常:`, result.reason);
        return { port: node.port, latency: null, success: false };
      }
    });

    // 更新数据库中的延迟信息
    try {
      testResults.forEach((result) => {
        const node = renderList.find((n: any) => n.port === result.port);
        if (node) {
          node.latency = result.latency;
        }
      });
      await db.write();
    } catch (dbError) {
      console.error("更新延迟数据失败:", dbError);
      // 不影响响应，继续返回测试结果
    }

    const successCount = testResults.filter((r) => r.success).length;
    console.log(
      `延迟测试完成: ${successCount}/${testResults.length} 个节点可用`
    );

    return createSuccessResponse(
      testResults,
      `延迟测试完成，${successCount}/${testResults.length} 个节点可用`
    );
  } catch (error) {
    console.error("Ping API error:", error);
    return createErrorResponse(
      {
        code: ErrorCode.INTERNAL_ERROR,
        message: error instanceof Error ? error.message : "延迟测试失败",
      },
      HttpStatus.INTERNAL_ERROR
    );
  }
}
