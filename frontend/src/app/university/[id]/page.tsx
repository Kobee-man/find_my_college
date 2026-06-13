import Link from "next/link";
import { notFound } from "next/navigation";
import Reveal from "@/components/Reveal";
import Crest from "@/components/Crest";
import ScoreChart from "@/components/ScoreChart";
import { api } from "@/lib/api";

export default async function UniversityPage(props: PageProps<"/university/[id]">) {
  const { id } = await props.params;
  const uid = Number(id);
  const u = await api.university(uid);
  if (!u) notFound();

  // 并行拉取详情页所需数据
  const [admissions, assessment, similar] = await Promise.all([
    api.admissions(uid),
    api.assessment(uid),
    api.similar(uid, 3),
  ]);
  const trend = admissions.trend;
  const offerings = admissions.offerings;

  return (
    <main>
      {/* 头部 */}
      <section className="mesh-bg pt-28 pb-12 border-b border-ink/8">
        <div className="mx-auto max-w-6xl px-5">
          <nav className="text-xs text-ink/40 mb-6 flex items-center gap-2">
            <Link href="/" className="hover:text-accent transition">首页</Link><span>/</span>
            <Link href="/search" className="hover:text-accent transition">院校库</Link><span>/</span>
            <span className="text-ink/70">{u.name}</span>
          </nav>
          <div className="flex flex-col md:flex-row md:items-end gap-6">
            <Crest color={u.crest} char={u.short} size={88} ring />
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-serif font-black text-4xl tracking-tight">{u.name}</h1>
                <span className="text-ink/40 text-sm">{u.en}</span>
              </div>
              <p className="mt-2 text-sm text-ink/50">
                {u.city} · {u.type}类 · 院校代码 {u.code}{u.autonomous ? " · 34 所自划线院校" : ""}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {u.tags.map((t) => (
                  <span key={t} className="tag rounded bg-accent-soft text-accent px-2 py-0.5">{t}</span>
                ))}
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <Link href="/#chat" className="rounded-full bg-ink text-white text-sm px-5 py-2.5 hover:bg-black transition active:scale-95">问 AI 这所学校</Link>
              <button className="rounded-full hairline bg-white text-sm px-5 py-2.5 hover:border-accent/40 hover:text-accent transition">＋ 对比</button>
            </div>
          </div>
        </div>
      </section>

      {/* 概况数据条 */}
      <section className="mx-auto max-w-6xl px-5 -mt-px">
        <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-ink/8 bg-white hairline rounded-2xl card-soft overflow-hidden">
          <Stat value={assessment.length.toString()} label="评估学科" />
          <Stat value={u.enroll.toLocaleString()} label="年招生规模" />
          <Stat value={u.premium} label="整体竞争度" accent />
          <Stat value={u.csRatio} label="计算机报录比" />
        </div>
      </section>

      {/* 主体 */}
      <section className="mx-auto max-w-6xl px-5 py-16 grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-10">
          {/* 趋势 */}
          <Reveal>
            <div className="flex items-end justify-between mb-4">
              <div>
                <h2 className="font-serif font-bold text-2xl">复试线趋势</h2>
                <p className="text-sm text-ink/50 mt-1">计算机科学与技术(学硕) · 近 {trend.length} 年</p>
              </div>
            </div>
            <div className="rounded-2_5xl bg-white hairline card-soft p-6">
              <ScoreChart data={trend} />
              <p className="text-xs text-ink/40 mt-2 text-center">数据来源:{u.name}研究生院公示(示例数据) · 单位:总分</p>
            </div>
          </Reveal>

          {/* 招生专业表 */}
          <Reveal>
            <h2 className="font-serif font-bold text-2xl mb-4">招生专业与录取数据</h2>
            <div className="rounded-2_5xl bg-white hairline card-soft overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[640px]">
                  <thead className="bg-paper text-ink/50 text-xs">
                    <tr className="text-left">
                      <th className="font-medium px-5 py-3">专业 / 院系</th>
                      <th className="font-medium px-3 py-3">类型</th>
                      <th className="font-medium px-3 py-3 text-right">2024 复试线</th>
                      <th className="font-medium px-3 py-3 text-right">计划</th>
                      <th className="font-medium px-3 py-3 text-right">报录比</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/6">
                    {offerings.map((o) => (
                      <tr key={o.major} className="hover:bg-accent-soft/40 transition">
                        <td className="px-5 py-4"><div className="font-medium">{o.major}</div><div className="tag text-ink/40">{o.college}</div></td>
                        <td className="px-3 py-4">
                          <span className={`tag rounded px-2 py-0.5 ${o.degree === "学硕" ? "bg-accent-soft text-accent" : "bg-emerald-50 text-emerald-700"}`}>{o.degree}</span>
                        </td>
                        <td className="px-3 py-4 text-right font-serif font-bold">{o.line}</td>
                        <td className="px-3 py-4 text-right text-ink/60">{o.plan}</td>
                        <td className="px-3 py-4 text-right"><span className="text-accent font-medium">{o.ratio}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="text-xs text-ink/40 mt-3">完整专业目录共 180+ 个招生方向,此处为热门示例。</p>
          </Reveal>
        </div>

        {/* 侧栏 */}
        <aside className="lg:col-span-4 space-y-6">
          <Reveal className="rounded-2_5xl bg-white hairline card-soft p-6">
            <h3 className="font-serif font-bold text-lg">学科评估(第四轮)</h3>
            <div className="mt-4 space-y-3">
              {assessment.map((a) => (
                <div key={a.name} className="flex items-center justify-between">
                  <span className="text-sm">{a.name}</span>
                  <span className={`grid place-items-center w-9 h-6 rounded text-white tag font-bold ${a.grade === "A+" ? "bg-ink" : a.grade === "A" ? "bg-accent" : "bg-accent/70"}`}>{a.grade}</span>
                </div>
              ))}
            </div>
            <a href="#" className="mt-4 inline-block text-sm text-accent hover:underline">查看全部评估学科 →</a>
          </Reveal>

          <Reveal className="rounded-2_5xl bg-white hairline card-soft p-6">
            <h3 className="font-serif font-bold text-lg">初试科目</h3>
            <p className="tag text-ink/40 mt-1">计算机科学与技术(学硕)</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[["101", "思想政治理论"], ["201", "英语(一)"], ["301", "数学(一)"], ["408", "计算机学科专业基础综合"]].map(([code, name]) => (
                <li key={code} className="flex gap-3"><span className="text-accent shrink-0">{code}</span><span>{name}</span></li>
              ))}
            </ul>
          </Reveal>

          <Reveal className="rounded-2_5xl bg-ink text-white p-6">
            <h3 className="font-serif font-bold text-lg">相近院校</h3>
            <div className="mt-4 space-y-3">
              {similar.map((s) => (
                <Link key={s.id} href={`/university/${s.id}`} className="flex items-center gap-3 group">
                  <Crest color={s.crest} char={s.short} size={38} />
                  <div className="flex-1 min-w-0"><div className="text-sm">{s.name}</div><div className="tag text-white/45">{s.city}</div></div>
                  <span className="text-white/40 group-hover:translate-x-1 transition">→</span>
                </Link>
              ))}
            </div>
          </Reveal>
        </aside>
      </section>
    </main>
  );
}

function Stat({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
  return (
    <div className="p-5 text-center">
      <div className={`font-serif font-black text-2xl ${accent ? "text-accent" : ""}`}>{value}</div>
      <div className="tag text-ink/40 mt-1">{label}</div>
    </div>
  );
}
