import Link from "next/link";
import Crest from "@/components/Crest";
import { api } from "@/lib/api";

export default async function SearchPage() {
  const results = await api.universities({ size: 50 });

  return (
    <main>
      <section className="mesh-bg pt-28 pb-10 border-b border-ink/8">
        <div className="mx-auto max-w-6xl px-5">
          <h1 className="font-serif font-black text-3xl tracking-tight">院校库</h1>
          <p className="mt-2 text-ink/50 text-sm">共收录 138 所院校 · 支持按地区、层次、学科强度筛选</p>
          <div className="mt-6 flex items-center gap-2 rounded-2xl bg-white hairline p-2 shadow-[0_18px_40px_-28px_rgba(27,26,23,0.4)] max-w-2xl">
            <span className="pl-3 text-ink/30 text-lg">⌕</span>
            <input type="text" defaultValue="计算机" className="flex-1 bg-transparent outline-none text-sm placeholder:text-ink/35 py-2" placeholder="搜索学校或专业" />
            <button className="rounded-xl bg-accent text-white text-sm px-5 py-2.5 hover:bg-accent-deep transition active:scale-[0.98]">查询</button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10 grid lg:grid-cols-12 gap-8">
        {/* 筛选侧栏 */}
        <aside className="lg:col-span-3">
          <div className="lg:sticky lg:top-24 space-y-6">
            <div className="rounded-2xl bg-white hairline card-soft p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">筛选</h3>
                <button className="tag text-accent hover:underline">重置</button>
              </div>
              <div className="mt-4">
                <div className="tag text-ink/40 mb-2">地区</div>
                <div className="flex flex-wrap gap-1.5">
                  {["全部", "北京", "上海", "江苏", "广东"].map((r, i) => (
                    <button key={r} className={`tag rounded-full px-3 py-1 transition ${i === 0 ? "bg-accent text-white" : "hairline hover:border-accent/40 hover:text-accent"}`}>{r}</button>
                  ))}
                </div>
              </div>
              <div className="mt-5">
                <div className="tag text-ink/40 mb-2">院校层次</div>
                {[["985", true], ["211", true], ["双一流", false], ["自划线", false]].map(([l, c]) => (
                  <label key={l as string} className="flex items-center gap-2 text-sm py-1 cursor-pointer">
                    <input type="checkbox" defaultChecked={c as boolean} className="accent-accent" /> {l}
                  </label>
                ))}
              </div>
              <div className="mt-5">
                <div className="tag text-ink/40 mb-2">学科评估 ≥</div>
                <select className="w-full hairline bg-paper rounded-lg text-sm px-3 py-2 outline-none">
                  <option>不限</option><option>A 类</option><option>B+ 及以上</option>
                </select>
              </div>
            </div>
          </div>
        </aside>

        {/* 结果列表 */}
        <div className="lg:col-span-9">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-ink/50">找到 <b className="text-ink">{results.length}</b> 所匹配院校</p>
            <select className="hairline bg-white rounded-lg text-sm px-3 py-2 outline-none text-ink/70">
              <option>按学科强度排序</option><option>按报录比排序</option><option>按招生规模排序</option>
            </select>
          </div>
          <div className="space-y-3">
            {results.map((u) => (
              <Link key={u.id} href={`/university/${u.id}`} className="group flex items-center gap-4 rounded-2xl bg-white hairline card-soft p-4 lift">
                <Crest color={u.crest} char={u.short} size={52} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-serif font-bold text-lg">{u.name}</h3>
                    {u.tags.map((t) => (
                      <span key={t} className="tag rounded bg-accent-soft text-accent px-1.5 py-0.5">{t}</span>
                    ))}
                  </div>
                  <p className="tag text-ink/40 mt-1">{u.city} · {u.type}</p>
                </div>
                <div className="hidden sm:flex items-center gap-6 text-center shrink-0">
                  <div><div className="font-serif font-bold">{u.csGrade}</div><div className="tag text-ink/40">计算机评估</div></div>
                  <div><div className="font-serif font-bold text-accent">{u.csRatio}</div><div className="tag text-ink/40">报录比</div></div>
                </div>
                <span className="text-ink/30 group-hover:text-accent group-hover:translate-x-1 transition shrink-0">→</span>
              </Link>
            ))}
          </div>

          <div className="mt-8 flex justify-center items-center gap-1.5 text-sm">
            <button className="w-9 h-9 rounded-lg hairline bg-white hover:border-accent/40 transition">‹</button>
            <button className="w-9 h-9 rounded-lg bg-accent text-white">1</button>
            <button className="w-9 h-9 rounded-lg hairline bg-white hover:border-accent/40 hover:text-accent transition">2</button>
            <button className="w-9 h-9 rounded-lg hairline bg-white hover:border-accent/40 hover:text-accent transition">3</button>
            <button className="w-9 h-9 rounded-lg hairline bg-white hover:border-accent/40 transition">›</button>
          </div>
        </div>
      </section>
    </main>
  );
}
