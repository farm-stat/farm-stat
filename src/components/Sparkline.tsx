export function Sparkline({
  values,
  width = 240,
  height = 56,
  color = "#059669",
}: {
  values: number[];
  width?: number;
  height?: number;
  color?: string;
}) {
  const clean = values.filter((v) => Number.isFinite(v));
  if (clean.length < 2) {
    return <div className="h-14 rounded-md bg-slate-50" aria-label="Chưa đủ dữ liệu để vẽ biểu đồ" />;
  }

  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const span = max - min || 1;
  const pad = 4;
  const stepX = (width - pad * 2) / (clean.length - 1);

  const points = clean.map((v, i) => {
    const x = pad + i * stepX;
    const y = height - pad - ((v - min) / span) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const areaPath = `M ${pad},${height - pad} L ${points.join(" L ")} L ${width - pad},${height - pad} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} role="img" aria-label="Biểu đồ xu hướng">
      <path d={areaPath} fill={color} opacity={0.08} />
      <polyline points={points.join(" ")} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
