// API 通用响应类型
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  timestamp?: string;
}

// API 错误类型
export interface ApiError {
  code: string;
  message: string;
  details?: any;
}

// 请求/响应类型定义
export namespace API {
  // Import 接口
  export interface ImportRequest {
    url?: string;
    content?: string;
  }

  export interface ImportResponse extends ApiResponse {
    data?: {
      nodeCount: number;
      startPort: number;
      endPort: number;
    };
  }

  // Docker Status 接口
  export interface DockerStatusResponse extends ApiResponse {
    data?: {
      dockerInstalled: boolean;
      dockerDaemonRunning: boolean;
      containerRunning: boolean;
    };
  }

  // Proxy List 接口
  export interface ProxyListResponse extends ApiResponse {
    data?: {
      nodes: Array<{
        name: string;
        location: string;
        ip: string;
        ipType: string;
        port: number;
        risk: string;
        account: string;
        remark: string;
        latency?: number | null;
      }>;
      total: number;
    };
  }

  // Proxy Ping 接口
  export interface PingRequest {
    nodeIds?: string[];
  }

  export interface PingResponse extends ApiResponse {
    data?: Array<{
      port: number;
      latency: number | null;
      success: boolean;
    }>;
  }

  // Proxy Remark 接口
  export interface RemarkRequest {
    port: number;
    remark: string;
  }

  export interface RemarkResponse extends ApiResponse {}

  // Docker Operations
  export interface DockerOperationResponse extends ApiResponse {
    data?: {
      containerId?: string;
      status?: string;
    };
  }
}

// 错误代码枚举
export enum ErrorCode {
  INVALID_PARAMS = "INVALID_PARAMS",
  NETWORK_ERROR = "NETWORK_ERROR",
  DOCKER_ERROR = "DOCKER_ERROR",
  CONFIG_ERROR = "CONFIG_ERROR",
  FILE_ERROR = "FILE_ERROR",
  INTERNAL_ERROR = "INTERNAL_ERROR",
}

// HTTP 状态码
export enum HttpStatus {
  OK = 200,
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  INTERNAL_ERROR = 500,
  SERVICE_UNAVAILABLE = 503,
}
