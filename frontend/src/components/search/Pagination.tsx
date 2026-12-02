"use client";

import { useSearchParams, useRouter } from "next/navigation";

/* 分页(客户端)。翻页只改 URL 的 page,保留现有 q/region/tag。
   页数多时省略中间:首页、当前页邻近、末页。 */

export default function Pagination({
  total,
  page,
  size,
}: {
  total: number;
  page: number;
  size: number;
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const pageCount = Math.max(1, Math.ceil(total / size));

  if (pageCount <= 1) return null;

  function goto(p: number) {
    const params = new URLSearchParams(sp.toString());
    if (p <= 1) params.delete("page");
    else params.set("page", String(p));
    const qs = params.toString();
    router.push(qs ? `/search?${qs}` : "/search");
  }

  // 生成页码序列:1 … (cur-1, cur, cur+1) … last
  const pages: (number | "…")[] = [];
  const push = (p: number) => pages.push(p);
  push(1);
  const lo = Math.max(2, page - 1);
  const hi = Math.min(pageCount - 1, page + 1);
  if (lo > 2) pages.push("…");
  for (let p = lo; p <= hi; p++) push(p);
  if (hi < pageCount - 1) pages.push("…");
  if (pageCount > 1) push(pageCount);

  const btn = "w-9 h-9 rounded-lg hairline bg-white transition";
  const hover = "hover:border-accent/40 hover:text-accent";

  return (
    <div className="mt-8 flex justify-center items-center gap-1.5 text-sm">
      <button
        type="button"
        onClick={() => goto(page - 1)}
        disabled={page <= 1}
        className={`${btn} ${page <= 1 ? "opacity-40 cursor-not-allowed" : hover}`}
        aria-label="上一页"
      >
        ‹
      </button>

      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className="w-9 h-9 grid place-items-center text-ink/30">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => goto(p)}
            className={
              p === page
                ? "w-9 h-9 rounded-lg bg-accent text-white"
                : `${btn} ${hover}`
            }
            aria-current={p === page ? "page" : undefined}
          >
            {p}
          </button>
        )
      )}

      <button
        type="button"
        onClick={() => goto(page + 1)}
        disabled={page >= pageCount}
        className={`${btn} ${page >= pageCount ? "opacity-40 cursor-not-allowed" : hover}`}
        aria-label="下一页"
      >
        ›
      </button>
    </div>
  );
}
