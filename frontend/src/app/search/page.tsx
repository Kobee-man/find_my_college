import Link from "next/link";
import Crest from "@/components/Crest";
import { SearchBar, FilterSidebar } from "@/components/search/SearchFilters";
import Pagination from "@/components/search/Pagination";
import EmptyState from "@/components/search/EmptyState";
import { api } from "@/lib/api";

const PAGE_SIZE = 20;

export default async function SearchPage(props: PageProps<"/search">) {
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const region = typeof sp.region === "string" ? sp.region : "";
  const tag = typeof sp.tag === "string" ? sp.tag : "";
  const page = Math.max(1, Number(sp.page) || 1);

  const { items: results, total } = await api.universitiesPage({
    q: q || undefined,
    region: region || undefined,
    tag: tag || undefined,
    page,
    size: PAGE_SIZE,
  });

  const filtered = Boolean(q || region || tag);

  return (
    <main>
      <section className="mesh-bg pt-28 pb-10 border-b border-ink/8">
        <div className="mx-auto max-w-6xl px-5">
          <h1 className="font-serif font-black text-3xl tracking-tight">院校库</h1>
          <p className="mt-2 text-ink/50 text-sm">
            {filtered ? <>筛选出 {total} 所院校</> : <>共收录 {total} 所院校</>} · 支持按地区、层次筛选
          </p>
          <SearchBar q={q} region={region} tag={tag} />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10 grid lg:grid-cols-12 gap-8">
        {/* 筛选侧栏 */}
        <aside className="lg:col-span-3">
          <div className="lg:sticky lg:top-24 space-y-6">
            <FilterSidebar q={q} region={region} tag={tag} />
          </div>
        </aside>

        {/* 结果列表 */}
        <div className="lg:col-span-9">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-ink/50">
              找到 <b className="text-ink">{total}</b> 所匹配院校
            </p>
          </div>

          {results.length === 0 ? (
            <EmptyState q={q} region={region} tag={tag} />
          ) : (
            <>
              <div className="space-y-3">
                {results.map((u) => (
                  <Link
                    key={u.id}
                    href={`/university/${u.id}`}
                    className="group flex items-center gap-4 rounded-2xl bg-white hairline card-soft p-4 lift"
                  >
                    <Crest color={u.crest} char={u.short} size={52} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-serif font-bold text-lg">{u.name}</h3>
                        {u.tags.map((t) => (
                          <span key={t} className="tag rounded bg-accent-soft text-accent px-1.5 py-0.5">
                            {t}
                          </span>
                        ))}
                      </div>
                      <p className="tag text-ink/40 mt-1">
                        {u.city} · {u.type}
                      </p>
                    </div>
                    <div className="hidden sm:flex items-center gap-6 text-center shrink-0">
                      <div>
                        <div className="font-serif font-bold">{u.csGrade}</div>
                        <div className="tag text-ink/40">计算机评估</div>
                      </div>
                      <div>
                        <div className="font-serif font-bold text-accent">{u.csRatio}</div>
                        <div className="tag text-ink/40">报录比</div>
                      </div>
                    </div>
                    <span className="text-ink/30 group-hover:text-accent group-hover:translate-x-1 transition shrink-0">
                      →
                    </span>
                  </Link>
                ))}
              </div>

              <Pagination total={total} page={page} size={PAGE_SIZE} />
            </>
          )}
        </div>
      </section>
    </main>
  );
}
