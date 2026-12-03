// ページ・ストーリー・カード (SVG) の描画。集計済みのデータを受け取って画面を組み立てる。
import type { WrappedData } from "../shared/types.ts";

export function mount(D: WrappedData): void {
  // ---------- helpers ----------
  const $ = (id: string): HTMLElement => {
    const el = document.getElementById(id);
    if (!el) throw new Error(`#${id} not found`);
    return el;
  };
  const n = (v: number) => Number(v).toLocaleString("en-US");
  const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (s: string | number) => String(s).replace(/[&<>"']/g, (c) => ESC[c] ?? c);
  const MONTHS = ["1月","2月","3月","4月","5月","6月","7月","8月","9月","10月","11月","12月"];
  const MONTHS_EN = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
  const WEEK = ["日","月","火","水","木","金","土"];
  const firstChar = (s: string) => Array.from(s)[0] ?? "?";
  const md = (ymd: string) => `${Number(ymd.slice(5, 7))}/${Number(ymd.slice(8, 10))}`;
  const bestMonth = D.byMonth.indexOf(Math.max(...D.byMonth));
  const bestWeekday = D.byWeekday.indexOf(Math.max(...D.byWeekday));
  const busiestLabel = D.busiestDay ? md(D.busiestDay.date) : "-";
  const busiestCount = D.busiestDay?.count ?? 0;

  // ---------- page ----------
  document.title = `${D.user.name} の Backlog Wrapped ${D.year}`;
  $("yearLabel").textContent = String(D.year);
  $("spaceLabel").textContent = D.space;
  document.querySelectorAll(".yr").forEach((e) => (e.textContent = String(D.year)));
  $("generated").textContent = new Date(D.generatedAt).toLocaleString("ja-JP");
  $("avatar").innerHTML = D.user.avatar
    ? `<img src="${esc(D.user.avatar)}" alt="">`
    : `<div class="avatar">${esc(firstChar(D.user.name))}</div>`;
  $("headline").innerHTML = `${esc(D.user.name)} の<br><em>${D.year}</em> in Backlog`;
  $("summary").innerHTML = `
    <span class="chip" style="background:${D.level.color}">${esc(D.level.name)}</span>
    <span>${esc(D.archetype.name)}</span><span>·</span>
    <span>ベスト月は ${MONTHS[bestMonth]}</span><span>·</span>
    <span class="key">WRAPPED-${D.year}</span>`;
  if (D.truncated) {
    $("summary").insertAdjacentHTML("afterend", `<p class="truncated">アクティビティが多すぎたため、取得できた範囲だけを集計しています。</p>`);
  }

  const tiles = [
    { label: "アクティビティ", value: n(D.total), sub: `1日平均 ${D.perDay} 件 · ${D.activeDays} 日稼働`, accent: "var(--green)" },
    { label: "完了にした課題", value: n(D.counts.completed), sub: `起票 ${n(D.counts.issueCreated)} 件`, accent: "var(--s-closed)" },
    { label: "もらったスター", value: `★ ${n(D.stars)}`, sub: "ありがとうの数", accent: "#f5c33b" },
    { label: "一番動いた日", value: busiestLabel, sub: `${n(busiestCount)} 件のアクティビティ`, accent: "var(--s-progress)" },
  ];
  $("tiles").innerHTML = tiles.map((t) => `
    <div class="tile" style="--accent:${t.accent}">
      <div class="label">${t.label}</div><div class="value">${t.value}</div><div class="sub">${t.sub}</div>
    </div>`).join("");

  const bars = (el: HTMLElement, values: number[], labels: string[]) => {
    const max = Math.max(1, ...values);
    const top = values.indexOf(Math.max(...values));
    el.innerHTML = values.map((v, i) => `
      <div class="b ${i === top ? "top" : ""}" title="${labels[i]}: ${n(v)}">
        <i style="height:${(v / max) * 100}%"></i><span>${labels[i]}</span>
      </div>`).join("");
  };
  bars($("monthBars"), D.byMonth, MONTHS.map((m) => m.replace("月", "")));
  bars($("weekBars"), D.byWeekday, WEEK);

  const recap = [
    ["アクティビティ", `${n(D.total)} 件（1日平均 ${D.perDay}）`],
    ["稼働日数", `${D.activeDays} 日`],
    ["課題を起票", `${n(D.counts.issueCreated)} 件`],
    ["課題を完了", `${n(D.counts.completed)} 件`],
    ["課題を更新", `${n(D.counts.issueUpdated)} 回`],
    ["コメント", `${n(D.counts.comment)} 件`],
    ["Git push", `${n(D.counts.push)} 回`],
    ["プルリクエスト", `作成 ${n(D.counts.pr)} · コメント ${n(D.counts.prComment)}`],
    ["Wiki・ドキュメント", `${n(D.counts.wiki + D.counts.document)} 回`],
    ["もらったスター", `★ ${n(D.stars)}`],
    ["一番動いた日", D.busiestDay ? `${md(D.busiestDay.date)}（${n(D.busiestDay.count)} 件）` : "-"],
    ["ベスト月", `${MONTHS[bestMonth]}（${n(D.byMonth[bestMonth])} 件）`],
    ["よく動く曜日", `${WEEK[bestWeekday]}曜日`],
    ["夜ふかし率 (22–5時)", `${D.nightOwl}%`],
    ["タイプ", `${D.archetype.name}`],
    ["レベル", D.level.name],
    ["よく動かしたプロジェクト", D.topProjects.map((p) => esc(p.key)).join(", ") || "-"],
  ];
  $("recap").innerHTML = recap.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");

  // ---------- cards (SVG) ----------
  const FONT = `'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Noto Sans JP', 'Segoe UI', sans-serif`;
  const MONO = `Menlo, monospace`;

  // 実際の描画幅を測って、収まる最大のフォントサイズを返す
  const measureCtx = document.createElement("canvas").getContext("2d");
  const measure = (text: string, size: number, weight = 800, family = FONT): number => {
    if (!measureCtx) return text.length * size * 0.75;
    measureCtx.font = `${weight} ${size}px ${family}`;
    return measureCtx.measureText(text).width;
  };
  const fit = (text: string, maxW: number, maxSize: number, weight = 800): number =>
    Math.min(maxSize, (maxSize * maxW) / measure(text, maxSize, weight));
  const C = { ink: "#0e1613", ink2: "#17221e", ink3: "#22302b", line: "#2c3c36", text: "#eef5f2", muted: "#8fa39b", green: "#42ce9f", greenDeep: "#20a77a", star: "#f5c33b",
    open: "#ed8077", progress: "#4488c5", resolved: "#5eb5a6", closed: "#b0be3c" };

  type TextOpts = { fill?: string; weight?: number; anchor?: "start" | "middle" | "end"; ls?: number; family?: string };
  const T = (x: number, y: number, s: string | number, size: number, { fill = C.text, weight = 700, anchor = "start", ls = 0, family = FONT }: TextOpts = {}) =>
    `<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${esc(s)}</text>`;
  const R = (x: number, y: number, w: number, h: number, r: number, fill: string, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
  // サロゲートペア (絵文字など) を途中で切らないよう、文字単位で数える
  const fitName = (name: string, max: number) => { const cs = Array.from(name); return cs.length > max ? cs.slice(0, max - 1).join("") + "…" : name; };

  type ChartOpts = { bar?: string; top?: string; label?: string; size?: number };
  function monthChart(x: number, y: number, w: number, h: number, { bar = C.ink3, top = C.green, label = C.muted, size = 18 }: ChartOpts = {}): string {
    const max = Math.max(1, ...D.byMonth);
    const gap = w * 0.012, bw = (w - gap * 11) / 12, lh = size * 1.6, ch = h - lh;
    return D.byMonth.map((v, i) => {
      const bh = Math.max(4, (v / max) * ch);
      const bx = x + i * (bw + gap);
      return R(bx, y + ch - bh, bw, bh, Math.min(8, bw / 4), i === bestMonth ? top : bar) +
        T(bx + bw / 2, y + h - size * 0.2, MONTHS_EN[i][0], size, { fill: label, anchor: "middle", weight: 600 });
    }).join("");
  }

  function avatarBadge(cx: number, cy: number, r: number, ring: string): string {
    const clip = `av${Math.round(cx)}${Math.round(cy)}`;
    const inner = D.user.avatar
      ? `<clipPath id="${clip}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><image href="${esc(D.user.avatar)}" x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" clip-path="url(#${clip})" preserveAspectRatio="xMidYMid slice"/>`
      : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.ink3}"/>` + T(cx, cy + r * 0.35, firstChar(D.user.name), r, { anchor: "middle", fill: C.green, weight: 800 });
    return inner + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${ring}" stroke-width="${Math.max(3, r * 0.08)}"/>`;
  }

  const chipW = (label: string, size: number) => measure(label, size) + size * 1.4;
  function chipSvg(x: number, y: number, label: string, color: string, size: number): string {
    const w = chipW(label, size), h = size * 1.75;
    return R(x, y, w, h, h / 2, color) + T(x + w / 2, y + h * 0.69, label, size, { anchor: "middle", fill: "#fff", weight: 800 });
  }

  // ---- Style 1: Ticket (Backlog の課題画面風) ----
  function ticketCard(W: number, H: number): string {
    const s = Math.min(W, H) / 1080;
    const m = 56 * s;
    const cx = m, cy = m, cw = W - m * 2, ch = H - m * 2 - 70 * s;
    let out = R(0, 0, W, H, 0, C.green);
    out += `<pattern id="dots" width="${28 * s}" height="${28 * s}" patternUnits="userSpaceOnUse"><circle cx="${3 * s}" cy="${3 * s}" r="${2.2 * s}" fill="${C.greenDeep}" opacity=".35"/></pattern>` + R(0, 0, W, H, 0, "url(#dots)");
    out += R(cx, cy + 10 * s, cw, ch, 28 * s, "#0b3a2c", 'opacity=".25"');
    out += R(cx, cy, cw, ch, 28 * s, "#ffffff");

    const p = 48 * s;
    let y = cy + p;
    // header row: issue key + status
    const keyW = measure(`WRAPPED-${D.year}`, 24 * s, 800, MONO) + 32 * s, keyH = 44 * s;
    out += R(cx + p, y, keyW, keyH, 8 * s, "#eef7f3") + T(cx + p + 16 * s, y + keyH * 0.7, `WRAPPED-${D.year}`, 24 * s, { fill: C.greenDeep, weight: 800, family: MONO });
    out += chipSvg(cx + p + keyW + 16 * s, y + 2 * s, D.level.name, D.level.color, 22 * s);
    out += T(cx + cw - p, y + keyH * 0.7, `★ ${n(D.stars)}`, 28 * s, { anchor: "end", fill: C.star, weight: 800 });
    y += keyH + 36 * s;

    // title
    out += avatarBadge(cx + p + 44 * s, y + 40 * s, 44 * s, C.green);
    out += T(cx + p + 110 * s, y + 34 * s, `${fitName(D.user.name, 18)} の`, 30 * s, { fill: "#4b5b55" });
    out += T(cx + p + 110 * s, y + 82 * s, `${D.year} 年をふりかえる`, 46 * s, { fill: "#1b2a24", weight: 800 });
    y += 120 * s;
    out += `<line x1="${cx + p}" x2="${cx + cw - p}" y1="${y}" y2="${y}" stroke="#e4ebe8" stroke-width="${2 * s}"/>`;
    y += 12 * s;

    const rows: [string, string, string | null][] = [
      ["種別", D.archetype.name, C.green],
      ["アクティビティ", `${n(D.total)} 件`, null],
      ["完了にした課題", `${n(D.counts.completed)} 件`, null],
      ["コメント", `${n(D.counts.comment)} 件`, null],
      ["一番動いた日", `${busiestLabel}（${n(busiestCount)}件）`, null],
      ["ベスト月", `${MONTHS[bestMonth]}`, null],
      ["夜ふかし率", `${D.nightOwl}%`, null],
    ];
    const chartH = H > W ? 420 * s : W > H ? 250 * s : 170 * s;
    const footH = chartH + 40 * s;
    const twoCol = W > H;
    const perCol = twoCol ? Math.ceil(rows.length / 2) : rows.length;
    const rowH = Math.min((H > W ? 118 : 84) * s, (cy + ch - footH - y) / perCol);
    const colW = twoCol ? (cw - p * 3) / 2 : cw - p * 2;
    rows.forEach(([k, v, color], i) => {
      const col = twoCol ? Math.floor(i / perCol) : 0;
      const ri = twoCol ? i % perCol : i;
      const rx = cx + p + col * (colW + p), ry = y + ri * rowH;
      out += T(rx, ry + rowH * 0.62, k, 24 * s, { fill: "#7b8a84", weight: 600 });
      if (color) out += chipSvg(rx + colW - chipW(v, 24 * s), ry + rowH * 0.62 - 29 * s, v, color, 24 * s);
      else out += T(rx + colW, ry + rowH * 0.64, v, 32 * s, { anchor: "end", fill: "#1b2a24", weight: 800 });
      out += `<line x1="${rx}" x2="${rx + colW}" y1="${ry + rowH}" y2="${ry + rowH}" stroke="#eef2f0" stroke-width="${1.5 * s}"/>`;
    });
    out += monthChart(cx + p, cy + ch - p - chartH + 20 * s, cw - p * 2, chartH - 20 * s, { bar: "#e2ece8", top: C.green, label: "#9aa8a2", size: 18 * s });

    out += T(m, H - m * 0.55, "Backlog Wrapped", 26 * s, { fill: C.ink, weight: 800 });
    out += T(W - m, H - m * 0.55, D.space, 20 * s, { fill: C.ink, anchor: "end", weight: 600 });
    return out;
  }

  // ---- Style 2: Bento (ダークタイル) ----
  function bentoCard(W: number, H: number): string {
    const s = Math.min(W, H) / 1080;
    const m = 56 * s, gap = 18 * s;
    let out = R(0, 0, W, H, 0, C.ink);
    out += `<radialGradient id="glow" cx="85%" cy="0%" r="70%"><stop offset="0" stop-color="${C.green}" stop-opacity=".35"/><stop offset="1" stop-color="${C.green}" stop-opacity="0"/></radialGradient>` + R(0, 0, W, H, 0, "url(#glow)");

    let y = m;
    out += avatarBadge(m + 42 * s, y + 42 * s, 42 * s, C.green);
    out += T(m + 104 * s, y + 32 * s, `BACKLOG WRAPPED ${D.year}`, 20 * s, { fill: C.green, weight: 800, ls: 3 * s });
    out += T(m + 104 * s, y + 76 * s, fitName(D.user.name, 20), 40 * s, { weight: 800 });
    out += chipSvg(W - m - chipW(D.level.name, 22 * s), y + 22 * s, D.level.name, D.level.color, 22 * s);
    y += 84 * s + 36 * s;

    const tiles = [
      { label: "ACTIVITIES", value: n(D.total), sub: `${D.perDay} / 日`, color: C.green, big: true },
      { label: "完了にした課題", value: n(D.counts.completed), sub: `起票 ${n(D.counts.issueCreated)}`, color: C.closed },
      { label: "もらったスター", value: `★${n(D.stars)}`, sub: "ありがとうの数", color: C.star },
      { label: "一番動いた日", value: busiestLabel, sub: `${n(busiestCount)} 件`, color: C.progress },
      { label: "コメント", value: n(D.counts.comment), sub: `PR ${n(D.counts.pr)} · push ${n(D.counts.push)}`, color: C.open },
      { label: "タイプ", value: D.archetype.name, sub: D.archetype.desc, color: C.resolved, text: true },
    ];
    const story = H / W > 1.4;
    const cols = story ? 2 : 3;
    const rowsN = Math.ceil(tiles.length / cols);
    const footH = 40 * s;
    const chartH = story ? 300 * s : W > H ? 190 * s : 0;
    const gridH = H - y - m - footH - (chartH ? chartH + gap : 0);
    const tw = (W - m * 2 - gap * (cols - 1)) / cols, th = (gridH - gap * (rowsN - 1)) / rowsN;
    tiles.forEach((t, i) => {
      const tx = m + (i % cols) * (tw + gap), ty = y + Math.floor(i / cols) * (th + gap);
      out += R(tx, ty, tw, th, 22 * s, t.big ? C.green : C.ink2, t.big ? "" : `stroke="${C.line}" stroke-width="${1.5 * s}"`);
      if (!t.big) out += R(tx, ty + 22 * s, 6 * s, th - 44 * s, 3 * s, t.color);
      const fg = t.big ? C.ink : C.text, mut = t.big ? "#0e3d2d" : C.muted;
      const pad = 28 * s;
      out += T(tx + pad, ty + pad + 18 * s, t.label, 20 * s, { fill: mut, weight: 800, ls: 1.5 * s });
      const vs = fit(t.value, tw - pad * 2, t.text ? th * 0.24 : th * 0.38);
      out += T(tx + pad, ty + th * 0.62 + vs * 0.3, t.value, vs, { fill: fg, weight: 800 });
      out += T(tx + pad, ty + th - pad + 4 * s, t.sub, 19 * s, { fill: mut, weight: 600 });
    });
    if (chartH) {
      const cy = H - m - footH - chartH;
      out += R(m, cy, W - m * 2, chartH, 22 * s, C.ink2, `stroke="${C.line}" stroke-width="${1.5 * s}"`);
      out += T(m + 28 * s, cy + 44 * s, `MONTHLY · BEST ${MONTHS_EN[bestMonth]}`, 20 * s, { fill: C.muted, weight: 800, ls: 1.5 * s });
      out += monthChart(m + 28 * s, cy + 64 * s, W - m * 2 - 56 * s, chartH - 88 * s, { size: 17 * s });
    }
    out += T(m, H - m * 0.7, "Backlog Wrapped", 22 * s, { fill: C.muted, weight: 800 });
    out += T(W - m, H - m * 0.7, D.space, 20 * s, { fill: C.muted, anchor: "end", weight: 600 });
    return out;
  }

  // ---- Style 3: Poster (大きな数字) ----
  function posterCard(W: number, H: number): string {
    const s = Math.min(W, H) / 1080;
    const m = 72 * s;
    let out = R(0, 0, W, H, 0, C.green);
    // ステータス色のストライプ
    const stripes = [C.open, C.progress, C.resolved, C.closed];
    stripes.forEach((c, i) => (out += R(0, i * 14 * s, W, 14 * s, 0, c)));
    const story = H / W > 1.4;
    let y = m + 56 * s + (story ? 80 * s : 0);
    out += T(m, y, `BACKLOG WRAPPED ${D.year}`, 28 * s, { fill: C.ink, weight: 800, ls: 4 * s });
    y += (story ? 70 : 52) * s;
    out += T(m, y, `${fitName(D.user.name, 22)} の 1 年`, 40 * s, { fill: C.ink, weight: 700 });

    const big = n(D.total);
    const bigSize = fit(big, W - m * 2, (story ? 400 : 280) * s, 900);
    y += bigSize * (story ? 1.15 : 1.0);
    out += T(m - bigSize * 0.04, y, big, bigSize, { fill: C.ink, weight: 900, ls: -bigSize * 0.03 });
    y += bigSize * 0.22 + 44 * s;
    out += T(m, y, "アクティビティ", 40 * s, { fill: C.ink, weight: 800 });

    const stats = [
      [`${n(D.counts.completed)}`, "完了"],
      [`★${n(D.stars)}`, "スター"],
      [`${D.activeDays}日`, "稼働"],
    ];
    y += (story ? 140 : 70) * s;
    const sw = (W - m * 2) / stats.length;
    out += `<line x1="${m}" x2="${W - m}" y1="${y - 50 * s}" y2="${y - 50 * s}" stroke="${C.ink}" stroke-width="${3 * s}"/>`;
    stats.forEach(([v, l], i) => {
      const vs = fit(v, sw - 24 * s, 72 * s, 900);
      out += T(m + i * sw, y + vs * 0.55, v, vs, { fill: C.ink, weight: 900 });
      out += T(m + i * sw, y + vs * 0.55 + 42 * s, l, 26 * s, { fill: "#0e3d2d", weight: 700 });
    });

    // archetype block at the bottom
    const bh = (story ? 300 : 190) * s;
    const by = H - m - bh - 30 * s;
    if (story) out += monthChart(m, by - 380 * s, W - m * 2, 300 * s, { bar: "#2fb487", top: C.ink, label: "#0e3d2d", size: 20 * s });
    out += R(m, by, W - m * 2, bh, 24 * s, C.ink);
    out += T(m + 36 * s, by + 56 * s, "YOU ARE", 22 * s, { fill: C.green, weight: 800, ls: 3 * s });
    out += T(m + 36 * s, by + bh * 0.62, D.archetype.name, fit(D.archetype.name, W - m * 2 - 72 * s - chipW(D.level.name, 22 * s), bh * 0.33, 900), { fill: C.text, weight: 900 });
    out += T(m + 36 * s, by + bh - 28 * s, D.archetype.desc, 22 * s, { fill: C.muted, weight: 600 });
    out += chipSvg(W - m - 36 * s - chipW(D.level.name, 22 * s), by + 30 * s, D.level.name, D.level.color, 22 * s);
    out += T(W - m, H - m * 0.55, D.space, 20 * s, { fill: C.ink, anchor: "end", weight: 700 });
    out += T(m, H - m * 0.55, "Backlog Wrapped", 22 * s, { fill: C.ink, weight: 800 });
    return out;
  }

  type CardFn = (W: number, H: number) => string;
  const STYLES: Record<string, [string, CardFn]> = { ticket: ["チケット", ticketCard], bento: ["ベント", bentoCard], poster: ["ポスター", posterCard] };
  const SIZES: Record<string, [string, number, number]> = { story: ["ストーリー 9:16", 1080, 1920], square: ["スクエア 1:1", 1080, 1080], wide: ["ワイド 4:3", 1200, 900] };
  const query = new URLSearchParams(location.search);
  const state = {
    style: STYLES[query.get("style") ?? ""] ? query.get("style")! : "ticket",
    size: SIZES[query.get("size") ?? ""] ? query.get("size")! : "square",
  };

  function svgFor(): string {
    const [, W, H] = SIZES[state.size];
    const body = STYLES[state.style][1](W, H);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="${state.size}">${body}</svg>`;
  }
  function render(): void {
    $("stage").innerHTML = svgFor();
    const segs: [string, "style" | "size", Record<string, [string, ...unknown[]]>][] = [["styleSeg", "style", STYLES], ["sizeSeg", "size", SIZES]];
    for (const [segId, key, table] of segs) {
      $(segId).innerHTML = Object.entries(table).map(([k, v]) => `<button data-k="${k}" aria-pressed="${state[key] === k}">${v[0]}</button>`).join("");
      $(segId).onclick = (e) => { const k = (e.target as HTMLElement).dataset.k; if (k) { state[key] = k; render(); } };
    }
  }
  $("download").onclick = async () => {
    const svg = svgFor();
    const [, W, H] = SIZES[state.size];
    const img = new Image();
    const svgUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    img.src = svgUrl;
    await img.decode().finally(() => setTimeout(() => URL.revokeObjectURL(svgUrl), 0));
    const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
    canvas.getContext("2d")?.drawImage(img, 0, 0, W, H);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const href = URL.createObjectURL(blob);
      Object.assign(document.createElement("a"), { href, download: `backlog-wrapped-${D.year}-${state.style}-${state.size}.png` }).click();
      setTimeout(() => URL.revokeObjectURL(href), 10_000);
    }, "image/png");
  };
  // ---------- story (自動で進むスライド) ----------
  type Slide = { bg: string; light?: boolean; ms?: number; html: string; enter?: (el: HTMLElement) => void };

  const dl = (sec: number, css = "") => `style="--d:${sec}s;${css}"`;
  // 枠 (幅 84cqw) に収まる大きな数字のサイズ
  const megaSize = (text: string, max = 30) => `font-size:${Math.min(max, (84 * 100) / measure(text, 100, 900))}cqw`;
  const count = (value: number, sec = 0, prefix = "") => `<span data-count="${value}" data-prefix="${esc(prefix)}" data-delay="${sec}">${prefix}0</span>`;
  const peakHour = D.byHour.indexOf(Math.max(...D.byHour));
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nightComment = D.nightOwl >= 15 ? "夜型エンジニア 🌙" : D.nightOwl >= 5 ? "ときどき夜ふかし" : "健康的なリズム ◎";

  function busiestWeek(): string {
    if (!D.busiestDay) return "";
    const base = new Date(`${D.busiestDay.date}T00:00:00Z`);
    const sunday = base.getTime() - base.getUTCDay() * 864e5;
    const head = WEEK.map((w) => `<div style="background:none;opacity:.6">${w}</div>`).join("");
    const days = WEEK.map((_, i) => {
      const day = new Date(sunday + i * 864e5);
      const hit = day.getTime() === base.getTime();
      return `<div class="${hit ? "hit pop" : ""}" ${hit ? dl(0.9) : ""}>${day.getUTCDate()}</div>`;
    }).join("");
    return `<div class="cal in" ${dl(0.5)}>${head}${days}</div>`;
  }

  const breakdown: [string, number, string][] = [
    ["課題の更新", D.counts.issueUpdated, "#5eb5a6"],
    ["コメント", D.counts.comment, "#ed8077"],
    ["課題の起票", D.counts.issueCreated, "#4488c5"],
    ["ドキュメント", D.counts.wiki + D.counts.document, "#b0be3c"],
    ["Git push", D.counts.push, "#42ce9f"],
    ["PR", D.counts.pr + D.counts.prComment, "#f5c33b"],
  ];
  const breakdownMax = Math.max(1, ...breakdown.map((b) => b[1]));

  const slides: Slide[] = [
    {
      bg: C.ink, ms: 4200,
      html: `<div class="glow"></div>
        <span class="ticket-key in">WRAPPED-${D.year}</span>
        ${D.user.avatar ? `<img class="avatar-xl pop" ${dl(0.2)} src="${esc(D.user.avatar)}" alt="">` : ""}
        <div class="lead in" ${dl(0.5)}>${esc(D.user.name)} さんの<br>${D.year} 年を<br>ふりかえろう</div>
        <div class="note in" ${dl(1)}>${esc(D.space)}</div>`,
    },
    {
      bg: C.green, light: true,
      html: `<div class="eyebrow in">ACTIVITIES</div>
        <div class="lead in" ${dl(0.2)}>今年 Backlog を動かした回数は…</div>
        <div class="mega pop" ${dl(0.7, megaSize(n(D.total)))}>${count(D.total, 0.7)}</div>
        <div class="note in" ${dl(1.6)}>${D.activeDays} 日稼働 · 1日平均 ${D.perDay} 件</div>`,
    },
    {
      bg: C.ink,
      html: `<div class="stripes">${[C.open, C.progress, C.resolved, C.closed].map((c, i) => `<i style="background:${c};animation-delay:${i * 0.12}s"></i>`).join("")}</div>
        <div class="eyebrow in">CLOSED</div>
        <div class="lead in" ${dl(0.2)}>「完了」にした課題</div>
        <div class="mega pop" ${dl(0.5, `color:${C.closed};${megaSize(n(D.counts.completed))}`)}>${count(D.counts.completed, 0.5)}</div>
        <span class="chipx in" ${dl(1.1, `background:${C.closed}`)}>完了</span>
        <div class="row in" ${dl(1.5, `margin-top:4cqw`)}>
          <div><div class="stat">${count(D.counts.issueCreated, 1.5)}</div><div class="stat-l">起票</div></div>
          <div><div class="stat">${count(D.counts.issueUpdated, 1.5)}</div><div class="stat-l">更新</div></div>
          <div><div class="stat">${count(D.counts.comment, 1.5)}</div><div class="stat-l">コメント</div></div>
        </div>`,
    },
    {
      bg: C.ink,
      html: `<div class="eyebrow in">MONTHLY</div>
        <div class="lead in" ${dl(0.2)}>いちばん熱かったのは<br><span style="color:${C.green}">${MONTHS[bestMonth]}</span></div>
        <div class="note in" ${dl(0.4)}>${n(D.byMonth[bestMonth])} 件のアクティビティ</div>
        <div class="mbars">${D.byMonth.map((v, i) => `<div class="${i === bestMonth ? "top" : ""}"><i data-h="${(v / Math.max(1, ...D.byMonth)) * 100}"></i>${i + 1}</div>`).join("")}</div>`,
      enter: (el) => el.querySelectorAll<HTMLElement>(".mbars i").forEach((bar, i) => {
        setTimeout(() => (bar.style.height = `${bar.dataset.h}%`), 500 + i * 60);
      }),
    },
    {
      bg: C.progress,
      html: `<div class="eyebrow in" style="color:#cfe3f5">RHYTHM</div>
        <div class="lead in" ${dl(0.2)}>よく動くのは</div>
        <div class="big pop" ${dl(0.5)}>${WEEK[bestWeekday]}曜日</div>
        <div class="lead in" ${dl(1.1)}>ピークは <span style="font-size:10cqw">${peakHour}時</span> 台</div>
        <div class="row in" ${dl(1.7, `margin-top:4cqw`)}>
          <div><div class="stat">${D.nightOwl}%</div><div class="stat-l">夜ふかし率 (22–5時)</div></div>
          <div><div class="stat" style="font-size:4.6cqw;padding-top:3cqw">${nightComment}</div></div>
        </div>`,
    },
    {
      bg: C.ink,
      html: `<div class="eyebrow in">PEAK DAY</div>
        <div class="lead in" ${dl(0.2)}>一番動いた日</div>
        <div class="big pop" ${dl(0.4, `color:${C.green}`)}>${busiestLabel}</div>
        <div class="note in" ${dl(0.8)}>この日だけで ${n(busiestCount)} 件のアクティビティ</div>
        ${busiestWeek()}`,
    },
    {
      bg: C.ink,
      html: `${Array.from({ length: 26 }, () => `<span class="star-fx" style="left:${Math.random() * 100}%;--s:${4 + Math.random() * 7}cqw;--t:${3 + Math.random() * 4}s;--d:${-Math.random() * 6}s;--r:${Math.random() > 0.5 ? 1 : -1}turn">★</span>`).join("")}
        <div class="eyebrow in" style="color:${C.star}">STARS</div>
        <div class="lead in" ${dl(0.2)}>チームからもらった<br>「ありがとう」</div>
        <div class="mega pop" ${dl(0.6, `color:${C.star};${megaSize(`★${n(D.stars)}`)}`)}>${count(D.stars, 0.6, "★")}</div>
        <div class="note in" ${dl(1.5)}>あなたのコメントや課題に付いたスターの数</div>`,
    },
    {
      bg: C.ink,
      html: `<div class="eyebrow in">BREAKDOWN</div>
        <div class="lead in" ${dl(0.2)}>何をしていた？</div>
        <div class="hbars">${breakdown.map(([label, v, c], i) => `
          <div class="hbar in" ${dl(0.4 + i * 0.12)}><div>${label}</div><span><i style="--c:${c}" data-w="${(v / breakdownMax) * 100}"></i></span><b>${n(v)}</b></div>`).join("")}
        </div>`,
      enter: (el) => el.querySelectorAll<HTMLElement>(".hbar i").forEach((bar, i) => {
        setTimeout(() => (bar.style.width = `${bar.dataset.w}%`), 600 + i * 120);
      }),
    },
    {
      bg: C.green, light: true, ms: 6500,
      html: `<div class="stripes">${[C.open, C.progress, C.resolved, C.closed].map((c, i) => `<i style="background:${c};animation-delay:${i * 0.12}s"></i>`).join("")}</div>
        <div class="eyebrow in">YOU ARE</div>
        <div class="lead in" ${dl(0.3)}>${D.year} 年のあなたは…</div>
        <div class="big pop" ${dl(1.3, `font-size:${Math.min(17, 84 / D.archetype.name.length)}cqw`)}>${esc(D.archetype.name)}</div>
        <div class="lead in" ${dl(2, `font-size:4.6cqw`)}>${esc(D.archetype.desc)}</div>
        <span class="chipx in" ${dl(2.5, `background:${D.level.color}`)}>レベル: ${esc(D.level.name)}</span>`,
    },
    {
      bg: C.ink, ms: 9000,
      html: `<div class="eyebrow in">WRAPPED ${D.year}</div>
        <div class="final pop" ${dl(0.2)}><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080">${ticketCard(1080, 1080)}</svg></div>
        <div class="actions in" ${dl(0.8)}>
          <button data-act="replay" class="ghost">↺ もう一度</button>
          <button data-act="close">まとめとカードを見る →</button>
        </div>`,
    },
  ];

  function runCountUps(el: HTMLElement): void {
    el.querySelectorAll<HTMLElement>("[data-count]").forEach((node) => {
      const target = Number(node.dataset.count);
      const prefix = node.dataset.prefix ?? "";
      if (reduceMotion) return void (node.textContent = prefix + n(target));
      const start = performance.now() + Number(node.dataset.delay) * 1000;
      const dur = 1300;
      const step = (t: number) => {
        const p = Math.min(1, Math.max(0, (t - start) / dur));
        node.textContent = prefix + n(Math.round(target * (1 - (1 - p) ** 3)));
        if (p < 1 && node.isConnected) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  const storyEl = $("story");
  const slidesEl = $("storySlides");
  const progressEl = $("storyProgress");
  const player = { idx: 0, elapsed: 0, paused: false, userPaused: false, last: 0, raf: 0, downAt: 0 };
  const durationOf = (i: number) => slides[i].ms ?? 5200;

  progressEl.innerHTML = slides.map(() => "<span><i></i></span>").join("");
  const progressBars = [...progressEl.querySelectorAll<HTMLElement>("i")];
  $("storyHead").innerHTML = `
    ${D.user.avatar ? `<img src="${esc(D.user.avatar)}" alt="">` : ""}
    <span>Backlog Wrapped ${D.year}</span><span class="sp"></span>
    <button id="storyPause" aria-label="一時停止">❚❚</button>
    <button id="storyClose" aria-label="閉じる">✕</button>`;

  function showSlide(i: number): void {
    player.idx = Math.max(0, Math.min(slides.length - 1, i));
    player.elapsed = 0;
    const slide = slides[player.idx];
    slidesEl.innerHTML = `<div class="slide ${slide.light ? "light" : ""}" style="--bg:${slide.bg}">${slide.html}</div>`;
    const el = slidesEl.firstElementChild as HTMLElement;
    requestAnimationFrame(() => {
      el.classList.add("active");
      slide.enter?.(el);
      runCountUps(el);
    });
  }
  /** ボタンやスペースキーでの一時停止 (長押しを離しても再開しない) */
  function setPaused(paused: boolean): void {
    player.paused = paused;
    player.userPaused = paused;
    $("storyPause").textContent = paused ? "▶" : "❚❚";
  }
  function tick(t: number): void {
    const dt = player.last ? t - player.last : 0;
    player.last = t;
    if (!player.paused) {
      player.elapsed += dt;
      if (player.elapsed >= durationOf(player.idx)) {
        if (player.idx < slides.length - 1) showSlide(player.idx + 1);
        else player.elapsed = durationOf(player.idx);
      }
    }
    progressBars.forEach((bar, j) => {
      const p = j < player.idx ? 1 : j > player.idx ? 0 : player.elapsed / durationOf(player.idx);
      bar.style.width = `${p * 100}%`;
    });
    player.raf = requestAnimationFrame(tick);
  }
  function openStory(): void {
    storyEl.classList.add("open");
    document.body.style.overflow = "hidden";
    setPaused(false);
    showSlide(0);
    player.last = 0;
    cancelAnimationFrame(player.raf);
    player.raf = requestAnimationFrame(tick);
  }
  function closeStory(): void {
    storyEl.classList.remove("open");
    document.body.style.overflow = "";
    cancelAnimationFrame(player.raf);
    slidesEl.innerHTML = "";
  }

  // 長押しで一時停止、短いタップで前後へ
  const frame = $("storyFrame");
  frame.addEventListener("pointerdown", () => {
    player.downAt = performance.now();
    player.paused = true;
  });
  frame.addEventListener("pointerup", () => (player.paused = player.userPaused));
  const isTap = () => performance.now() - player.downAt < 250;
  $("tapPrev").onclick = () => isTap() && showSlide(player.idx - 1);
  $("tapNext").onclick = () => isTap() && showSlide(player.idx + 1);
  slidesEl.addEventListener("click", (e) => {
    const act = (e.target as HTMLElement).closest<HTMLElement>("[data-act]")?.dataset.act;
    if (act === "replay") openStory();
    if (act === "close") closeStory();
  });
  $("storyHead").addEventListener("click", (e) => {
    const id = (e.target as HTMLElement).id;
    if (id === "storyClose") closeStory();
    if (id === "storyPause") setPaused(!player.paused);
  });
  document.addEventListener("keydown", (e) => {
    if (!storyEl.classList.contains("open")) return;
    if (e.key === "ArrowRight") showSlide(player.idx + 1);
    else if (e.key === "ArrowLeft") showSlide(player.idx - 1);
    else if (e.key === "Escape") closeStory();
    else if (e.key === " ") { e.preventDefault(); setPaused(!player.paused); }
    else return;
  });
  $("playStory").onclick = openStory;

  // ?card=1 ならカードだけを原寸で表示する (ヘッドレスでの書き出し・確認用)
  if (query.has("card")) {
    document.body.innerHTML = svgFor();
    document.body.style.background = "transparent";
  } else {
    render();
    // ?slide=N で特定のスライドを開いて止める (確認用)。?summary ならストーリーを開かない
    if (query.has("slide")) {
      openStory();
      showSlide(Number(query.get("slide")) || 0);
      setPaused(true);
    } else if (!query.has("summary")) {
      openStory();
    }
  }
}
