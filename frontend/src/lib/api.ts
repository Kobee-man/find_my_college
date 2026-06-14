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
