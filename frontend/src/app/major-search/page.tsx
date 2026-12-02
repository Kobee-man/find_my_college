import Link from "next/link";
import Crest from "@/components/Crest";
import MajorSearchBar from "@/components/search/MajorSearchBar";
import { api } from "@/lib/api";

// 评估等级 → 徽章配色(A 类强调,B/C 渐弱)
function gradeClass(grade: string): string {
  if (grade.startsWith("A")) return "bg-accent text-white";
  if (grade.startsWith("B")) return "bg-accent-soft text-accent";
  return "hairline text-ink/50";
}

export default async function MajorSearchPage(props: PageProps<"/major-search">) {
  const sp = await props.searchParams;
  const name = typeof sp.name === "string" ? sp.name : "";

  // 全部双一流(网站减负后库内即双一流);学科联想列表
  const [schools, disciplines] = await Promise.all([
    name ? api.disciplineSearch(name, "双一流") : Promise.resolve([]),
    api.disciplines().catch(() => [] as string[]),
  ]);

  return (
    <main>
      <section className="mesh-bg pt-28 pb-10 border-b border-ink/8">
        <div className="mx-auto max-w-6xl px-5">
          <h1 className="font-serif font-black text-3xl tracking-tight">按专业搜学校</h1>
          <p className="mt-2 text-ink/50 text-sm">
            输入专业,看哪些双一流院校开设该学科 · 按教育部第四轮学科评估等级排序
          </p>
          <MajorSearchBar initial={name} suggestions={disciplines} />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10">
        {!name ? (
          <div className="rounded-2xl bg-white hairline card-soft py-16 px-6 text-center">
            <div className="text-5xl text-ink/15">🎓</div>
            <h3 className="mt-4 font-serif font-bold text-lg">输入一个专业开始</h3>
            <p className="mt-2 text-sm text-ink/50">
              例如:计算机科学与技术、电子科学与技术、工商管理
            </p>
          </div>
        ) : schools.length === 0 ? (
          <div className="rounded-2xl bg-white hairline card-soft py-16 px-6 text-center">
            <div className="text-5xl text-ink/15">⌕</div>
            <h3 className="mt-4 font-serif font-bold text-lg">没有找到「{name}」的评估学校</h3>
            <p className="mt-2 text-sm text-ink/50">
              试试完整的一级学科名(如「计算机科学与技术」),或换个专业。
            </p>
          </div>
        ) : (
          <>
            <p className="text-sm text-ink/50 mb-4">
              「{name}」共 <b className="text-ink">{schools.length}</b> 所双一流院校开设(按评估等级)
            </p>
            <div className="space-y-3">
              {schools.map((s) => (
                <Link
                  key={s.universityId}
                  href={`/university/${s.universityId}`}
                  className="group flex items-center gap-4 rounded-2xl bg-white hairline card-soft p-4 lift"
                >
                  <Crest color={s.crest} char={s.shortName} size={52} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-serif font-bold text-lg">{s.name}</h3>
                      {s.tags.map((t) => (
                        <span key={t} className="tag rounded bg-accent-soft text-accent px-1.5 py-0.5">
                          {t}
                        </span>
                      ))}
                    </div>
                    <p className="tag text-ink/40 mt-1">
                      {s.city} · {s.discipline}
                    </p>
                  </div>
                  <div className="text-center shrink-0">
                    <div className={`font-serif font-bold text-lg rounded-lg px-3 py-1 ${gradeClass(s.grade)}`}>
                      {s.grade}
                    </div>
                    <div className="tag text-ink/40 mt-1">{s.round}评估</div>
                  </div>
                  <span className="text-ink/30 group-hover:text-accent group-hover:translate-x-1 transition shrink-0">
                    →
                  </span>
                </Link>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
