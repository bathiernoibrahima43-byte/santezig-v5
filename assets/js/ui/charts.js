/** Graphiques SVG faits main : légers, accessibles, adaptés au thème. */
import { html, raw } from "../core/dom.js";

/** Anneau de répartition. segments : [{level, value, label}] */
export function donut(segments, { total, centerLabel } = {}) {
  const sum = total ?? segments.reduce((s, x) => s + x.value, 0);
  const r = 70, c = 2 * Math.PI * r;
  let offset = 0;
  const gap = sum > 0 && segments.filter((s) => s.value).length > 1 ? 2.5 : 0;
  const arcs = segments.map((s) => {
    const len = sum ? (s.value / sum) * c : 0;
    const dash = Math.max(0, len - gap);
    const out = `<circle cx="90" cy="90" r="${r}" data-level="${s.level}" style="stroke:var(--lvl-fill)" stroke-dasharray="${dash} ${c - dash}" stroke-dashoffset="${-offset}"><title>${s.label} : ${s.value}</title></circle>`;
    offset += len;
    return out;
  }).join("");
  const desc = segments.map((s) => `${s.label} ${s.value}`).join(", ");
  return html`
    <svg class="donut" viewBox="0 0 180 180" role="img" aria-label="${desc}">
      <circle cx="90" cy="90" r="${r}" style="stroke:var(--surface-3)" />
      <g transform="rotate(-90 90 90)">${raw(arcs)}</g>
      <text x="90" y="90" text-anchor="middle" font-size="40" font-weight="800">${sum}</text>
      <text x="90" y="114" text-anchor="middle" font-size="13" style="fill:var(--ink-3);font-family:var(--font-body)">${centerLabel || ""}</text>
    </svg>`;
}

/**
 * Colonnes horaires + courbe de prévision en pointillés.
 * points : [{label, value, forecast}]
 */
export function columns(points, { height = 220, peakIndex = -1, ariaLabel = "" } = {}) {
  const W = 720, H = height, padL = 34, padB = 28, padT = 22;
  const max = Math.max(1, ...points.map((p) => Math.max(p.value, p.forecast)));
  const niceMax = Math.ceil(max / 2) * 2 || 2;
  const step = (W - padL) / points.length;
  const bw = Math.min(46, step * 0.56);
  const y = (v) => H - padB - (v / niceMax) * (H - padB - padT);

  const grid = [0, 0.5, 1].map((f) => {
    const v = Math.round(niceMax * f);
    return `<line class="grid" x1="${padL}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${padL - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  }).join("");

  const bars = points.map((p, i) => {
    const x = padL + i * step + (step - bw) / 2;
    const h = H - padB - y(p.value);
    return `<rect class="bar${i === peakIndex ? " is-peak" : ""}" x="${x}" y="${y(p.value)}" width="${bw}" height="${Math.max(0, h)}" rx="6"><title>${p.label} : ${p.value}</title></rect>
      ${p.value ? `<text class="val" x="${x + bw / 2}" y="${y(p.value) - 6}" text-anchor="middle">${p.value}</text>` : ""}
      <text class="axis" x="${x + bw / 2}" y="${H - 8}" text-anchor="middle">${p.label}</text>`;
  }).join("");

  const pts = points.map((p, i) => [padL + i * step + step / 2, y(p.forecast)]);
  const path = pts.map(([x, yy], i) => {
    if (i === 0) return `M${x},${yy}`;
    const [px, py] = pts[i - 1];
    const cx = (px + x) / 2;
    return `C${cx},${py} ${cx},${yy} ${x},${yy}`;
  }).join(" ");
  const dots = pts.map(([x, yy]) => `<circle class="forecast-dot" cx="${x}" cy="${yy}" r="3.5"/>`).join("");

  return html`<svg class="cols" viewBox="0 0 ${W} ${H}" role="img" aria-label="${ariaLabel}" preserveAspectRatio="xMidYMid meet">
    ${raw(grid)}${raw(bars)}<path class="forecast" d="${path}"/>${raw(dots)}
  </svg>`;
}
