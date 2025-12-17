import { NextRequest, NextResponse } from "next/server";
import yaml from "js-yaml";
import fs from "fs/promises";
import { CONFIG_FILE, START_PORT } from "@/app/const";
import { db } from "@/app/lib";
import { IConfig, IProxy } from "@/app/interface";
import {
  createSuccessResponse,
  createErrorResponse,
  validateRequired,
  isValidUrl,
} from "@/app/utils/api";
import { API, ErrorCode, HttpStatus } from "@/app/types/api";

interface ClashConfig {
  proxies?: IProxy[];
}

export async function POST(
  req: NextRequest
): Promise<NextResponse<API.ImportResponse>> {
  try {
    const body = await req.json().catch(() => ({}));
    const { url, content: rawContent } = body as API.ImportRequest;
    let content = "";
    if (rawContent && typeof rawContent === "string" && rawContent.trim()) {
      content = rawContent;
    } else {
      const validation = validateRequired(body, ["url"]);
      if (!validation.isValid) {
        return createErrorResponse(
          {
            code: ErrorCode.INVALID_PARAMS,
            message: `缺少必需参数: ${validation.missing?.join(", ")}`,
          },
          HttpStatus.BAD_REQUEST
        );
      }
      if (!url || !isValidUrl(url)) {
        return createErrorResponse(
          {
            code: ErrorCode.INVALID_PARAMS,
            message: "无效的URL格式",
          },
          HttpStatus.BAD_REQUEST
        );
      }
      let response: Response;
      try {
        response = await fetch(url, {
          headers: {
            "User-Agent": "clash-verge/v1.0.0",
          },
          signal: AbortSignal.timeout(30000),
        });
      } catch (fetchError) {
        return createErrorResponse(
          {
            code: ErrorCode.NETWORK_ERROR,
            message: `网络请求失败: ${
              fetchError instanceof Error ? fetchError.message : "未知错误"
            }`,
          },
          HttpStatus.BAD_REQUEST
        );
      }
      if (!response.ok) {
        return createErrorResponse(
          {
            code: ErrorCode.NETWORK_ERROR,
            message: `HTTP ${response.status}: ${response.statusText}`,
          },
          HttpStatus.BAD_REQUEST
        );
      }
      content = await response.text();
      if (!content.trim()) {
        return createErrorResponse(
          {
            code: ErrorCode.CONFIG_ERROR,
            message: "订阅内容为空",
          },
          HttpStatus.BAD_REQUEST
        );
      }
    }

    let data: ClashConfig;
    try {
      data = yaml.load(content) as ClashConfig;
    } catch (parseError) {
      return createErrorResponse(
        {
          code: ErrorCode.CONFIG_ERROR,
          message: `YAML解析失败: ${
            parseError instanceof Error ? parseError.message : "格式错误"
          }`,
        },
        HttpStatus.BAD_REQUEST
      );
    }

    if (!data?.proxies || !Array.isArray(data.proxies)) {
      return createErrorResponse(
        {
          code: ErrorCode.CONFIG_ERROR,
          message: "配置文件格式无效，缺少proxies字段或格式错误",
        },
        HttpStatus.BAD_REQUEST
      );
    }

    const result: IConfig = {
      "allow-lan": true,
      dns: {
        enable: true,
        ipv6: false,
        "default-nameserver": ["223.5.5.5", "119.29.29.29"],
        "enhanced-mode": "fake-ip",
        "fake-ip-range": "198.18.0.1/16",
        "use-hosts": true,
        nameserver: [
          "https://doh.pub/dns-query",
          "https://dns.alidns.com/dns-query",
        ],
      },
      listeners: [],
      proxies: [],
    };

    let port = START_PORT;
    const validProxies = data.proxies.filter(
      (proxy: IProxy) =>
        proxy.server && proxy.server !== "1.1.1.1" && proxy.name
    );

    if (validProxies.length === 0) {
      return createErrorResponse(
        {
          code: ErrorCode.CONFIG_ERROR,
          message: "未找到有效的代理节点",
        },
        HttpStatus.BAD_REQUEST
      );
    }

    validProxies.forEach((proxy: IProxy, index: number) => {
      result.listeners.push({
        name: `mixed${index}`,
        type: "mixed",
        port: port++,
        proxy: proxy.name,
      });
      result.proxies.push(proxy);
    });

    try {
      await db.read();
      db.data = db.data || {};
      db.data.originData = result;
      db.data.startPort = START_PORT;
      db.data.endPort = START_PORT + result.proxies.length - 1;

      db.data.renderList = result.listeners.map((listener) => ({
        name: listener.proxy,
        location: "",
        ip: "",
        ipType: "",
        type: "",
        port: listener.port,
        risk: "",
        account: "",
        remark: "",
      }));

      await db.write();
    } catch (dbError) {
      return createErrorResponse(
        {
          code: ErrorCode.FILE_ERROR,
          message: `数据库写入失败: ${
            dbError instanceof Error ? dbError.message : "未知错误"
          }`,
        },
        HttpStatus.INTERNAL_ERROR
      );
    }

    try {
      await fs.writeFile(
        CONFIG_FILE,
        yaml.dump(result, {
          lineWidth: -1,
          noArrayIndent: true,
          indent: 2,
        })
      );
    } catch (fileError) {
      return createErrorResponse(
        {
          code: ErrorCode.FILE_ERROR,
          message: `配置文件写入失败: ${
            fileError instanceof Error ? fileError.message : "未知错误"
          }`,
        },
        HttpStatus.INTERNAL_ERROR
      );
    }

    return createSuccessResponse(
      {
        nodeCount: result.proxies.length,
        startPort: START_PORT,
        endPort: START_PORT + result.proxies.length - 1,
      },
      `成功导入 ${result.proxies.length} 个代理节点`
    );
  } catch (error) {
    console.error("Import API error:", error);
    return createErrorResponse(
      {
        code: ErrorCode.INTERNAL_ERROR,
        message: error instanceof Error ? error.message : "服务器内部错误",
      },
      HttpStatus.INTERNAL_ERROR
    );
  }
}
