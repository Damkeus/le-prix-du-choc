/**
 * Mini-visualisations des algorithmes de la section « Sous le capot ». Toutes s'animent à l'entrée dans l'écran
 * (prop `on`) en transform / opacity / stroke-dashoffset, et la plupart tracent les VRAIES données de l'export.
 */
const W = 240;
const H = 120;
const EMBER = "#f4a259";
const DIM = "#3a3d5c";
const SOFT = "#c9c5d8";

const tr = (on: boolean, delay = 0, dur = 900) => ({
  transition: `transform ${dur}ms cubic-bezier(0.16,1,0.3,1) ${delay}ms, opacity ${dur}ms ease ${delay}ms, stroke-dashoffset ${dur * 1.4}ms ease ${delay}ms`,
  opacity: on ? 1 : 0,
});

function Frame({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-28 w-full" role="img" aria-label={label}>
      {children}
    </svg>
  );
}

/** Pseudo-aléatoire stable pour les illustrations (pas Math.random : rendu identique à chaque visite). */
const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

/** k-means (illustration) : des points dispersés rejoignent leur centroïde. */
export function KMeansViz({ on, k }: { on: boolean; k: number }) {
  const centers = Array.from({ length: k }, (_, c) => ({ x: 30 + (c * (W - 60)) / Math.max(1, k - 1), y: 60 + (c % 2 ? -18 : 18) }));
  const colors = ["#f4a259", "#ffbf80", "#c9c5d8", "#9d99b6", "#a8501a"];
  return (
    <Frame label={`k-means : ${k} groupes`}>
      {Array.from({ length: 40 }, (_, i) => {
        const c = i % k;
        const cx = centers[c]!.x + (rnd(i) - 0.5) * 26;
        const cy = centers[c]!.y + (rnd(i + 99) - 0.5) * 26;
        const sx = rnd(i + 7) * W;
        const sy = rnd(i + 13) * H;
        return (
          <circle key={i} r={3} cx={0} cy={0} fill={on ? colors[c % colors.length] : SOFT}
            style={{ transform: `translate(${on ? cx : sx}px, ${on ? cy : sy}px)`, transition: `transform 1.4s cubic-bezier(0.16,1,0.3,1) ${i * 18}ms, fill 0.6s ease ${800 + i * 10}ms` }} />
        );
      })}
      {centers.map((c, i) => (
        <g key={i} style={{ ...tr(on, 1300 + i * 80), transform: `translate(${c.x}px, ${c.y}px) scale(${on ? 1 : 0})` }}>
          <path d="M-6 0H6M0 -6V6" stroke="#ffe2c4" strokeWidth={2} />
        </g>
      ))}
    </Frame>
  );
}

/** Silhouette pour chaque k testé (valeurs réelles), le k retenu en braise. */
export function SilhouetteViz({ on, scan, k }: { on: boolean; scan: { k: number; silhouette: number }[]; k: number }) {
  const max = Math.max(...scan.map((s) => s.silhouette));
  const bw = W / scan.length;
  return (
    <Frame label="Silhouette selon k">
      {scan.map((s, i) => {
        const h = (s.silhouette / max) * 80;
        return (
          <g key={s.k}>
            <rect x={i * bw + bw * 0.25} y={100 - h} width={bw * 0.5} height={h} rx={3} fill={s.k === k ? EMBER : DIM}
              style={{ transformOrigin: `0 100px`, transformBox: "view-box", transform: `scaleY(${on ? 1 : 0})`, transition: `transform 900ms cubic-bezier(0.16,1,0.3,1) ${i * 90}ms` }} />
            <text x={i * bw + bw / 2} y={115} textAnchor="middle" fontSize={10} fill={s.k === k ? EMBER : "#8583a3"} fontFamily="JetBrains Mono">k={s.k}</text>
          </g>
        );
      })}
    </Frame>
  );
}

/** Régression linéaire (OLS) : les vrais points UE-27 et la droite des moindres carrés qui se trace. */
export function RegressionViz({ on, points, slope, intercept, xMax, yMax }: {
  on: boolean; points: { x: number; y: number }[]; slope: number; intercept: number; xMax: number; yMax: number;
}) {
  const sx = (v: number) => 10 + (v / xMax) * (W - 20);
  const sy = (v: number) => H - 10 - (v / yMax) * (H - 20);
  return (
    <Frame label="Régression linéaire sur le nuage UE-27">
      {points.map((p, i) => (
        <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={3} fill={SOFT} style={{ ...tr(on, i * 25), transform: `scale(${on ? 1 : 0})`, transformOrigin: `${sx(p.x)}px ${sy(p.y)}px` }} />
      ))}
      <line x1={sx(0)} y1={sy(intercept)} x2={sx(xMax)} y2={sy(intercept + slope * xMax)} stroke={EMBER} strokeWidth={2.5}
        pathLength={1} strokeDasharray="1" style={{ strokeDashoffset: on ? 0 : 1, transition: "stroke-dashoffset 1.6s ease 700ms" }} />
    </Frame>
  );
}

/** Spearman (illustration) : on compare des rangs, pas des valeurs ; les liens qui se croisent font baisser ρ. */
export function SpearmanViz({ on }: { on: boolean }) {
  const order = [2, 0, 4, 1, 5, 3];
  return (
    <Frame label="Corrélation de rangs">
      {order.map((r, i) => (
        <g key={i}>
          <text x={22} y={18 + i * 17} fontSize={10} fill="#8583a3" fontFamily="JetBrains Mono">{i + 1}</text>
          <text x={W - 28} y={18 + r * 17} fontSize={10} fill="#8583a3" fontFamily="JetBrains Mono">{r + 1}</text>
          <line x1={36} y1={14 + i * 17} x2={W - 36} y2={14 + r * 17} stroke={i % 2 ? SOFT : EMBER} strokeWidth={1.6}
            pathLength={1} strokeDasharray="1" style={{ strokeDashoffset: on ? 0 : 1, transition: `stroke-dashoffset 1s ease ${i * 120}ms` }} />
        </g>
      ))}
    </Frame>
  );
}

/** Corrélations décalées (vraies valeurs) pour k = 0..12, k* en braise. */
export function LagViz({ on, corrs, kStar }: { on: boolean; corrs: (number | null)[]; kStar: number | null }) {
  const bw = W / corrs.length;
  return (
    <Frame label="Corrélation selon le décalage">
      <line x1={0} x2={W} y1={60} y2={60} stroke={DIM} />
      {corrs.map((c, k) => {
        const v = c ?? 0;
        const h = Math.abs(v) * 50;
        return (
          <rect key={k} x={k * bw + 2} y={v >= 0 ? 60 - h : 60} width={bw - 4} height={h} rx={2} fill={k === kStar ? EMBER : v >= 0 ? "#6f717d" : "#4f6fa8"}
            style={{ transformOrigin: "0 60px", transformBox: "view-box", transform: `scaleY(${on ? 1 : 0})`, transition: `transform 800ms cubic-bezier(0.16,1,0.3,1) ${k * 60}ms` }} />
        );
      })}
      <text x={2} y={116} fontSize={9} fill="#8583a3" fontFamily="JetBrains Mono">k=0</text>
      <text x={W - 2} y={116} fontSize={9} fill="#8583a3" fontFamily="JetBrains Mono" textAnchor="end">k=12</text>
    </Frame>
  );
}

/** Série et moyenne : une série très persistante (ici, le vrai TTF rebasé) que l'ADF ne juge pas stationnaire. */
export function SeriesViz({ on, values, smooth }: { on: boolean; values: number[]; smooth?: number[] }) {
  const all = [...values, ...(smooth ?? [])];
  const min = Math.min(...all);
  const max = Math.max(...all);
  const path = (vs: number[]) => vs.map((v, i) => `${i ? "L" : "M"}${((i / (vs.length - 1)) * (W - 10) + 5).toFixed(1)},${(H - 10 - ((v - min) / (max - min || 1)) * (H - 20)).toFixed(1)}`).join(" ");
  return (
    <Frame label="Série temporelle">
      <path d={path(values)} fill="none" stroke={smooth ? "#6f717d" : EMBER} strokeWidth={smooth ? 1.5 : 2}
        pathLength={1} strokeDasharray="1" style={{ strokeDashoffset: on ? 0 : 1, transition: "stroke-dashoffset 1.8s ease" }} />
      {smooth && (
        <path d={path(smooth)} fill="none" stroke={EMBER} strokeWidth={2.5}
          pathLength={1} strokeDasharray="1" style={{ strokeDashoffset: on ? 0 : 1, transition: "stroke-dashoffset 1.8s ease 600ms" }} />
      )}
    </Frame>
  );
}

/** Algorithme hongrois : chaque groupe reçoit le nom qui lui correspond le mieux (vrais noms de profils). */
export function HungarianViz({ on, names }: { on: boolean; names: string[] }) {
  const n = names.length;
  const yy = (i: number) => 12 + i * ((H - 24) / Math.max(1, n - 1));
  const perm = names.map((_, i) => (i * 2 + 1) % n);
  return (
    <Frame label="Affectation optimale groupes → noms">
      {names.map((name, i) => (
        <g key={name}>
          <circle cx={14} cy={yy(i)} r={5} fill={EMBER} />
          <line x1={20} y1={yy(i)} x2={120} y2={yy(perm[i] ?? i)} stroke={SOFT} strokeWidth={1.3}
            pathLength={1} strokeDasharray="1" style={{ strokeDashoffset: on ? 0 : 1, transition: `stroke-dashoffset 900ms ease ${i * 150}ms` }} />
          <text x={126} y={yy(i) + 3.5} fontSize={9} fill={SOFT}>{name.length > 24 ? `${name.slice(0, 23)}…` : name}</text>
        </g>
      ))}
    </Frame>
  );
}

/** Contributions empilées (vraies, zone euro) et inflation publiée : la somme retombe sur la ligne. */
export function ContribViz({ on, stacks, published, colors }: { on: boolean; stacks: number[][]; published: number[]; colors: string[] }) {
  const max = Math.max(...stacks.map((s) => s.filter((v) => v > 0).reduce((a, b) => a + b, 0)), ...published);
  const min = Math.min(0, ...stacks.map((s) => s.filter((v) => v < 0).reduce((a, b) => a + b, 0)));
  const y = (v: number) => H - 10 - ((v - min) / (max - min || 1)) * (H - 20);
  const bw = (W - 10) / stacks.length;
  return (
    <Frame label="Contributions empilées">
      {stacks.map((s, i) => {
        let pos = 0;
        let neg = 0;
        return s.map((v, j) => {
          const base = v >= 0 ? pos : neg;
          const top = base + v;
          if (v >= 0) pos = top; else neg = top;
          return (
            <rect key={`${i}-${j}`} x={5 + i * bw + 1} y={Math.min(y(base), y(top))} width={bw - 2} height={Math.abs(y(base) - y(top))} fill={colors[j]}
              style={{ ...tr(on, i * 40 + j * 20, 700) }} />
          );
        });
      })}
      <path d={published.map((v, i) => `${i ? "L" : "M"}${(5 + i * bw + bw / 2).toFixed(1)},${y(v).toFixed(1)}`).join(" ")} fill="none" stroke="#ece8f4" strokeWidth={2}
        pathLength={1} strokeDasharray="1" style={{ strokeDashoffset: on ? 0 : 1, transition: "stroke-dashoffset 1.4s ease 900ms" }} />
    </Frame>
  );
}

/** Panier fixe : les parts du budget (vraies pondérations du pays) forment un indice. */
export function BasketViz({ on, shares }: { on: boolean; shares: { value: number; color: string }[] }) {
  const total = shares.reduce((a, b) => a + b.value, 0) || 1;
  let x = 10;
  return (
    <Frame label="Parts du panier">
      {shares.map((s, i) => {
        const w = (s.value / total) * (W - 20);
        const r = <rect key={i} x={x} y={40} width={Math.max(0, w - 2)} height={40} rx={4} fill={s.color}
          style={{ transformOrigin: `${x}px 60px`, transform: `scaleX(${on ? 1 : 0})`, transition: `transform 800ms cubic-bezier(0.16,1,0.3,1) ${i * 120}ms` }} />;
        x += w;
        return r;
      })}
      <text x={W / 2} y={104} textAnchor="middle" fontSize={11} fill={SOFT} fontFamily="JetBrains Mono" style={tr(on, 900)}>L(t) = Σ part × I(t) / I(déc. 2020)</text>
    </Frame>
  );
}
