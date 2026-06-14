import Link from "next/link";
import Reveal from "@/components/Reveal";
import Crest from "@/components/Crest";
import { api } from "@/lib/api";
import ChatSection from "@/components/home/ChatSection";
import RecommendSection from "@/components/home/RecommendSection";

export default async function Home() {
  const all = await api.universities({ size: 5 });
  const top3 = all.slice(0, 3);
  const row2 = all.slice(3, 5);

  return (
    <main>
      {/* Hero */}
      <section className="mesh-bg min-h-[100dvh] flex items-center pt-28 pb-20">
        <div className="mx-auto max-w-6xl px-5 grid lg:grid-cols-12 gap-12 items-center w-full">
          <div className="lg:col-span-7">
            <span className="tag inline-flex items-center gap-2 rounded-full bg-accent-soft text-accent px-3 py-1 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-accent" />覆盖 138 所院校 · 近 6 年真实数据
            </span>
            <h1 className="mt-6 font-serif font-black leading-[1.08] text-5xl md:text-6xl tracking-tight">
              把择校这件事,<br />交给<span className="text-accent">数据</span>和会查证的 AI。
            </h1>
            <p className="mt-6 text-ink/60 text-lg leading-relaxed max-w-xl">
              分数线、报录比、招生人数、学科评估,一处查全。再用对话式 AI 把零散数据讲清楚,每个结论都附来源。
            </p>
            <div className="mt-8 flex items-center gap-2 rounded-2xl bg-white hairline p-2 shadow-[0_18px_40px_-28px_rgba(27,26,23,0.4)] max-w-xl">
              <span className="pl-3 text-ink/30 text-lg">⌕</span>
              <input
                type="text"
                placeholder="搜学校、专业,或直接问「北大计算机报录比多少」"
                className="flex-1 bg-transparent outline-none text-sm placeholder:text-ink/35 py-2"
              />
              <Link href="/search" className="rounded-xl bg-accent text-white text-sm px-5 py-2.5 hover:bg-accent-deep transition active:scale-[0.98]">
                查询
              </Link>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-ink/45">
              <span>热门:</span>
              {["计算机 学硕", "新闻传播", "应用统计", "法律硕士"].map((t) => (
                <Link key={t} href="/search" className="rounded-full hairline bg-white/60 px-3 py-1 hover:border-accent/40 hover:text-accent transition">
                  {t}
                </Link>
              ))}
            </div>
          </div>

          {/* Bento 数据卡 */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="col-span-2 rounded-2_5xl bg-white hairline card-soft p-5 lift">
              <div className="flex items-center justify-between">
                <span className="tag text-ink/40">报录比趋势 · 计算机(学硕)</span>
                <span className="tag text-accent">2019 → 2024</span>
              </div>
              <div className="mt-4 flex items-end gap-2 h-24">
                {[42, 55, 63, 78, 88, 100].map((h, i) => (
                  <div key={i} className="flex-1 rounded-t-md bg-accent" style={{ height: `${h}%`, opacity: 0.15 + i * 0.17 }} />
                ))}
              </div>
              <div className="mt-3 flex justify-between text-[11px] text-ink/40">
                <span>8:1</span><span>报名增速持续高于扩招</span><span>15:1</span>
              </div>
            </div>
            <div className="rounded-2_5xl bg-ink text-white p-5 lift">
              <div className="text-4xl font-serif font-black">A+</div>
              <div className="mt-1 text-xs text-white/55">学科评估最高档<br />一键横向对比</div>
            </div>
            <div className="rounded-2_5xl bg-white hairline card-soft p-5 lift">
              <div className="text-4xl font-serif font-black text-accent">320</div>
              <div className="mt-1 text-xs text-ink/45">近三年复试线<br />中位分</div>
            </div>
          </div>
        </div>
      </section>

      {/* 院校速览 */}
      <section id="schools" className="mx-auto max-w-6xl px-5 py-24">
        <Reveal className="max-w-2xl">
          <h2 className="font-serif font-black text-3xl md:text-4xl tracking-tight">热门院校速览</h2>
          <p className="mt-3 text-ink/55 leading-relaxed">
            点开任意一所,查看招生专业、历年分数线趋势与学科评估。数据均标注年份与来源。
          </p>
        </Reveal>

        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {top3.map((u) => (
            <Reveal as="article" key={u.id} className="group rounded-2_5xl bg-white hairline card-soft p-6 lift">
              <div className="flex items-start gap-4">
                <Crest color={u.crest} char={u.short} size={56} ring />
                <div className="min-w-0">
                  <h3 className="font-serif font-bold text-lg leading-tight">{u.name}</h3>
                  <p className="text-xs text-ink/40 mt-0.5">{u.city} · {u.type}{u.autonomous ? " · 自划线" : ""}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {u.tags.map((t) => (
                      <span key={t} className="tag rounded bg-accent-soft text-accent px-1.5 py-0.5">{t}</span>
                    ))}
                  </div>
                </div>
              </div>
              <p className="mt-4 text-sm text-ink/55 leading-relaxed">{u.intro}</p>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center border-t border-ink/8 pt-4">
                <div><div className="font-serif font-bold text-lg">{u.csGrade}</div><div className="tag text-ink/40">计算机评估</div></div>
                <div><div className="font-serif font-bold text-lg">{u.enroll != null ? u.enroll.toLocaleString() : "—"}</div><div className="tag text-ink/40">年招生</div></div>
                <div><div className="font-serif font-bold text-lg text-accent">{u.premium}</div><div className="tag text-ink/40">竞争度</div></div>
              </div>
            </Reveal>
          ))}
        </div>

        {/* 第二行横向条目 */}
        <div className="mt-5 grid md:grid-cols-2 gap-4">
          {row2.map((u) => (
            <Reveal as="div" key={u.id}>
              <Link href={`/university/${u.id}`} className="group flex items-center gap-4 rounded-2xl bg-white hairline card-soft p-4 lift">
                <Crest color={u.crest} char={u.short} size={48} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-serif font-bold">{u.name}</h3>
                    <span className="tag text-ink/40">{u.city}</span>
                  </div>
                  <p className="text-xs text-ink/50 mt-0.5 truncate">{u.intro}</p>
                </div>
                <span className="text-ink/30 group-hover:text-accent group-hover:translate-x-1 transition">→</span>
              </Link>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-8 text-center">
          <Link href="/search" className="inline-flex items-center gap-2 rounded-full hairline bg-white px-6 py-3 text-sm hover:border-accent/40 hover:text-accent transition lift">
            浏览全部 138 所院校 <span>→</span>
          </Link>
        </Reveal>
      </section>

      <ChatSection />
      <RecommendSection />
    </main>
  );
}
