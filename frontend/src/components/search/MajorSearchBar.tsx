"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/* 按专业搜学校 · 搜索框(客户端)。
   提交把专业名写入 URL ?name=,Server Component 据此取数。
   datalist 提供学科名联想(从后端学科列表)。tag 固定 211(本期范围)。 */

export default function MajorSearchBar({
  initial = "",
  suggestions = [],
}: {
  initial?: string;
  suggestions?: string[];
}) {
  const router = useRouter();
  const [name, setName] = useState(initial);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = name.trim();
    router.push(v ? `/major-search?name=${encodeURIComponent(v)}` : "/major-search");
  }

  return (
    <form
      onSubmit={submit}
      className="mt-6 flex items-center gap-2 rounded-2xl bg-white hairline p-2 shadow-[0_18px_40px_-28px_rgba(27,26,23,0.4)] max-w-2xl"
    >
      <span className="pl-3 text-ink/30 text-lg">⌕</span>
      <input
        type="text"
        list="disc-list"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="flex-1 bg-transparent outline-none text-sm placeholder:text-ink/35 py-2"
        placeholder="输入专业(学科)名,如 计算机科学与技术"
      />
      <datalist id="disc-list">
        {suggestions.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <button
        type="submit"
        className="rounded-xl bg-accent text-white text-sm px-5 py-2.5 hover:bg-accent-deep transition active:scale-[0.98]"
      >
        搜学校
      </button>
    </form>
  );
}
