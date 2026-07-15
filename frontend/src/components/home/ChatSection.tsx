import Reveal from "@/components/Reveal";
import ChatBox from "@/components/home/ChatBox";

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
          <ChatBox />
        </Reveal>
      </div>
    </section>
  );
}
