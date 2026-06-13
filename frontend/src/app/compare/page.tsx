import Reveal from "@/components/Reveal";
import Crest from "@/components/Crest";

type Col = {
  crest: [string, string];
  name: string;
  loc: string;
  line: string;
  plan: string;
  ratio: string;
  grade: string;
  enroll: string;
  hl: boolean;
};

const COLS: Col[] = [
  { crest: ["#94070A", "北"], name: "北京大学", loc: "北京", line: "360", plan: "42", ratio: "14:1", grade: "A", enroll: "4,100", hl: false },
  { crest: ["#0E5E3E", "华"], name: "华中科技大学", loc: "武汉", line: "335", plan: "95", ratio: "9:1", grade: "A", enroll: "7,200", hl: true },
  { crest: ["#7A1F2B", "东"], name: "东南大学", loc: "南京", line: "320", plan: "60", ratio: "7:1", grade: "A-", enroll: "5,400", hl: false },
];

const METRICS: [string, keyof Col][] = [
  ["2024 复试线", "line"],
  ["报录比", "ratio"],
  ["计划招生", "plan"],
  ["学科评估", "grade"],
  ["年招生规模", "enroll"],
];

export default function ComparePage() {
  return (
    <main>
      <section className="mesh-bg pt-28 pb-10 border-b border-ink/8">
        <div className="mx-auto max-w-6xl px-5">
          <h1 className="font-serif font-black text-3xl tracking-tight">专业横向对比</h1>
          <p className="mt-2 text-ink/50 text-sm">同一专业,多所院校并排看。分数线、报录比、学科评估一目了然。</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="text-sm text-ink/50">当前专业</span>
            <select className="hairline bg-white rounded-lg text-sm px-4 py-2.5 outline-none font-medium">
              <option>计算机科学与技术(学硕)</option><option>软件工程(专硕)</option><option>金融(专硕)</option>
            </select>
            <button className="rounded-lg hairline bg-white text-sm px-4 py-2.5 hover:border-accent/40 hover:text-accent transition">＋ 添加院校</button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <Reveal className="rounded-2_5xl bg-white hairline card-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[760px]">
              <thead>
                <tr className="border-b border-ink/8">
                  <th className="text-left font-medium text-ink/40 tag px-5 py-4 w-40">对比维度</th>
                  {COLS.map((c) => (
                    <th key={c.name} className={`px-4 py-4 ${c.hl ? "bg-accent-soft/40" : ""}`}>
                      <div className="flex flex-col items-center gap-2">
                        <Crest color={c.crest[0]} char={c.crest[1]} size={52} />
                        <div className="text-center">
                          <div className="font-serif font-bold text-base">{c.name}</div>
                          <div className="tag text-ink/40">{c.loc}</div>
                        </div>
                        {c.hl && <span className="tag rounded-full bg-accent text-white px-2 py-0.5">推荐</span>}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/6">
                {METRICS.map(([label, key]) => (
                  <tr key={label}>
                    <td className="px-5 py-4 text-ink/55">{label}</td>
                    {COLS.map((c) => {
                      const strong = (key === "ratio" || key === "line") && c.hl;
                      return (
                        <td key={c.name} className={`px-4 py-4 text-center ${c.hl ? "bg-accent-soft/30" : ""}`}>
                          <span className={`font-serif font-bold text-lg ${strong ? "text-accent" : ""}`}>{c[key] as string}</span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
        <p className="text-xs text-ink/40 mt-3">高亮列为综合竞争性价比推荐。数据为示例,以院校官方公布为准。</p>

        <Reveal className="mt-8 rounded-2_5xl bg-ink text-white p-6 md:p-8 flex flex-col md:flex-row gap-6 items-start">
          <span className="grid place-items-center w-11 h-11 rounded-full bg-white/10 font-serif shrink-0">研</span>
          <div>
            <h3 className="font-serif font-bold text-lg">AI 对比解读</h3>
            <p className="mt-2 text-sm text-white/70 leading-relaxed">
              三所院校中,<b className="text-white">华中科技大学</b>报录比最友好(9:1)且复试线适中,适合求稳;<b className="text-white">北京大学</b>学科评估与平台最强但竞争极高,适合冲刺;<b className="text-white">东南大学</b>分数线最低,是稳妥保底选择。结合你的估分,可优先华科。
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <span className="tag rounded-full bg-white/10 px-2 py-0.5">来源:研招网 2024</span>
              <span className="tag rounded-full bg-white/10 px-2 py-0.5">各校研究生院</span>
            </div>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
