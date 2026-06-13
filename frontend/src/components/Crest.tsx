/* 圆形校徽:品牌色底 + 白色简称。非官方 logo,离线可渲染、规避版权。 */

export default function Crest({
  color,
  char,
  size = 56,
  ring = false,
}: {
  color: string;
  char: string;
  size?: number;
  ring?: boolean;
}) {
  const fs = Math.round(size * 0.34);
  const cy = (28 + fs * 0.35).toFixed(0);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      className={`rounded-full shrink-0 ${ring ? "crest-ring" : ""}`}
    >
      <circle cx="28" cy="28" r="28" fill={color} />
      {size >= 56 && (
        <circle cx="28" cy="28" r="20" fill="none" stroke="#fff" strokeWidth="1.2" opacity="0.7" />
      )}
      <text
        x="28"
        y={cy}
        textAnchor="middle"
        fill="#fff"
        fontFamily="var(--font-noto-serif), serif"
        fontWeight="900"
        fontSize={fs}
      >
        {char}
      </text>
    </svg>
  );
}
