/* ============================================================
   研径 · 数据层(类型化 mock)
   对应后端契约见 docs/06-frontend.md。
   切真实 API 时:把下面的同步函数改成 async + fetch('/api/...'),
   页面读取处改 await 即可,类型不变。
   ============================================================ */

export type University = {
  id: number;
  crest: string; // 校徽品牌色
  short: string; // 简称单字
  name: string;
  en: string;
  city: string;
  region: string;
  type: string;
  code: string;
  tags: string[];
  autonomous: boolean;
  csGrade: string; // 计算机学科评估
  csRatio: string; // 报录比
  csLine: number; // 复试线
  enroll: number | null; // 年招生(新采集院校可能缺,为 null)
  premium: string; // 竞争度
  intro: string;
};

export type ScorePoint = { year: number; line: number };
export type Offering = {
  major: string;
  college: string;
  degree: string;
  line: number;
  plan: number;
  ratio: string;
};
export type Assessment = { name: string; grade: string };

const UNIVERSITIES: University[] = [
  { id: 1, crest: "#94070A", short: "北", name: "北京大学", en: "Peking University", city: "北京", region: "华北", type: "综合", code: "10001", tags: ["985", "211", "双一流"], autonomous: true, csGrade: "A", csRatio: "14:1", csLine: 360, enroll: 4100, premium: "极高", intro: "文理基础学科与医学、经济、法学全面领先,人文社科报考热度常年居首。" },
  { id: 2, crest: "#660874", short: "清", name: "清华大学", en: "Tsinghua University", city: "北京", region: "华北", type: "综合", code: "10003", tags: ["985", "211", "双一流"], autonomous: true, csGrade: "A+", csRatio: "13:1", csLine: 365, enroll: 3800, premium: "极高", intro: "工科见长的顶尖学府,计算机、电子、自动化等学科长期位列全国第一档。" },
  { id: 3, crest: "#003F88", short: "浙", name: "浙江大学", en: "Zhejiang University", city: "杭州", region: "华东", type: "综合", code: "10335", tags: ["985", "211", "双一流"], autonomous: true, csGrade: "A", csRatio: "11:1", csLine: 350, enroll: 6200, premium: "较高", intro: "学科门类齐全,工科与农学、光学工程实力突出,招生规模位居全国前列。" },
  { id: 4, crest: "#0F4C3A", short: "复", name: "复旦大学", en: "Fudan University", city: "上海", region: "华东", type: "综合", code: "10246", tags: ["985", "211", "双一流"], autonomous: true, csGrade: "A", csRatio: "12:1", csLine: 355, enroll: 4300, premium: "极高", intro: "文理医并重,新闻、经济、临床医学优势显著。" },
  { id: 5, crest: "#1B3A6B", short: "交", name: "上海交通大学", en: "SJTU", city: "上海", region: "华东", type: "综合", code: "10248", tags: ["985", "211", "双一流"], autonomous: true, csGrade: "A+", csRatio: "15:1", csLine: 360, enroll: 4600, premium: "极高", intro: "工科与医学双强,机械、船舶、电子信息口碑领先。" },
  { id: 6, crest: "#0E5E3E", short: "华", name: "华中科技大学", en: "HUST", city: "武汉", region: "华中", type: "理工", code: "10487", tags: ["985", "211", "双一流"], autonomous: false, csGrade: "A", csRatio: "9:1", csLine: 335, enroll: 7200, premium: "中等", intro: "工科与医学实力雄厚,光电、机械、计算机招生规模大,性价比高。" },
  { id: 7, crest: "#7A1F2B", short: "东", name: "东南大学", en: "Southeast University", city: "南京", region: "华东", type: "理工", code: "10286", tags: ["985", "211", "双一流"], autonomous: false, csGrade: "A-", csRatio: "7:1", csLine: 320, enroll: 5400, premium: "中等", intro: "建筑、电子、信息与通信工程国内顶尖,地处华东录取机会较友好。" },
  { id: 8, crest: "#5A3E8C", short: "南", name: "南京理工大学", en: "NJUST", city: "南京", region: "华东", type: "理工", code: "10288", tags: ["211", "双一流"], autonomous: false, csGrade: "B+", csRatio: "5:1", csLine: 310, enroll: 4800, premium: "较低", intro: "兵器科学与技术全国领先,计算机、自动化报录比友好,适合稳妥报考。" },
];

const SCORE_TREND: Record<number, ScorePoint[]> = {
  1: [
    { year: 2019, line: 335 }, { year: 2020, line: 340 }, { year: 2021, line: 338 },
    { year: 2022, line: 350 }, { year: 2023, line: 355 }, { year: 2024, line: 360 },
  ],
};

const OFFERINGS: Record<number, Offering[]> = {
  1: [
    { major: "计算机科学与技术", college: "信息科学技术学院", degree: "学硕", line: 360, plan: 42, ratio: "14:1" },
    { major: "软件工程", college: "软件与微电子学院", degree: "专硕", line: 335, plan: 120, ratio: "7:1" },
    { major: "金融", college: "光华管理学院", degree: "专硕", line: 385, plan: 30, ratio: "22:1" },
    { major: "新闻与传播", college: "新闻与传播学院", degree: "专硕", line: 375, plan: 25, ratio: "18:1" },
  ],
};

const ASSESSMENT: Record<number, Assessment[]> = {
  1: [
    { name: "数学", grade: "A+" }, { name: "中国语言文学", grade: "A+" },
    { name: "计算机科学与技术", grade: "A" }, { name: "经济学", grade: "A" },
    { name: "临床医学", grade: "A-" },
  ],
};

export const DB = {
  universities: (): University[] => UNIVERSITIES.slice(),
  university: (id: number): University | null =>
    UNIVERSITIES.find((u) => u.id === id) ?? null,
  search: (opts: { region?: string; tag?: string } = {}): University[] =>
    UNIVERSITIES.filter((u) => {
      if (opts.region && opts.region !== "全部" && u.region !== opts.region) return false;
      if (opts.tag && !u.tags.includes(opts.tag)) return false;
      return true;
    }),
  scoreTrend: (id: number): ScorePoint[] => SCORE_TREND[id] ?? SCORE_TREND[1],
  offerings: (id: number): Offering[] => OFFERINGS[id] ?? OFFERINGS[1],
  assessment: (id: number): Assessment[] => ASSESSMENT[id] ?? ASSESSMENT[1],
};
