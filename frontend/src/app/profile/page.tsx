import Link from "next/link";
import Reveal from "@/components/Reveal";
import Crest from "@/components/Crest";
import { DB } from "@/lib/data";

const PROFILE = [
  ["本科层次", "双非一本"], ["本科专业", "软件工程"], ["目标专业", "计算机(学硕)"],
  ["预估总分", "350"], ["意向地区", "华东"], ["风险偏好", "稳"],
];

const HISTORY = [
  ["北大计算机学硕近三年分数线趋势", "2 天前"],
  ["华科和东南大学计算机怎么选", "5 天前"],
  ["双非背景考 985 计算机现实吗", "1 周前"],
];

export default function ProfilePage() {
  const favs = DB.universities().slice(0, 3);

  return (
    <main>
      <section className="mesh-bg pt-28 pb-10 border-b border-ink/8">
        <div className="mx-auto max-w-6xl px-5 flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="crest-ring rounded-full">
            <div className="grid place-items-center w-20 h-20 rounded-full bg-accent text-white font-serif font-black text-3xl">林</div>
          </div>
          <div className="flex-1">
            <h1 className="font-serif font-black text-3xl tracking-tight">林知遥</h1>
            <p className="mt-1 text-sm text-ink/50">考研年份 2027 · 加入于 2026 年 6 月</p>
          </div>
          <Link href="/login" className="rounded-full hairline bg-white text-sm px-5 py-2.5 hover:border-accent/40 hover:text-accent transition self-start">退出登录</Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12 grid lg:grid-cols-12 gap-8">
        {/* 画像 */}
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-24 rounded-2_5xl bg-white hairline card-soft p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif font-bold text-lg">我的择校画像</h2>
              <button className="tag text-accent hover:underline">编辑</button>
            </div>
            <dl className="mt-5 space-y-4 text-sm">
              {PROFILE.map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <dt className="text-ink/45">{k}</dt>
                  <dd className={`font-medium ${k === "预估总分" ? "text-accent" : ""}`}>{v}</dd>
                </div>
              ))}
            </dl>
            <Link href="/recommend" className="mt-6 block text-center rounded-xl bg-ink text-white py-2.5 text-sm hover:bg-black transition">基于画像生成推荐</Link>
          </div>
        </div>

        {/* 收藏 + 历史 */}
        <div className="lg:col-span-8 space-y-10">
          <Reveal>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif font-bold text-2xl">收藏的院校</h2>
              <span className="tag text-ink/40">{favs.length} 所</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {favs.map((u) => (
                <Link key={u.id} href={`/university/${u.id}`} className="group flex items-center gap-3 rounded-2xl bg-white hairline card-soft p-4 lift">
                  <Crest color={u.crest} char={u.short} size={46} />
                  <div className="flex-1 min-w-0"><div className="font-serif font-bold">{u.name}</div><div className="tag text-ink/40">{u.city} · 计算机 {u.csGrade}</div></div>
                  <span className="text-ink/30 group-hover:text-accent group-hover:translate-x-1 transition">→</span>
                </Link>
              ))}
            </div>
          </Reveal>

          <Reveal>
            <h2 className="font-serif font-bold text-2xl mb-4">最近的提问</h2>
            <div className="rounded-2_5xl bg-white hairline card-soft divide-y divide-ink/6">
              {HISTORY.map(([q, t]) => (
                <Link key={q} href="/#chat" className="flex items-center gap-4 px-5 py-4 hover:bg-accent-soft/40 transition group">
                  <span className="text-accent/70 shrink-0">❝</span>
                  <span className="flex-1 text-sm text-ink/75 truncate">{q}</span>
                  <span className="tag text-ink/35 shrink-0">{t}</span>
                  <span className="text-ink/25 group-hover:text-accent group-hover:translate-x-1 transition shrink-0">→</span>
                </Link>
              ))}
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
