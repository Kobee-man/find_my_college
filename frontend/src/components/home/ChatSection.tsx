import Reveal from "@/components/Reveal";

export default function ChatSection() {
  return (
    <section id="chat" className="mesh-bg border-y border-ink/8">
      <div className="mx-auto max-w-6xl px-5 py-24 grid lg:grid-cols-12 gap-12 items-center">
        <Reveal className="lg:col-span-5">
          <span className="tag inline-flex items-center gap-2 rounded-full bg-white text-accent hairline px-3 py-1 font-medium">
            RAG 驱动 · 答案带来源
          </span>
          <h2 className="mt-5 font-serif font-black text-3xl md:text-4xl tracking-tight leading-tight">
            不止于查表,<br />更能把数据讲明白。
          </h2>
          <p className="mt-4 text-ink/55 leading-relaxed">
            能查表的走精确查询,模糊的问题交给检索增强的 AI。每条结论都附上对应院校、年份与数据出处,没有数据时如实说明,绝不编造。
          </p>
          <ul className="mt-6 space-y-3 text-sm text-ink/65">
            <li className="flex gap-3"><span className="text-accent">◆</span>跨年份趋势解读,自动对比同专业多所院校</li>
            <li className="flex gap-3"><span className="text-accent">◆</span>结合你的本科背景与估分,给出冲稳保建议</li>
            <li className="flex gap-3"><span className="text-accent">◆</span>每个数字可溯源,点击即可核对原始数据</li>
          </ul>
        </Reveal>

        <Reveal className="lg:col-span-7">
          <div className="rounded-2_5xl bg-white hairline card-soft p-5 md:p-6 space-y-4">
            <div className="flex justify-end">
              <div className="max-w-[80%] rounded-2xl rounded-br-md bg-accent text-white text-sm px-4 py-3 leading-relaxed">
                我本科双非,数学还行,想考计算机学硕,北邮和华科怎么选?
              </div>
            </div>
            <div className="flex gap-3">
              <span className="grid place-items-center w-8 h-8 rounded-full bg-ink text-white text-xs shrink-0 font-serif">研</span>
              <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-paper hairline text-sm px-4 py-3 leading-relaxed text-ink/80">
                <p>两所都强,差异主要在竞争度与城市:</p>
                <p className="mt-2">· <b>华中科技大学</b>:2024 计算机学硕复试线 <b>335</b>,报录比约 <b>9:1</b>,招生规模更大,容错更高。</p>
                <p className="mt-1">· <b>北京邮电大学</b>:同年复试线 <b>340</b>,报录比约 <b>12:1</b>,地处北京、行业资源强,但竞争更激烈。</p>
                <p className="mt-2 text-ink/55">双非背景建议优先华科求稳。需要我拉出近三年两校的分数线趋势对比吗?</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="tag rounded-full bg-accent-soft text-accent px-2 py-0.5">来源:研招网 2024</span>
                  <span className="tag rounded-full bg-accent-soft text-accent px-2 py-0.5">华科研究生院</span>
                  <span className="tag rounded-full bg-accent-soft text-accent px-2 py-0.5">北邮研究生院</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-paper hairline p-2">
              <input className="flex-1 bg-transparent outline-none text-sm placeholder:text-ink/35 px-2 py-1.5" placeholder="继续追问,例如「拉个趋势对比」" />
              <button className="grid place-items-center w-9 h-9 rounded-lg bg-accent text-white hover:bg-accent-deep transition active:scale-95">↑</button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
