import Link from "next/link";
import Reveal from "@/components/Reveal";
import Crest from "@/components/Crest";

export default function RecommendSection() {
  return (
    <section id="recommend" className="mx-auto max-w-6xl px-5 py-24">
      <Reveal className="max-w-2xl">
        <h2 className="font-serif font-black text-3xl md:text-4xl tracking-tight">填一次背景,推一批合适的院校</h2>
        <p className="mt-3 text-ink/55 leading-relaxed">
          基于分数匹配度、报录比、地域偏好与学科评估综合打分,给出冲稳保三档建议,每条都讲清推荐理由。
        </p>
      </Reveal>

      <div className="mt-10 grid lg:grid-cols-3 gap-5">
        <Reveal as="div" className="rounded-2_5xl bg-ink text-white p-6 lift">
          <div className="text-xs text-white/50 tag">第一步</div>
          <h3 className="mt-2 font-serif font-bold text-xl">说说你的情况</h3>
          <p className="mt-2 text-sm text-white/60 leading-relaxed">本科层次、目标专业、估分、想去的城市与冲稳保倾向。</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {["双非", "计算机", "估分 350", "华东"].map((t) => (
              <span key={t} className="tag rounded-full bg-white/10 px-3 py-1">{t}</span>
            ))}
          </div>
        </Reveal>

        <Reveal as="div" className="rounded-2_5xl bg-white hairline card-soft p-6 lift">
          <div className="text-xs text-accent tag">第二步</div>
          <h3 className="mt-2 font-serif font-bold text-xl">综合打分排序</h3>
          <p className="mt-2 text-sm text-ink/55 leading-relaxed">系统按多维权重为每所院校打分,并标出竞争风险。</p>
          <div className="mt-4 space-y-2.5">
            {[["分数匹配", 88], ["录取机会", 72], ["地域契合", 95]].map(([label, v]) => (
              <div key={label as string}>
                <div className="flex justify-between text-xs mb-1"><span>{label}</span><span className="text-accent">{v}</span></div>
                <div className="h-1.5 rounded-full bg-accent-soft"><div className="h-full rounded-full bg-accent" style={{ width: `${v}%` }} /></div>
              </div>
            ))}
          </div>
        </Reveal>

        <Reveal as="div" className="rounded-2_5xl bg-white hairline card-soft p-6 lift">
          <div className="text-xs text-accent tag">第三步</div>
          <h3 className="mt-2 font-serif font-bold text-xl">拿到带理由的清单</h3>
          <div className="mt-4 space-y-2.5">
            <div className="flex items-center gap-3 rounded-xl bg-paper hairline p-2.5">
              <Crest color="#94070A" char="东" size={34} />
              <div className="flex-1 min-w-0"><div className="text-sm font-medium">东南大学</div><div className="tag text-ink/45">分数贴合 · 推荐冲刺</div></div>
              <span className="tag rounded-full bg-red-50 text-red-700 px-2 py-0.5">冲</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-paper hairline p-2.5">
              <Crest color="#0F4C3A" char="南" size={34} />
              <div className="flex-1 min-w-0"><div className="text-sm font-medium">南京理工大学</div><div className="tag text-ink/45">报录比友好 · 较稳</div></div>
              <span className="tag rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5">稳</span>
            </div>
          </div>
        </Reveal>
      </div>

      <Reveal className="mt-10 rounded-2_5xl bg-accent text-white p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden relative">
        <div className="relative z-10">
          <h3 className="font-serif font-black text-2xl md:text-3xl">现在就开始你的择校</h3>
          <p className="mt-2 text-white/70 text-sm">免费查询全部院校数据,AI 问答与推荐无需付费。</p>
        </div>
        <Link href="/recommend" className="relative z-10 group flex items-center gap-2 rounded-full bg-white text-accent pl-6 pr-2 py-2.5 font-medium active:scale-[0.98] transition shrink-0">
          免费开始 <span className="grid place-items-center w-8 h-8 rounded-full bg-accent text-white group-hover:translate-x-0.5 transition">→</span>
        </Link>
        <div className="absolute -right-10 -top-10 w-56 h-56 rounded-full bg-white/10" />
        <div className="absolute right-20 -bottom-16 w-40 h-40 rounded-full bg-white/5" />
      </Reveal>
    </section>
  );
}
