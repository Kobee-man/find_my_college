/* ============================================================
   研径 · 真实后端数据访问层
   替代 lib/data.ts 的 mock DB,改为调用 Spring Boot 后端。
   - 拆开统一响应信封 { code, data },出错抛异常
   - 把后端 shortName 映射为前端 short,其余字段同名直通
   - Server Component 直接 await 这些函数
   后端契约见 docs/09-api-contract.md。
   ============================================================ */
import type { University, ScorePoint, Offering, Assessment } from "./data";

const BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8080/api";

/** 后端返回的院校形状(shortName),与前端 University 仅此一字段名不同 */
type ApiUniversity = Omit<University, "short"> & { shortName: string };

type Envelope<T> = { code: number; message: string | null; data: T };
type PageData<T> = { items: T[]; total: number; page: number; size: number };

/** 按专业反查学校的结果项 */
export type DisciplineSchool = {
  universityId: number;
  name: string;
  shortName: string;
  crest: string;
  city: string;
  region: string;
  tags: string[];
  discipline: string;
  grade: string;
  round: string;
};

/** 国家线项 */
export type NationalLine = {
  year: number;
  discipline: string;
  degreeType: string;
  totalLine: number | null;
};

/** 统一请求:拆信封,非 0 码抛错。SSR 阶段禁用缓存以拿最新数据。 */
async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { cache: "no-store" });
  if (!res.ok && res.status !== 200) {
    // 404 等也会带信封,继续解析以取 message
  }
  const body = (await res.json()) as Envelope<T>;
  if (body.code !== 0) {
    throw new Error(body.message ?? `请求失败 code=${body.code}`);
  }
  return body.data;
}

/** shortName → short 映射 */
function mapUniv(u: ApiUniversity): University {
  const { shortName, ...rest } = u;
  return { ...rest, short: shortName };
}

export const api = {
  /** 院校列表 / 搜索 */
  async universities(params: { q?: string; region?: string; tag?: string; page?: number; size?: number } = {}): Promise<University[]> {
    return (await this.universitiesPage(params)).items;
  },

  /** 院校列表 / 搜索(带分页元信息:total/page/size) */
  async universitiesPage(params: { q?: string; region?: string; tag?: string; page?: number; size?: number } = {}): Promise<{ items: University[]; total: number; page: number; size: number }> {
    const qs = new URLSearchParams();
    if (params.q) qs.set("q", params.q);
    if (params.region) qs.set("region", params.region);
    if (params.tag) qs.set("tag", params.tag);
    qs.set("page", String(params.page ?? 1));
    qs.set("size", String(params.size ?? 50));
    const data = await get<PageData<ApiUniversity>>(`/universities?${qs}`);
    return { items: data.items.map(mapUniv), total: data.total, page: data.page, size: data.size };
  },

  /** 院校详情。404 时返回 null(供页面 notFound()) */
  async university(id: number): Promise<University | null> {
    try {
      return mapUniv(await get<ApiUniversity>(`/universities/${id}`));
    } catch {
      return null;
    }
  },

  /** 录取数据:趋势 + 招生专业表 */
  async admissions(id: number): Promise<{ trend: ScorePoint[]; offerings: Offering[] }> {
    return get(`/universities/${id}/admissions`);
  },

  /** 学科评估 */
  async assessment(id: number): Promise<Assessment[]> {
    return get(`/universities/${id}/assessment`);
  },

  /** 相近院校 */
  async similar(id: number, limit = 3): Promise<University[]> {
    const data = await get<ApiUniversity[]>(`/universities/${id}/similar?limit=${limit}`);
    return data.map(mapUniv);
  },

  /** 按专业反查学校(按评估等级降序)。tag 如 "211" 可选。 */
  async disciplineSearch(name: string, tag?: string): Promise<DisciplineSchool[]> {
    const qs = new URLSearchParams({ name });
    if (tag) qs.set("tag", tag);
    return get<DisciplineSchool[]>(`/disciplines/search?${qs}`);
  },

  /** 学科名列表(供联想/下拉) */
  async disciplines(): Promise<string[]> {
    return get<string[]>(`/disciplines`);
  },

  /** 国家线:按学科门类(可选年份) */
  async nationalLines(discipline: string, year?: number): Promise<NationalLine[]> {
    const qs = new URLSearchParams({ discipline });
    if (year) qs.set("year", String(year));
    return get<NationalLine[]>(`/national-lines?${qs}`);
  },
};

/** 管理员录取数据录入请求。数值留空(undefined)= NULL,不写 0。 */
export type AdmissionUpsertRequest = {
  univCode: string;
  majorName: string;
  degreeType: string;
  college: string;
  year: number;
  scoreLineTotal?: number;
  planCount?: number;
  appliedCount?: number;
  enrolledCount?: number;
  recommendedCnt?: number;
  applyAdmitRatio?: number;
  sourceNote: string;
};

/** 管理员录入结果 */
export type AdmissionUpsertResponse = {
  admissionId: number;
  offeringId: number;
  universityId: number;
  majorId: number;
  action: "created" | "updated";
  applyAdmitRatio: number | null;
  verified: boolean;
};

/**
 * 管理员录入/更新录取数据(需 ADMIN 的 Bearer token)。
 * 后端 POST /api/admin/admissions,verified=TRUE 直接展示。
 */
export async function adminUpsertAdmission(
  req: AdmissionUpsertRequest,
  token: string,
): Promise<AdmissionUpsertResponse> {
  const res = await fetch(`${BASE}/admin/admissions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(req),
  });
  if (res.status === 401 || res.status === 403) {
    throw new Error("无权限:仅管理员可录入");
  }
  const env = (await res.json()) as Envelope<AdmissionUpsertResponse>;
  if (env.code !== 0) {
    throw new Error(env.message ?? `录入失败 code=${env.code}`);
  }
  return env.data;
}

/** 文档上传入库结果(后端把 RAG 的 JSON 作为字符串放在 data 里) */
export type DocumentIngestResult = {
  filename: string;
  file_id: number;
  chunks: number;
  status: string;
};

/**
 * 管理员上传文档(PDF/Word/Excel)入 RAG 知识库(需 ADMIN token)。
 * 后端 POST /api/admin/documents(multipart),同步解析切块,返回切块数。
 */
export async function adminUploadDocument(
  file: File,
  sourceNote: string,
  token: string,
): Promise<DocumentIngestResult> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("sourceNote", sourceNote);
  const res = await fetch(`${BASE}/admin/documents`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` }, // 不设 Content-Type,浏览器自动带 boundary
    body: fd,
  });
  if (res.status === 401 || res.status === 403) {
    throw new Error("无权限:仅管理员可上传");
  }
  const env = (await res.json()) as Envelope<string>;
  if (env.code !== 0) {
    throw new Error(env.message ?? `上传失败 code=${env.code}`);
  }
  // 后端 data 是 RAG 返回的 JSON 字符串,再解析一层
  return JSON.parse(env.data) as DocumentIngestResult;
}

/** RAG 问答一条引用来源(后端 /api/chat 的 done 事件里透传) */
export type ChatCitation = {
  chunk_id: number;
  source_table: string;
  source_id: number;
  content: string;
};

/** 一轮对话消息;role 与后端 /chat 的 history 契约对齐 */
export type ChatMessage = { role: "user" | "assistant"; content: string };

/** chatStream 的事件回调 */
export type ChatHandlers = {
  /** 每收到一个 token 增量 */
  onToken: (text: string) => void;
  /** 结束:带引用来源与是否 grounded(无数据时 grounded=false) */
  onDone?: (info: { citations: ChatCitation[]; grounded: boolean }) => void;
  /** 出错(网络/后端 error 事件) */
  onError?: (message: string) => void;
};

/**
 * 流式问答:POST /api/chat,读 SSE(event: token/done/error)逐 token 回调。
 * 后端把 Python RAG 服务的流原样透传(见 backend ChatController)。
 * 传 signal 可中断(AbortController)。
 */
export async function chatStream(
  question: string,
  history: ChatMessage[],
  handlers: ChatHandlers,
  signal?: AbortSignal,
): Promise<void> {
  const res = await fetch(`${BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, history }),
    signal,
  });
  if (!res.ok || !res.body) {
    handlers.onError?.(`请求失败(HTTP ${res.status})`);
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  // 按 SSE 规范以空行分隔事件;跨 chunk 用 buffer 累积
  const flush = (block: string) => {
    let event = "message";
    const dataLines: string[] = [];
    for (const line of block.split("\n")) {
      if (line.startsWith("event:")) event = line.slice(6).trim();
      else if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
    }
    if (dataLines.length === 0) return;
    const raw = dataLines.join("\n");
    try {
      const obj = JSON.parse(raw);
      if (event === "token" && typeof obj.text === "string") handlers.onToken(obj.text);
      else if (event === "done") handlers.onDone?.({ citations: obj.citations ?? [], grounded: !!obj.grounded });
      else if (event === "error") handlers.onError?.(obj.detail ?? "服务错误");
    } catch {
      // 忽略无法解析的心跳/注释行
    }
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let sep: number;
    // 事件块以 \n\n 分隔
    while ((sep = buffer.indexOf("\n\n")) !== -1) {
      const block = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      if (block.trim()) flush(block);
    }
  }
  if (buffer.trim()) flush(buffer);
}
