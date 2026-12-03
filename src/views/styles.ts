// ページ全体の CSS (Layout から <style> として埋め込む)
export const styles = String.raw`
  :root {
    --ink: #0e1613;
    --ink-2: #17221e;
    --ink-3: #22302b;
    --line: #2c3c36;
    --text: #eef5f2;
    --muted: #8fa39b;
    --green: #42ce9f;
    --green-deep: #20a77a;
    --s-open: #ed8077;
    --s-progress: #4488c5;
    --s-resolved: #5eb5a6;
    --s-closed: #b0be3c;
    --font: "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Segoe UI", sans-serif;
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--ink); color: var(--text); font-family: var(--font); line-height: 1.6; }
  a { color: var(--green); }
  .wrap { max-width: 1040px; margin: 0 auto; padding: 0 24px 96px; }

  header.top { display: flex; align-items: center; justify-content: space-between; padding: 20px 0; border-bottom: 1px solid var(--line); }
  .brand { display: flex; align-items: center; gap: 10px; font-weight: 800; letter-spacing: .02em; }
  .brand .mark { width: 28px; height: 28px; border-radius: 8px; background: var(--green); display: grid; place-items: center; color: var(--ink); font-size: 15px; }
  .brand small { color: var(--muted); font-weight: 600; }
  .space { color: var(--muted); font-size: 13px; }

  .hero { display: flex; gap: 28px; align-items: center; padding: 56px 0 32px; }
  .hero img, .hero .avatar { width: 112px; height: 112px; border-radius: 50%; border: 3px solid var(--green); object-fit: cover; background: var(--ink-3); flex: none; }
  .hero .avatar { display: grid; place-items: center; font-size: 44px; font-weight: 800; color: var(--green); }
  .hero h1 { font-size: clamp(30px, 5vw, 52px); line-height: 1.15; margin: 0 0 12px; letter-spacing: -.01em; }
  .hero h1 em { font-style: normal; color: var(--green); }
  .summary { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; color: var(--muted); }
  .chip { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; padding: 2px 12px; border-radius: 999px; font-size: 13px; font-weight: 700; color: #fff; }
  .truncated { color: #f3c26b; font-size: 13px; margin: 10px 0 0; }
  .key { font-family: ui-monospace, Menlo, monospace; font-size: 12px; padding: 2px 8px; border-radius: 4px; background: var(--ink-3); color: var(--green); border: 1px solid var(--line); }

  .tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
  .tile { background: var(--ink-2); border: 1px solid var(--line); border-radius: 16px; padding: 18px 20px; position: relative; overflow: hidden; }
  .tile::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--accent, var(--green)); }
  .tile .label { font-size: 12px; color: var(--muted); font-weight: 700; letter-spacing: .04em; }
  .tile .value { font-size: 38px; font-weight: 800; line-height: 1.2; margin-top: 4px; font-variant-numeric: tabular-nums; }
  .tile .sub { font-size: 12px; color: var(--muted); }

  section { margin-top: 64px; }
  section h2 { font-size: 22px; margin: 0 0 4px; }
  section p.lead { color: var(--muted); margin: 0 0 20px; font-size: 14px; }

  .charts { display: grid; grid-template-columns: 2fr 1fr; gap: 14px; }
  .panel { background: var(--ink-2); border: 1px solid var(--line); border-radius: 16px; padding: 20px; }
  .panel h3 { margin: 0 0 14px; font-size: 13px; color: var(--muted); letter-spacing: .04em; }
  .bars { display: flex; align-items: flex-end; gap: 6px; height: 160px; }
  .bars .b { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 6px; height: 100%; justify-content: flex-end; }
  .bars .b i { display: block; width: 100%; border-radius: 6px 6px 2px 2px; background: var(--ink-3); min-height: 3px; }
  .bars .b.top i { background: var(--green); }
  .bars .b span { font-size: 11px; color: var(--muted); }

  .controls { display: flex; flex-wrap: wrap; gap: 20px; margin-bottom: 18px; align-items: center; }
  .seg { display: inline-flex; background: var(--ink-2); border: 1px solid var(--line); border-radius: 10px; padding: 3px; }
  .seg button { font: inherit; font-size: 13px; font-weight: 700; color: var(--muted); background: none; border: 0; padding: 6px 14px; border-radius: 7px; cursor: pointer; }
  .seg button[aria-pressed="true"] { background: var(--green); color: var(--ink); }
  .seg-label { font-size: 12px; color: var(--muted); margin-right: 8px; font-weight: 700; }
  .stage { background: repeating-conic-gradient(var(--ink-2) 0 25%, var(--ink) 0 50%) 0 0 / 24px 24px; border: 1px solid var(--line); border-radius: 16px; padding: 28px; display: grid; place-items: center; }
  .stage svg { width: 100%; height: auto; max-height: 72vh; border-radius: 12px; box-shadow: 0 20px 60px rgba(0,0,0,.45); }
  .stage svg.story { width: auto; height: 72vh; }
  .btn { font: inherit; font-weight: 800; font-size: 14px; background: var(--green); color: var(--ink); border: 0; border-radius: 10px; padding: 10px 18px; cursor: pointer; }
  .btn:hover { background: #5fdcb1; }
  .btn.ghost { background: none; color: var(--text); border: 1px solid var(--line); }

  .recap { display: grid; grid-template-columns: 1fr 1fr; gap: 0 32px; }
  .recap div { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid var(--line); font-size: 14px; }
  .recap dt { color: var(--muted); }
  .recap dd { margin: 0; font-weight: 700; text-align: right; }
  .note { font-size: 12px; color: var(--muted); margin-top: 12px; }
  footer { margin-top: 80px; color: var(--muted); font-size: 12px; text-align: center; }



  /* ---------- loader ---------- */
  .loader { position: fixed; inset: 0; z-index: 60; background: var(--ink); display: grid; place-items: center; padding: 24px; }
  .loader[hidden] { display: none; }
  .loader-box { width: min(440px, 100%); }
  .loader-title { font-size: 26px; font-weight: 800; margin: 28px 0 18px; }
  .loader-track { height: 8px; border-radius: 99px; background: var(--ink-3); overflow: hidden; }
  .loader-track i { display: block; height: 100%; width: 4%; background: var(--green); border-radius: 99px; transition: width .4s ease; }
  .loader-status { color: var(--muted); font-size: 14px; margin-top: 14px; }
  .keyform { display: grid; gap: 14px; }
  .keyform .loader-title { margin-bottom: 4px; }
  .keyform label { display: grid; gap: 6px; font-size: 13px; font-weight: 700; color: var(--muted); }
  .keyform input { font: inherit; font-size: 16px; color: var(--text); background: var(--ink-2); border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; outline: 0; }
  .keyform input:focus { border-color: var(--green); }
  .keyform .btn { padding: 13px 18px; }
  .keyform-error { margin: 0; color: #f3a69f; font-size: 13px; }
  .keyform-points { list-style: none; padding: 0; margin: 4px 0 0; display: grid; gap: 6px; color: var(--muted); font-size: 13px; }
  .keyform-points li::before { content: "✓"; color: var(--green); font-weight: 800; margin-right: 8px; }
  .keyform-help { margin: 0; color: var(--muted); font-size: 12px; line-height: 1.7; }
  /* ---------- story ---------- */
  .play { margin-top: 18px; }
  .story { position: fixed; inset: 0; z-index: 50; background: rgba(4, 8, 7, .96); display: none; place-items: center; }
  .story.open { display: grid; }
  .story-frame { position: relative; width: min(100vw, calc(100dvh * 9 / 16)); height: min(100dvh, calc(100vw * 16 / 9)); overflow: hidden; container-type: size; border-radius: clamp(0px, (100vw - 500px) * 99, 18px); box-shadow: 0 30px 80px rgba(0,0,0,.6); user-select: none; }
  .story-progress { position: absolute; z-index: 3; top: 2.4cqw; left: 3cqw; right: 3cqw; display: flex; gap: 1cqw; }
  .story-progress span { flex: 1; height: .7cqw; min-height: 3px; border-radius: 9px; background: rgba(255,255,255,.3); overflow: hidden; }
  .story-progress i { display: block; height: 100%; width: 0; background: #fff; }
  .story-head { position: absolute; z-index: 3; top: 5cqw; left: 3cqw; right: 3cqw; display: flex; align-items: center; gap: 2cqw; font-size: 3.2cqw; font-weight: 700; color: rgba(255,255,255,.9); }
  .story-head img { width: 7cqw; height: 7cqw; border-radius: 50%; }
  .story-head .sp { flex: 1; }
  .story-head button { font: inherit; font-size: 4.5cqw; background: none; border: 0; color: #fff; cursor: pointer; padding: 1cqw 2cqw; line-height: 1; }
  .story-tap { position: absolute; z-index: 2; top: 0; bottom: 0; }
  .story-tap.prev { left: 0; width: 30%; }
  .story-tap.next { right: 0; width: 70%; }
  .slide { position: absolute; inset: 0; padding: 22cqw 8cqw 12cqw; display: flex; flex-direction: column; justify-content: center; gap: 2.5cqw; color: var(--text); background: var(--bg, var(--ink)); overflow: hidden; }
  .slide.light { color: var(--ink); }
  .slide .eyebrow { font-size: 3.6cqw; font-weight: 800; letter-spacing: .18em; color: var(--green); }
  .slide.light .eyebrow { color: #0e3d2d; }
  .slide .lead { font-size: 6.4cqw; font-weight: 800; line-height: 1.35; }
  .slide .mega { font-size: 30cqw; font-weight: 900; line-height: .95; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
  .slide .big { font-size: 17cqw; font-weight: 900; line-height: 1; letter-spacing: -.02em; }
  .slide .unit { font-size: 6cqw; font-weight: 800; }
  .slide .note { font-size: 4cqw; font-weight: 600; opacity: .75; line-height: 1.6; color: inherit; margin: 0; }
  .slide .row { display: flex; gap: 4cqw; }
  .slide .row > div { flex: 1; }
  .slide .stat { font-size: 9cqw; font-weight: 900; font-variant-numeric: tabular-nums; }
  .slide .stat-l { font-size: 3.4cqw; font-weight: 700; opacity: .75; }
  .slide .chipx { align-self: flex-start; padding: .8cqw 3.4cqw; border-radius: 99px; font-size: 4cqw; font-weight: 800; color: #fff; }
  .slide .ticket-key { align-self: flex-start; font-family: ui-monospace, Menlo, monospace; font-size: 3.6cqw; font-weight: 800; padding: .6cqw 2.4cqw; border-radius: 1.4cqw; background: rgba(255,255,255,.12); color: var(--green); }
  .slide .avatar-xl { width: 30cqw; height: 30cqw; border-radius: 50%; border: 1.2cqw solid var(--green); object-fit: cover; }
  .slide .mbars { display: flex; align-items: flex-end; gap: 1.4cqw; height: 52cqw; margin-top: 4cqw; }
  .slide .mbars div { flex: 1; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 1.4cqw; height: 100%; font-size: 3cqw; font-weight: 700; opacity: .9; }
  .slide .mbars i { display: block; width: 100%; height: 0; border-radius: 1.4cqw 1.4cqw .4cqw .4cqw; background: rgba(255,255,255,.18); transition: height .9s cubic-bezier(.2,.8,.2,1); }
  .slide .mbars .top i { background: var(--green); }
  .slide.light .mbars i { background: rgba(14,22,19,.18); }
  .slide.light .mbars .top i { background: var(--ink); }
  .slide .hbars { display: flex; flex-direction: column; gap: 3cqw; margin-top: 3cqw; }
  .slide .hbar { display: grid; grid-template-columns: 26cqw 1fr 16cqw; align-items: center; gap: 2cqw; font-size: 3.8cqw; font-weight: 700; }
  .slide .hbar b { text-align: right; font-variant-numeric: tabular-nums; }
  .slide .hbar span { height: 5cqw; border-radius: 1.2cqw; background: rgba(255,255,255,.08); overflow: hidden; }
  .slide .hbar span i { display: block; height: 100%; width: 0; background: var(--c); border-radius: 1.2cqw; transition: width 1s cubic-bezier(.2,.8,.2,1); }
  .slide .cal { display: grid; grid-template-columns: repeat(7, 1fr); gap: 1.4cqw; margin-top: 2cqw; }
  .slide .cal div { aspect-ratio: 1; border-radius: 1.6cqw; background: rgba(255,255,255,.08); display: grid; place-items: center; font-size: 3.6cqw; font-weight: 800; }
  .slide .cal .hit { background: var(--green); color: var(--ink); }
  .slide .final svg { width: 100%; height: auto; border-radius: 3cqw; box-shadow: 0 4cqw 10cqw rgba(0,0,0,.4); }
  .slide .actions { position: relative; z-index: 4; display: flex; gap: 2.4cqw; margin-top: 2cqw; }
  .slide .actions button { font: inherit; font-size: 3.8cqw; font-weight: 800; border-radius: 2.4cqw; padding: 2.4cqw 4cqw; border: 0; cursor: pointer; background: var(--green); color: var(--ink); }
  .slide .actions button.ghost { background: rgba(255,255,255,.12); color: var(--text); }
  .slide .stripes { position: absolute; top: 0; left: 0; right: 0; display: flex; flex-direction: column; }
  .slide .stripes i { height: 1.6cqw; transform: scaleX(0); transform-origin: left; animation: grow .8s cubic-bezier(.2,.8,.2,1) forwards; }

  /* entrance */
  .slide .in { opacity: 0; transform: translateY(6cqw); }
  .slide.active .in { animation: rise .8s cubic-bezier(.2,.8,.2,1) forwards; animation-delay: var(--d, 0s); }
  .slide.active .pop { animation: pop .9s cubic-bezier(.2,1.4,.3,1) forwards; animation-delay: var(--d, 0s); }
  .slide .pop { opacity: 0; transform: scale(.6); }
  @keyframes rise { to { opacity: 1; transform: none; } }
  @keyframes pop { to { opacity: 1; transform: none; } }
  @keyframes grow { to { transform: scaleX(1); } }
  .slide > :not(.star-fx, .glow, .stripes) { position: relative; z-index: 1; }
  .star-fx { position: absolute; top: -10cqw; font-size: var(--s); color: #f5c33b; opacity: .55; animation: fall var(--t) linear var(--d) infinite; pointer-events: none; }
  @keyframes fall { to { transform: translateY(190cqh) rotate(var(--r)); } }
  .glow { position: absolute; width: 120cqw; height: 120cqw; border-radius: 50%; left: -10cqw; top: 30cqh; background: radial-gradient(circle, rgba(66,206,159,.45), transparent 60%); animation: breathe 4s ease-in-out infinite; pointer-events: none; }
  @keyframes breathe { 50% { transform: scale(1.15); opacity: .7; } }
  @media (prefers-reduced-motion: reduce) {
    .slide .in, .slide .pop { opacity: 1; transform: none; animation: none !important; }
    .star-fx, .glow { animation: none; }
  }
  @media (max-width: 760px) {
    .tiles { grid-template-columns: repeat(2, 1fr); }
    .charts, .recap { grid-template-columns: 1fr; }
    .hero { flex-direction: column; align-items: flex-start; }
  }
`;
