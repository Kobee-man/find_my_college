"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/* 搜索页筛选交互(客户端)。拆为搜索框 + 侧栏两个组件,
   分别放在 hero 区与 aside,通过 URL searchParams 通信(无需共享 React state)。
   后端一次只接受单 region + 单 tag,故均为单选;任何变更都重置 page=1。 */

const REGIONS = ["全部", "华北", "华东", "华中", "华南", "西南", "西北", "东北"];
const TAGS = ["全部", "985", "211", "双一流"];

type Filters = { q: string; region: string; tag: string };

/** 由完整筛选值构造 /search URL,空值删键,不带 page(回第 1 页) */
function buildUrl({ q, region, tag }: Filters): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (region) params.set("region", region);
  if (tag) params.set("tag", tag);
  const qs = params.toString();
  return qs ? `/search?${qs}` : "/search";
}

export function SearchBar({ q = "", region = "", tag = "" }: Partial<Filters>) {
  const router = useRouter();
  const [keyword, setKeyword] = useState(q);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    router.push(buildUrl({ q: keyword, region, tag }));
  }

  return (
    <form
      onSubmit={submit}
      className="mt-6 flex items-center gap-2 rounded-2xl bg-white hairline p-2 shadow-[0_18px_40px_-28px_rgba(27,26,23,0.4)] max-w-2xl"
    >
      <span className="pl-3 text-ink/30 text-lg">⌕</span>
      <input
        type="text"
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        className="flex-1 bg-transparent outline-none text-sm placeholder:text-ink/35 py-2"
        placeholder="搜索学校名称"
      />
      <button
        type="submit"
        className="rounded-xl bg-accent text-white text-sm px-5 py-2.5 hover:bg-accent-deep transition active:scale-[0.98]"
      >
        查询
      </button>
    </form>
  );
}

export function FilterSidebar({ q = "", region = "", tag = "" }: Partial<Filters>) {
  const router = useRouter();

  /** 单选切换:点已选中项取消;"全部"等于取消 */
  function pick(kind: "region" | "tag", value: string, current: string) {
    const cleared = value === "全部" || value === current;
    router.push(buildUrl({ q, region, tag, [kind]: cleared ? "" : value }));
  }

  function group(
    label: string,
    items: string[],
    current: string,
    kind: "region" | "tag",
  ) {
    return (
      <div className="mt-5 first:mt-4">
        <div className="tag text-ink/40 mb-2">{label}</div>
        <div className="flex flex-wrap gap-1.5">
          {items.map((it) => {
            const active = it === "全部" ? !current : current === it;
            return (
              <button
                key={it}
                type="button"
                onClick={() => pick(kind, it, current)}
                className={`tag rounded-full px-3 py-1 transition ${
                  active
                    ? "bg-accent text-white"
                    : "hairline hover:border-accent/40 hover:text-accent"
                }`}
              >
                {it}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white hairline card-soft p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-medium">筛选</h3>
        <button
          type="button"
          onClick={() => router.push("/search")}
          className="tag text-accent hover:underline"
        >
          重置
        </button>
      </div>
      {group("地区", REGIONS, region, "region")}
      {group("院校层次", TAGS, tag, "tag")}
    </div>
  );
}
