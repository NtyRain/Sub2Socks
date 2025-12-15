import { NextResponse } from "next/server";
import { db } from "@/app/lib";
import { fetch, ProxyAgent } from "undici";
import pLimit from "p-limit";
import { createSuccessResponse, createErrorResponse } from "@/app/utils/api";
import { API, ErrorCode, HttpStatus } from "@/app/types/api";

const limit = pLimit(5); // 最多5个并发

// 获取节点信息
async function getNodeInfo(
  port: number
): Promise<{ port: number; success: boolean; data?: any }> {
  try {
    const agent = new ProxyAgent(`http://127.0.0.1:${port}`);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000); // 10秒超时

    // 通过代理获取IP信息
    const response = await fetch("https://ping0.cc/geo", {
      dispatcher: agent,
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const text = await response.text();
    const lines = text.trim().split("\n");

    if (lines.length >= 2) {
      const ip = lines[0].trim();
      const location = lines[1].trim();

      return {
        port,
        success: true,
        data: {
          ip,
          location,
        },
      };
    } else {
      throw new Error("响应格式无效");
    }
  } catch (error) {
    console.log(
      `节点 ${port} 信息获取失败:`,
      error instanceof Error ? error.message : error
    );
    return { port, success: false };
  }
}

export async function POST(): Promise<
  NextResponse<API.DockerOperationResponse>
> {
  try {
    await db.read();
    const renderList = db.data?.renderList || [];

    if (renderList.length === 0) {
      return createErrorResponse(
        {
          code: ErrorCode.CONFIG_ERROR,
          message: "没有可用的节点，请先导入配置",
        },
        HttpStatus.BAD_REQUEST
      );
    }

    console.log(`开始获取 ${renderList.length} 个节点的信息`);

    // 并发获取所有节点信息
    const infoPromises = renderList.map((item: any) =>
      limit(() => getNodeInfo(item.port))
    );

    const results = await Promise.allSettled(infoPromises);

    // 处理结果并更新数据库
    let successCount = 0;
    results.forEach((result, index) => {
      const item = renderList[index];

      if (result.status === "fulfilled" && result.value.success) {
        const { data } = result.value;
        item.ip = data.ip;
        item.location = data.location;
        successCount++;
      } else {
        // 清空失败节点的信息
        item.ip = "";
        item.location = "";

        const error = result.status === "rejected" ? result.reason : "未知错误";
        console.error(`节点 ${item.port} 处理失败:`, error);
      }
    });

    // 保存更新后的数据
    try {
      await db.write();
    } catch (dbError) {
      return createErrorResponse(
        {
          code: ErrorCode.FILE_ERROR,
          message: `数据保存失败: ${
            dbError instanceof Error ? dbError.message : "未知错误"
          }`,
        },
        HttpStatus.INTERNAL_ERROR
      );
    }

    console.log(
      `节点信息获取完成: ${successCount}/${renderList.length} 个节点成功`
    );

    return createSuccessResponse(
      {
        status: "completed",
      },
      `节点信息获取完成，${successCount}/${renderList.length} 个节点成功`
    );
  } catch (error) {
    console.error("Refresh API error:", error);
    return createErrorResponse(
      {
        code: ErrorCode.INTERNAL_ERROR,
        message: error instanceof Error ? error.message : "获取节点信息失败",
      },
      HttpStatus.INTERNAL_ERROR
    );
  }
}
