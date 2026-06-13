import Link from "next/link";

const NAV = [
  { href: "/search", label: "院校库" },
  { href: "/compare", label: "专业对比" },
  { href: "/#chat", label: "AI 问答" },
  { href: "/recommend", label: "智能推荐" },
];

export default function Footer() {
  return (
    <footer className="border-t border-ink/8 bg-paper">
      <div className="mx-auto max-w-6xl px-5 py-12 grid md:grid-cols-4 gap-8 text-sm">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5">
            <span className="grid place-items-center w-8 h-8 rounded-lg bg-accent text-white font-serif font-black">
              研
            </span>
            <span className="font-serif font-bold text-lg">研径</span>
          </div>
          <p className="mt-3 text-ink/45 leading-relaxed max-w-sm">
            考研择校知识库。用真实数据和会查证的 AI,帮你把择校决定做对。
          </p>
        </div>
        <div>
          <div className="font-medium text-ink/70">功能</div>
          <ul className="mt-3 space-y-2 text-ink/45">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="hover:text-accent transition">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="font-medium text-ink/70">数据说明</div>
          <ul className="mt-3 space-y-2 text-ink/45">
            <li>数据来源:研招网、各校研究生院</li>
            <li>仅供参考,请以官方公布为准</li>
            <li>本页为演示 Demo,数据为示例</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ink/8 py-5 text-center text-xs text-ink/35">
        © 2026 研径 · 考研择校知识库 Demo
      </div>
    </footer>
  );
}
