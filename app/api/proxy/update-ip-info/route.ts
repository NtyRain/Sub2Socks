import { NextResponse } from "next/server";
import { db } from "@/app/lib";
import pLimit from "p-limit";
import type { IpInfo } from "@/app/interface";
import { createSuccessResponse, createErrorResponse } from "@/app/utils/api";
import { API, ErrorCode, HttpStatus } from "@/app/types/api";

const limit = pLimit(3); // 限制并发数，避免API限制

// 获取IP详细信息
async function getIpInfo(
  ip: string
): Promise<{ ip: string; success: boolean; data?: IpInfo }> {
  try {
    const response = await fetch(`https://api.ipapi.is/?q=${ip}`, {
      signal: AbortSignal.timeout(15000), // 15秒超时
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const ipInfo = (await response.json()) as IpInfo;

    return {
      ip,
      success: true,
      data: ipInfo,
    };
  } catch (error) {
    console.warn(
      `获取IP详细信息失败 ${ip}:`,
      error instanceof Error ? error.message : error
    );
    return { ip, success: false };
  }
}

export async function POST(): Promise<
  NextResponse<API.DockerOperationResponse>
> {
  try {
    await db.read();
    const renderList = db.data?.renderList || [];

    // 过滤有IP地址的节点
    const nodesWithIp = renderList.filter(
      (node: any) => node.ip && node.ip.trim()
    );

    if (nodesWithIp.length === 0) {
      return createErrorResponse(
        {
          code: ErrorCode.CONFIG_ERROR,
          message: "没有可用的IP地址，请先获取节点信息",
        },
        HttpStatus.BAD_REQUEST
      );
    }

    console.log(`开始更新 ${nodesWithIp.length} 个节点的IP详细信息`);

    // 并发获取所有IP的详细信息
    const ipInfoPromises = nodesWithIp.map((node: any) =>
      limit(() => getIpInfo(node.ip))
    );

    const results = await Promise.allSettled(ipInfoPromises);

    // 处理结果并更新数据库
    let successCount = 0;
    const ipInfoMap = new Map<string, IpInfo>();

    results.forEach((result, index) => {
      if (
        result.status === "fulfilled" &&
        result.value.success &&
        result.value.data
      ) {
        const { ip, data } = result.value;
        ipInfoMap.set(ip, data);
        successCount++;
      } else {
        const node = nodesWithIp[index];
        const error = result.status === "rejected" ? result.reason : "未知错误";
        console.error(`IP ${node.ip} 详细信息获取失败:`, error);
      }
    });

    // 更新所有节点的IP详细信息
    renderList.forEach((node: any) => {
      if (node.ip && ipInfoMap.has(node.ip)) {
        const ipInfo = ipInfoMap.get(node.ip)!;
        node.ipInfo = ipInfo;
        node.ipType = ipInfo.is_datacenter ? "广播IP" : "原生IP";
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
      `IP详细信息更新完成: ${successCount}/${nodesWithIp.length} 个IP成功`
    );

    return createSuccessResponse(
      {
        status: "completed",
      },
      `IP详细信息更新完成，${successCount}/${nodesWithIp.length} 个IP成功`
    );
  } catch (error) {
    console.error("Update IP Info API error:", error);
    return createErrorResponse(
      {
        code: ErrorCode.INTERNAL_ERROR,
        message: error instanceof Error ? error.message : "更新IP详细信息失败",
      },
      HttpStatus.INTERNAL_ERROR
    );
  }
}
