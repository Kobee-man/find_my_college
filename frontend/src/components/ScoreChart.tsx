import type { ScorePoint } from "@/lib/data";

/* 复试线趋势折线图(SVG)。根据数据点动态计算坐标。 */
export default function ScoreChart({ data }: { data: ScorePoint[] }) {
  const W = 600, H = 240, padX = 70, padTop = 40, padBottom = 40;
  // 空数据守卫:新采集院校可能暂无趋势,占位提示而非崩溃
  if (!data || data.length === 0) {
    return (
      <div className="w-full h-56 grid place-items-center text-sm text-ink/40">
        暂无复试线趋势数据
      </div>
    );
  }
  const lines = data.map((d) => d.line);
  const min = Math.min(...lines) - 10;
  const max = Math.max(...lines) + 10;
  const stepX = (W - padX - 40) / (data.length - 1);

  const pts = data.map((d, i) => {
    const x = padX + i * stepX;
    const y = padTop + (1 - (d.line - min) / (max - min)) * (H - padTop - padBottom);
    return { x, y, ...d };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(" ");
  const areaPath = `${linePath} L${pts[pts.length - 1].x.toFixed(0)},${H - padBottom} L${pts[0].x.toFixed(0)},${H - padBottom} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-56">
      {[20, 80, 140, 200].map((y) => (
        <line key={y} x1={padX} y1={y} x2={W - 20} y2={y} stroke="#1B1A17" strokeOpacity="0.06" />
      ))}
      <path d={areaPath} fill="#2B4C8C" fillOpacity="0.07" />
      <path d={linePath} fill="none" stroke="#2B4C8C" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <g fontFamily="var(--font-noto-sans), sans-serif" fontSize="12" fill="#1B1A17">
        {pts.map((p, i) => (
          <g key={p.year}>
            <circle cx={p.x} cy={p.y} r={i === pts.length - 1 ? 5 : 4} fill={i === pts.length - 1 ? "#2B4C8C" : "#fff"} stroke="#2B4C8C" strokeWidth="2.5" />
            <text x={p.x} y={p.y - 12} textAnchor="middle" fontWeight={i === pts.length - 1 ? "700" : "400"} fill={i === pts.length - 1 ? "#2B4C8C" : "#1B1A17"}>{p.line}</text>
          </g>
        ))}
      </g>
      <g fontFamily="var(--font-noto-sans), sans-serif" fontSize="11" fill="#1B1A17" fillOpacity="0.4" textAnchor="middle">
        {pts.map((p) => (
          <text key={p.year} x={p.x} y={H - 18}>{p.year}</text>
        ))}
      </g>
    </svg>
  );
}
