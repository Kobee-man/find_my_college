"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { auth, getToken, type UserInfo } from "@/lib/auth";
import {
  adminUpsertAdmission, adminUploadDocument,
  type AdmissionUpsertResponse, type DocumentIngestResult,
} from "@/lib/api";

/** 录取数据录入表单的字段状态。数值字段用 string,提交时解析(空串 = 不传 = NULL)。 */
type FormState = {
  univCode: string;
  majorName: string;
  degreeType: string;
  college: string;
  year: string;
  scoreLineTotal: string;
  planCount: string;
  appliedCount: string;
  enrolledCount: string;
  recommendedCnt: string;
  applyAdmitRatio: string;
  sourceNote: string;
};

const EMPTY: FormState = {
  univCode: "", majorName: "", degreeType: "学硕", college: "", year: "",
  scoreLineTotal: "", planCount: "", appliedCount: "", enrolledCount: "",
  recommendedCnt: "", applyAdmitRatio: "", sourceNote: "",
};

/** 空串 → undefined;否则转数字(交由后端再校验范围) */
function num(v: string): number | undefined {
  const t = v.trim();
  if (!t) return undefined;
  const n = Number(t);
  return Number.isNaN(n) ? undefined : n;
}

export default function AdminPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AdmissionUpsertResponse | null>(null);

  // 文档上传状态
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docNote, setDocNote] = useState("");
  const [docUploading, setDocUploading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [docResult, setDocResult] = useState<DocumentIngestResult | null>(null);

  // 挂载校验:登录 + ADMIN 角色
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const me = await auth.me();
        if (alive) setUser(me);
      } catch {
        if (alive) setUser(null);
      } finally {
        if (alive) setChecking(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  function set<K extends keyof FormState>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    const token = getToken();
    if (!token) { setError("登录已失效,请重新登录"); return; }

    const y = num(form.year);
    if (y === undefined) { setError("年份必填且为数字"); return; }

    setSubmitting(true);
    try {
      const res = await adminUpsertAdmission({
        univCode: form.univCode.trim(),
        majorName: form.majorName.trim(),
        degreeType: form.degreeType.trim(),
        college: form.college.trim(),
        year: y,
        scoreLineTotal: num(form.scoreLineTotal),
        planCount: num(form.planCount),
        appliedCount: num(form.appliedCount),
        enrolledCount: num(form.enrolledCount),
        recommendedCnt: num(form.recommendedCnt),
        applyAdmitRatio: num(form.applyAdmitRatio),
        sourceNote: form.sourceNote.trim(),
      }, token);
      setResult(res);
      // 保留院校/专业上下文,清空年度数值,便于连续录入
      setForm((f) => ({
        ...f, year: "", scoreLineTotal: "", planCount: "", appliedCount: "",
        enrolledCount: "", recommendedCnt: "", applyAdmitRatio: "", sourceNote: "",
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "录入失败");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    setDocError(null);
    setDocResult(null);
    const token = getToken();
    if (!token) { setDocError("登录已失效,请重新登录"); return; }
    if (!docFile) { setDocError("请选择文件"); return; }

    setDocUploading(true);
    try {
      const res = await adminUploadDocument(docFile, docNote.trim(), token);
      setDocResult(res);
      setDocFile(null);
      setDocNote("");
    } catch (err) {
      setDocError(err instanceof Error ? err.message : "上传失败");
    } finally {
      setDocUploading(false);
    }
  }

  if (checking) {
    return <main className="mesh-bg min-h-[100dvh] grid place-items-center"><p className="text-ink/40 text-sm">校验权限中…</p></main>;
  }

  // 未登录 / 非 ADMIN:挡在门外
  if (!user || user.role !== "ADMIN") {
    return (
      <main className="mesh-bg min-h-[100dvh] grid place-items-center px-5">
        <div className="rounded-2_5xl bg-white hairline card-soft p-10 max-w-md text-center">
          <div className="text-5xl text-ink/15">🔒</div>
          <h1 className="mt-4 font-serif font-bold text-xl">仅限管理员</h1>
          <p className="mt-2 text-sm text-ink/50">
            {user ? `当前账号「${user.nickname}」为普通用户,无录入权限。` : "此页面需要管理员登录。"}
          </p>
          <button onClick={() => router.push("/login")} className="mt-6 rounded-xl bg-ink text-white px-6 py-2.5 text-sm hover:bg-black transition">
            去登录
          </button>
        </div>
      </main>
    );
  }

  const field = "w-full hairline bg-paper rounded-xl text-sm px-4 py-3 outline-none focus:border-accent/50 transition";
  const lbl = "tag text-ink/50 block mb-1.5";

  return (
    <main className="mesh-bg min-h-[100dvh] px-5 py-28">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-serif font-black text-2xl tracking-tight">录取数据录入</h1>
            <p className="mt-1.5 text-sm text-ink/50">管理员 {user.nickname} · 录入即标记为已核验,前端立即展示</p>
          </div>
          <span className="tag rounded-full bg-accent-soft text-accent px-3 py-1">ADMIN</span>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 rounded-2_5xl bg-white hairline card-soft p-6 md:p-8 space-y-6">
          {/* 定位:校 + 专业 + 院系 */}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className={lbl}>院校代码 *</label>
              <input value={form.univCode} onChange={(e) => set("univCode", e.target.value)} required className={field} placeholder="如 10001(须已在库)" />
            </div>
            <div>
              <label className={lbl}>年份 *</label>
              <input value={form.year} onChange={(e) => set("year", e.target.value)} required inputMode="numeric" className={field} placeholder="如 2024" />
            </div>
            <div>
              <label className={lbl}>专业名 *</label>
              <input value={form.majorName} onChange={(e) => set("majorName", e.target.value)} required className={field} placeholder="如 计算机科学与技术" />
            </div>
            <div>
              <label className={lbl}>学位类型 *</label>
              <select value={form.degreeType} onChange={(e) => set("degreeType", e.target.value)} className={field}>
                <option value="学硕">学硕</option>
                <option value="专硕">专硕</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className={lbl}>开设院系 *</label>
              <input value={form.college} onChange={(e) => set("college", e.target.value)} required className={field} placeholder="如 信息科学技术学院" />
            </div>
          </div>

          <div className="border-t border-ink/8 pt-6">
            <p className="text-xs text-ink/40 mb-4">年度数据 · 留空表示无数据(不会写 0)</p>
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <label className={lbl}>复试线(0-500)</label>
                <input value={form.scoreLineTotal} onChange={(e) => set("scoreLineTotal", e.target.value)} inputMode="numeric" className={field} placeholder="如 350" />
              </div>
              <div>
                <label className={lbl}>计划招生</label>
                <input value={form.planCount} onChange={(e) => set("planCount", e.target.value)} inputMode="numeric" className={field} placeholder="如 60" />
              </div>
              <div>
                <label className={lbl}>报名人数</label>
                <input value={form.appliedCount} onChange={(e) => set("appliedCount", e.target.value)} inputMode="numeric" className={field} placeholder="如 780" />
              </div>
              <div>
                <label className={lbl}>录取人数</label>
                <input value={form.enrolledCount} onChange={(e) => set("enrolledCount", e.target.value)} inputMode="numeric" className={field} placeholder="如 60" />
              </div>
              <div>
                <label className={lbl}>推免人数</label>
                <input value={form.recommendedCnt} onChange={(e) => set("recommendedCnt", e.target.value)} inputMode="numeric" className={field} placeholder="可选" />
              </div>
              <div>
                <label className={lbl}>报录比(留空自动算)</label>
                <input value={form.applyAdmitRatio} onChange={(e) => set("applyAdmitRatio", e.target.value)} inputMode="decimal" className={field} placeholder="报名/录取" />
              </div>
            </div>
          </div>

          <div>
            <label className={lbl}>来源说明 *(溯源凭证)</label>
            <input value={form.sourceNote} onChange={(e) => set("sourceNote", e.target.value)} required className={field} placeholder="如 北大研究生院官网公示 + 链接" />
          </div>

          {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-4 py-3">{error}</p>}
          {result && (
            <p className="text-sm text-green-700 bg-green-50 rounded-lg px-4 py-3">
              已{result.action === "created" ? "新增" : "更新"} · admissionId={result.admissionId}
              {result.applyAdmitRatio != null && ` · 报录比 ${result.applyAdmitRatio}`} · 已核验展示
            </p>
          )}

          <button type="submit" disabled={submitting} className="w-full rounded-xl bg-ink text-white py-3.5 text-sm hover:bg-black transition active:scale-[0.99] disabled:opacity-50">
            {submitting ? "录入中…" : "录入数据"}
          </button>
        </form>

        {/* 文档知识库上传 */}
        <div className="mt-8">
          <h2 className="font-serif font-black text-xl tracking-tight">文档入知识库</h2>
          <p className="mt-1.5 text-sm text-ink/50">上传 PDF / Word / Excel,自动解析切块向量化,供 AI 问答检索引用</p>

          <form onSubmit={handleUpload} className="mt-5 rounded-2_5xl bg-white hairline card-soft p-6 md:p-8 space-y-5">
            <div>
              <label className={lbl}>选择文件(.pdf / .docx / .xlsx)</label>
              <input
                type="file"
                accept=".pdf,.docx,.xlsx"
                onChange={(e) => { setDocFile(e.target.files?.[0] ?? null); setDocResult(null); setDocError(null); }}
                className="w-full text-sm text-ink/70 file:mr-3 file:rounded-lg file:border-0 file:bg-accent-soft file:text-accent file:px-4 file:py-2 file:text-sm hover:file:bg-accent/15 file:cursor-pointer"
              />
              {docFile && <p className="mt-2 text-xs text-ink/50">已选:{docFile.name}({(docFile.size / 1024).toFixed(0)} KB)</p>}
            </div>
            <div>
              <label className={lbl}>来源说明(可选)</label>
              <input value={docNote} onChange={(e) => setDocNote(e.target.value)} className={field} placeholder="如 北大研究生院 2025 招生简章" />
            </div>

            {docError && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-4 py-3">{docError}</p>}
            {docResult && (
              <p className="text-sm text-green-700 bg-green-50 rounded-lg px-4 py-3">
                已入库「{docResult.filename}」· 切成 {docResult.chunks} 块 · {docResult.status}
              </p>
            )}

            <button type="submit" disabled={docUploading || !docFile} className="w-full rounded-xl bg-accent text-white py-3.5 text-sm hover:bg-accent-deep transition active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed">
              {docUploading ? "解析入库中…(大文档稍候)" : "上传并入库"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
