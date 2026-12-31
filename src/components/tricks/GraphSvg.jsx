// رسم العلاقة من graph_shape — منحنى حقيقي، محورين مسميين، RTL-safe.
const W = 480, H = 300;
const P = { l: 52, r: 18, t: 22, b: 46 };

function points(kind) {
  const out = [];
  if (kind === 'linear_origin') return [[0, 0], [1, 0.9]];
  if (kind === 'linear_offset') return [[0, 0.22], [1, 0.95]];
  if (kind === 'linear_decreasing') return [[0, 0.95], [1, 0.2]];
  if (kind === 'constant') return [[0, 0.58], [1, 0.58]];
  if (kind === 'threshold') return [[0, 0.06], [0.42, 0.06], [0.42, 0.5], [1, 0.95]];
  for (let i = 0; i <= 64; i++) {
    const x = i / 64;
    if (kind === 'hyperbola') out.push([0.06 + x * 0.94, Math.min(0.94, 0.055 / (0.06 + x * 0.94))]);
    else if (kind === 'inverse_decreasing') out.push([x, 0.9 * (0.085 / (x + 0.085))]);
    else if (kind === 'parabola') out.push([x, 0.1 + 0.85 * x * x]);
    else if (kind === 'exponential_rising') out.push([x, 0.08 + 0.85 * Math.pow(x, 3)]);
    else if (kind === 'saturating') out.push([x, 0.9 - 0.8 * Math.exp(-3 * x)]);
    else if (kind === 'sine') out.push([x, 0.5 + 0.4 * Math.sin(2 * Math.PI * x)]);
    else if (kind === 'resonance_peak') out.push([x, 0.1 + 0.8 * Math.exp(-Math.pow((x - 0.55) / 0.14, 2))]);
    else out.push([x, 0.15 + 0.7 * x]);
  }
  return out;
}

export default function GraphSvg({ kind, xLabel, yLabel, stroke = 'var(--primary, #7FA6FF)' }) {
  if (!kind || kind === 'none') return null;
  const x0 = P.l, x1 = W - P.r, y0 = H - P.b, y1 = P.t;
  const px = (v) => x0 + v * (x1 - x0);
  const py = (v) => y0 - v * (y0 - y1);
  const pts = points(kind);
  const d = 'M ' + pts.map(([a, b]) => `${px(a).toFixed(1)} ${py(b).toFixed(1)}`).join(' L ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="trk-svg" role="img" aria-label={`${yLabel} مقابل ${xLabel}`}>
      <line x1={x0} y1={y0} x2={x1} y2={y0} className="trk-ax" />
      <line x1={x0} y1={y0} x2={x0} y2={y1} className="trk-ax" />
      <path d={d} className="trk-curve" style={{ stroke }} />
      <text x={(x0 + x1) / 2} y={H - 10} className="trk-lb" textAnchor="middle">{xLabel}</text>
      <text x={14} y={(y0 + y1) / 2} className="trk-lb" textAnchor="middle"
            transform={`rotate(-90 14 ${(y0 + y1) / 2})`}>{yLabel}</text>
    </svg>
  );
}
