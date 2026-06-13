import Link from "next/link";
import Reveal from "@/components/Reveal";
import Crest from "@/components/Crest";

type Rec = { crest: [string, string]; name: string; loc: string; score: number; reason: string };

const REC: Record<string, Rec[]> = {
  冲: [
    { crest: ["#1B3A6B", "交"], name: "上海交通大学", loc: "上海", score: 92, reason: "报录比偏高,但你的数学优势可补" },
    { crest: ["#003F88", "浙"], name: "浙江大学", loc: "杭州", score: 88, reason: "专业实力强,分数线逐年上升" },
  ],
  稳: [
    { crest: ["#0E5E3E", "华"], name: "华中科技大学", loc: "武汉", score: 95, reason: "分数贴合,招生规模大,容错高" },
    { crest: ["#7A1F2B", "东"], name: "东南大学", loc: "南京", score: 90, reason: "地处华东,学科评估 A-,机会大" },
  ],
  保: [
    { crest: ["#5A3E8C", "南"], name: "南京理工大学", loc: "南京", score: 86, reason: "报录比友好,稳妥保底" },
    { crest: ["#A8501E", "合"], name: "合肥工业大学", loc: "合肥", score: 82, reason: "分数富余充足,录取概率高" },
  ],
};

const BANDS: { key: string; cls: string; title: string; desc: string }[] = [
  { key: "冲", cls: "bg-red-100 text-red-700", title: "冲刺院校", desc: "分数略高于你的估分,有挑战" },
  { key: "稳", cls: "bg-emerald-100 text-emerald-700", title: "稳妥院校", desc: "分数匹配度高,录取机会较大" },
  { key: "保", cls: "bg-accent-soft text-accent", title: "保底院校", desc: "分数有富余,稳妥兜底" },
];

export default function RecommendPage() {
  return (
    <main>
      <section className="mesh-bg pt-28 pb-10 border-b border-ink/8">
        <div className="mx-auto max-w-6xl px-5">
          <h1 className="font-serif font-black text-3xl tracking-tight">智能推荐</h1>
          <p className="mt-2 text-ink/50 text-sm">基于分数匹配、报录比、地域偏好与学科评估综合打分,给出冲稳保三档建议。</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12 grid lg:grid-cols-12 gap-8">
        {/* 表单 */}
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-24 rounded-2_5xl bg-white hairline card-soft p-6">
            <h2 className="font-serif font-bold text-xl">你的情况</h2>
            <div className="mt-5 space-y-5">
              <div>
                <label className="tag text-ink/50 block mb-2">本科层次</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {["985/211", "双非一本", "二本"].map((l, i) => (
                    <button key={l} className={`tag rounded-lg py-2 transition ${i === 1 ? "bg-accent text-white" : "hairline hover:border-accent/40"}`}>{l}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="tag text-ink/50 block mb-2">目标专业</label>
                <select className="w-full hairline bg-paper rounded-lg text-sm px-3 py-2.5 outline-none">
                  <option>计算机科学与技术(学硕)</option><option>软件工程(专硕)</option><option>应用统计</option>
                </select>
              </div>
              <div>
                <label className="tag text-ink/50 block mb-2">预估总分 <span className="text-accent font-bold">350</span></label>
                <input type="range" min={270} max={420} defaultValue={350} className="w-full accent-accent" />
                <div className="flex justify-between tag text-ink/35 mt-1"><span>270</span><span>420</span></div>
              </div>
              <div>
                <label className="tag text-ink/50 block mb-2">意向地区</label>
                <div className="flex flex-wrap gap-1.5">
                  {["华东", "华北", "华南", "不限"].map((r, i) => (
                    <button key={r} className={`tag rounded-full px-3 py-1 transition ${i === 0 ? "bg-accent text-white" : "hairline hover:border-accent/40"}`}>{r}</button>
                  ))}
                </div>
              </div>
              <button className="w-full rounded-xl bg-ink text-white py-3 text-sm hover:bg-black transition active:scale-[0.99]">生成推荐</button>
            </div>
          </div>
        </div>

        {/* 结果三档 */}
        <div className="lg:col-span-8 space-y-8">
          {BANDS.map((b) => (
            <Reveal key={b.key}>
              <div className="flex items-center gap-2 mb-3">
                <span className={`grid place-items-center w-7 h-7 rounded-full tag font-bold ${b.cls}`}>{b.key}</span>
                <h3 className="font-serif font-bold text-lg">{b.title}</h3>
                <span className="tag text-ink/40">{b.desc}</span>
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                {REC[b.key].map((s) => (
                  <Link key={s.name} href="/search" className="group rounded-2xl bg-white hairline card-soft p-4 lift block">
                    <div className="flex items-center gap-3">
                      <Crest color={s.crest[0]} char={s.crest[1]} size={46} />
                      <div className="flex-1 min-w-0"><div className="font-serif font-bold">{s.name}</div><div className="tag text-ink/40">{s.loc}</div></div>
                      <div className="text-right"><div className="font-serif font-bold text-accent text-lg">{s.score}</div><div className="tag text-ink/35">匹配分</div></div>
                    </div>
                    <p className="mt-3 text-xs text-ink/55 leading-relaxed border-t border-ink/8 pt-3">{s.reason}</p>
                  </Link>
                ))}
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </main>
  );
}
