export interface IDocker {
  dockerInstalledStatus: boolean;
  dockerClientStatus: boolean;
  dockerContainerStatus: boolean;
}

export interface IProxy {
  server: string;
  name: string;
}

export interface IConfig {
  "allow-lan": boolean;
  dns: {
    ipv6: boolean;
    enable: boolean;
    "enhanced-mode": string;
    "fake-ip-range": string;
    "default-nameserver": string[];
    nameserver: string[];
    "use-hosts": boolean;
  };
  listeners: {
    name: string;
    type: string;
    port: number;
    proxy: string;
  }[];
  proxies: IProxy[];
}

export interface IRender {
  name: string;
  ip: string;
  type: string;
  location: string;
  port: number;
  risk: string;
  account: string;
  remark: string;
  /** IP详细信息 */
  ipInfo?: IpInfo | null;
  /** 原生IP/广播IP/未知 */
  ipType?: string;
  /** 延迟（毫秒） */
  latency?: number | null;
}

export interface IDB {
  originData: IConfig;
  renderList: IRender[];
  startPort: number;
  endPort: number;
}

/**
 * IP 查询返回的数据结构
 */
export interface IpInfo {
  /** IP 地址 */
  ip: string;
  /** 区域互联网注册管理机构，如 APNIC、ARIN 等 */
  rir: string;
  /** 是否为保留地址（bogon） */
  is_bogon: boolean;
  /** 是否为移动网络 */
  is_mobile: boolean;
  /** 是否为卫星网络 */
  is_satellite: boolean;
  /** 是否为爬虫 */
  is_crawler: boolean;
  /** 是否为数据中心 */
  is_datacenter: boolean;
  /** 是否为 Tor 节点 */
  is_tor: boolean;
  /** 是否为代理 */
  is_proxy: boolean;
  /** 是否为 VPN */
  is_vpn: boolean;
  /** 是否为滥用者 */
  is_abuser: boolean;
  /** 所属公司信息 */
  company: {
    /** 公司名称 */
    name: string;
    /** 滥用分数（字符串，带等级） */
    abuser_score: string;
    /** 公司域名 */
    domain: string;
    /** 公司类型（如 isp） */
    type: string;
    /** 公司网络段 */
    network: string;
    /** whois 查询链接 */
    whois: string;
  };
  /** 滥用联系信息 */
  abuse: {
    /** 公司名称 */
    name: string;
    /** 地址 */
    address: string;
    /** 邮箱 */
    email: string;
    /** 电话 */
    phone: string;
  };
  /** ASN 信息 */
  asn: {
    /** ASN 编号 */
    asn: number;
    /** ASN 滥用分数 */
    abuser_score: string;
    /** 路由段 */
    route: string;
    /** ASN 描述 */
    descr: string;
    /** 国家代码 */
    country: string;
    /** 是否活跃 */
    active: boolean;
    /** 组织名称 */
    org: string;
    /** 组织域名 */
    domain: string;
    /** ASN 滥用邮箱 */
    abuse: string;
    /** ASN 类型 */
    type: string;
    /** ASN 信息更新时间 */
    updated: string;
    /** 区域互联网注册管理机构 */
    rir: string;
    /** whois 查询链接 */
    whois: string;
  };
  /** 地理位置信息 */
  location: {
    /** 是否为欧盟成员国 */
    is_eu_member: boolean;
    /** 国际电话区号 */
    calling_code: string;
    /** 货币代码 */
    currency_code: string;
    /** 所在洲 */
    continent: string;
    /** 国家名称 */
    country: string;
    /** 国家代码 */
    country_code: string;
    /** 州/省 */
    state: string;
    /** 城市 */
    city: string;
    /** 纬度 */
    latitude: number;
    /** 经度 */
    longitude: number;
    /** 邮编 */
    zip: string;
    /** 时区 */
    timezone: string;
    /** 本地时间（ISO 格式） */
    local_time: string;
    /** 本地时间（Unix 时间戳） */
    local_time_unix: number;
    /** 是否夏令时 */
    is_dst: boolean;
  };
  /** 查询耗时（毫秒） */
  elapsed_ms: number;
}
