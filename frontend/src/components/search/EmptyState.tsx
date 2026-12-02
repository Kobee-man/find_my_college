import Link from "next/link";

/* 筛选无结果时的空状态。
   摘要当前筛选条件,给一个"清空筛选"出口回到全量列表。 */

export default function EmptyState({
  q = "",
  region = "",
  tag = "",
}: {
  q?: string;
  region?: string;
  tag?: string;
}) {
  const conds: string[] = [];
  if (q) conds.push(`关键词「${q}」`);
  if (region) conds.push(`地区「${region}」`);
  if (tag) conds.push(`层次「${tag}」`);

  return (
    <div className="rounded-2xl bg-white hairline card-soft py-16 px-6 text-center">
      <div className="text-5xl text-ink/15">⌕</div>
      <h3 className="mt-4 font-serif font-bold text-lg">没有符合条件的院校</h3>
      <p className="mt-2 text-sm text-ink/50">
        {conds.length > 0 ? (
          <>当前筛选:{conds.join(" · ")}</>
        ) : (
          <>暂无数据</>
        )}
      </p>
      <p className="mt-1 text-sm text-ink/40">试试减少筛选条件,或换个关键词。</p>
      <Link
        href="/search"
        className="mt-6 inline-block rounded-xl bg-accent text-white text-sm px-5 py-2.5 hover:bg-accent-deep transition active:scale-[0.98]"
      >
        清空筛选
      </Link>
    </div>
  );
}
