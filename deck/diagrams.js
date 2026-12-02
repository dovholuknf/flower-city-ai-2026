/* diagrams for the deck engine. Each one is SVG built from a template, then driven by go(step).
   Declarative steps: any element with data-s="k" turns on at step k, data-d="k" dims at step k, data-x="k" hides
   at step k. A diagram can also do its own work in go(). */

(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  let seq = 0;

  function defs(p) {
    return `<defs>
      <filter id="${p}glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <filter id="${p}soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
      <linearGradient id="${p}cv" x1="0" x2="1"><stop offset="0" stop-color="${C.cyan}"/><stop offset=".55" stop-color="${C.violet}"/><stop offset="1" stop-color="${C.green}"/></linearGradient>
      <marker id="${p}arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="context-stroke"/></marker>
      <symbol id="${p}key" viewBox="0 0 44 22"><circle cx="9" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="3.2"/>
        <path d="M16 11 H41 M33 11 V18 M38 11 V16" stroke="currentColor" stroke-width="3.2" fill="none" stroke-linecap="round"/></symbol>
      <symbol id="${p}bot" viewBox="0 0 40 40"><path d="M20 4 V9" stroke="currentColor" stroke-width="3"/><circle cx="20" cy="4" r="3" fill="currentColor"/>
        <rect x="5" y="9" width="30" height="25" rx="8" fill="none" stroke="currentColor" stroke-width="3"/>
        <circle cx="14" cy="20" r="3.4" fill="currentColor"/><circle cx="26" cy="20" r="3.4" fill="currentColor"/>
        <path d="M14 28 H26" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></symbol>
      <symbol id="${p}me" viewBox="0 0 40 40"><circle cx="20" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="3"/>
        <path d="M5 38 C6 25 34 25 35 38" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></symbol>
      <symbol id="${p}lock" viewBox="0 0 40 40"><rect x="7" y="17" width="26" height="20" rx="5" fill="none" stroke="currentColor" stroke-width="3"/>
        <path d="M13 17 V12 a7 7 0 0 1 14 0 V17" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="20" cy="27" r="3" fill="currentColor"/></symbol>
      <symbol id="${p}bell" viewBox="0 0 40 40"><path d="M10 28 V18 a10 10 0 0 1 20 0 V28 l3 4 H7 z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="20" cy="35.5" r="3" fill="currentColor"/></symbol>
      <symbol id="${p}clip" viewBox="0 0 40 40"><rect x="8" y="7" width="24" height="30" rx="4" fill="none" stroke="currentColor" stroke-width="3"/>
        <rect x="14" y="3" width="12" height="8" rx="2" fill="currentColor"/><path d="M14 20 H26 M14 27 H23" stroke="currentColor" stroke-width="2.5"/></symbol>
      <symbol id="${p}doc" viewBox="0 0 40 40"><path d="M9 3 H25 L33 11 V37 H9 z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
        <path d="M25 3 V11 H33 M14 19 H28 M14 25 H28 M14 31 H23" stroke="currentColor" stroke-width="2.5" fill="none"/></symbol>
      <symbol id="${p}x" viewBox="0 0 40 40"><path d="M10 10 L30 30 M30 10 L10 30" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></symbol>
      <symbol id="${p}ok" viewBox="0 0 40 40"><path d="M8 21 L17 30 L33 11" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></symbol>
      <symbol id="${p}globe" viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" stroke-width="3"/>
        <path d="M4 20 H36 M20 4 C11 13 11 27 20 36 M20 4 C29 13 29 27 20 36" fill="none" stroke="currentColor" stroke-width="2.5"/></symbol>
    </defs>`;
  }

  function mount(host, vb, body) {
    const p = 'd' + (++seq) + '-';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', vb);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.innerHTML = defs(p) + body(p);
    host.appendChild(svg);
    return svg;
  }

  // declarative step handling shared by every diagram
  function stepper(svg) {
    const items = Array.from(svg.querySelectorAll('[data-s],[data-d],[data-x],[data-u]'));
    items.forEach((el) => el.classList.add('k'));
    return function (step) {
      items.forEach((el) => {
        const s = el.dataset.s != null ? Number(el.dataset.s) : 0;
        const d = el.dataset.d != null ? Number(el.dataset.d) : Infinity;
        const x = el.dataset.x != null ? Number(el.dataset.x) : Infinity;
        const u = el.dataset.u != null ? Number(el.dataset.u) : Infinity;
        el.classList.toggle('on', step >= s && step < x);
        el.classList.toggle('dim', step >= d && step < x && step < u);
      });
    };
  }

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const use = (p, id, x, y, w, h, color, extra) =>
    `<use href="#${p}${id}" x="${x}" y="${y}" width="${w}" height="${h || w}" style="color:${color}" ${extra || ''}/>`;
  const tag = (x, y, label, color, anchor) => {
    const w = label.length * 13.5 + 30;
    const x0 = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
    return `<g><rect x="${x0}" y="${y - 22}" width="${w}" height="32" rx="16" fill="${color}" fill-opacity=".1" stroke="${color}" stroke-width="1.6"/>
      <text x="${x0 + w / 2}" y="${y}" text-anchor="middle" font-size="18" font-weight="800" letter-spacing="2.5" style="fill:${color}">${esc(label.toUpperCase())}</text></g>`;
  };

  // The palette comes from the CSS vars in engine.css, so a deck can retheme its diagrams from its own stylesheet.
  const C = (() => {
    const css = getComputedStyle(document.documentElement);
    const v = (n, d) => css.getPropertyValue('--' + n).trim() || d;
    return { cyan: v('cyan', '#2de2e6'), soft: v('cyan-soft', '#8ff3f5'), violet: v('violet', '#7b5cff'),
      green: v('green', '#39ff88'), red: v('red', '#ff3b5c'), amber: v('amber', '#ffd166'), dim: v('ink-dim', '#8b93b0'),
      faint: v('ink-faint', '#4b536e'), ink: v('ink', '#e8ecf8') };
  })();
  const A = (col, a) => `color-mix(in srgb, ${col} ${Math.round(a * 100)}%, transparent)`;

  // A gradient arrow beside the funnel's left edge, from the weak end to the strong end, so the ranking reads
  // without the speaker. Funnel geometry matches nioshChart and controlLadder (top width 760, 128 narrower per band).
  function rankArrow(p, cx, y0, h, g, topCol, botCol, up) {
    const x1 = cx - 380, y1 = y0, x2 = cx - (760 - 4 * 128 - 116) / 2, y2 = y0 + 5 * h + 4 * g;
    const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
    const off = 30, nx = -uy * off, ny = ux * off;
    const a = [x1 + nx + ux * 20, y1 + ny + uy * 20], b = [x2 + nx - ux * 20, y2 + ny - uy * 20];
    const [hx, hy, sx, sy, dx, dy] = up ? [...a, ...b, -ux, -uy] : [...b, ...a, ux, uy];
    const bx = hx - dx * 26, by = hy - dy * 26;
    const head = `${hx},${hy} ${bx - dy * 14},${by + dx * 14} ${bx + dy * 14},${by - dx * 14}`;
    return `<linearGradient id="${p}rank" gradientUnits="userSpaceOnUse" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}">
        <stop offset="0" stop-color="${topCol}"/><stop offset="1" stop-color="${botCol}"/></linearGradient>
      <g filter="url(#${p}glow)"><line x1="${sx}" y1="${sy}" x2="${bx}" y2="${by}" stroke="url(#${p}rank)" stroke-width="6" stroke-linecap="round"/>
      <polygon points="${head}" fill="${up ? topCol : botCol}"/></g>`;
  }

  /* ------------------------------------------------------------------ fourSteps */
  Deck.diagram('fourSteps', {
    steps: 4,
    build(host) {
      const cards = [
        { n: 1, t: 'Copy and paste', s: 'chat window to editor', cap: 'keys: only me', col: C.cyan },
        { n: 2, t: 'Agent in my shell', s: 'reads, runs, commits, as me', cap: 'keys: all of mine', col: C.amber },
        { n: 3, t: 'A dozen agents', s: 'a worktree each, all as me', cap: 'keys: all of mine, 12 times', col: C.red },
        { n: 4, t: 'Today', s: 'they propose, I push', cap: 'keys: only me, again', col: C.green },
      ];
      const svg = mount(host, '0 0 1740 800', (p) => {
        let out = `<path d="M60 690 H1680" stroke="url(#${p}cv)" stroke-width="4" opacity=".7" filter="url(#${p}glow)"/>`;
        cards.forEach((c, i) => {
          const x = 30 + i * 428, w = 396, y = 30;
          const s = i;  // card i appears at step i
          let hands = '', keys = '';
          if (c.n === 1) {
            hands = use(p, 'me', x + 40, y + 205, 70, 70, C.cyan);
            keys = use(p, 'key', x + 40, y + 360, 80, 40, C.cyan);
          } else if (c.n === 2) {
            hands = use(p, 'me', x + 40, y + 205, 70, 70, C.cyan) + use(p, 'bot', x + 140, y + 205, 70, 70, C.amber);
            keys = use(p, 'key', x + 40, y + 360, 80, 40, C.cyan) + use(p, 'key', x + 140, y + 360, 80, 40, C.red, `filter="url(#${p}glow)"`);
          } else {
            hands = use(p, 'me', x + 30, y + 215, 56, 56, C.cyan);
            keys = c.n === 3 ? use(p, 'key', x + 30, y + 365, 64, 32, C.cyan) : use(p, 'key', x + 30, y + 360, 80, 40, C.green, `filter="url(#${p}glow)"`);
            for (let r = 0; r < 2; r++) for (let q = 0; q < 6; q++) {
              const bx = x + 108 + q * 46, by = y + 200 + r * 46;
              hands += use(p, 'bot', bx, by, 38, 38, c.n === 3 ? C.amber : 'rgba(57,255,136,.55)');
              if (c.n === 3) keys += use(p, 'key', x + 108 + q * 46, y + 352 + r * 28, 40, 20, C.red);
            }
            if (c.n === 4) keys += `<text x="${x + 150}" y="${y + 388}" font-size="24" class="t-dim">the agents hold none</text>`;
          }
          out += `<g data-s="${s}" class="lift">
            <rect x="${x}" y="${y}" width="${w}" height="560" rx="26" class="panel ${c.n === 3 ? 'red' : c.n === 4 ? 'green' : ''}"/>
            <circle cx="${x + 58}" cy="${y + 66}" r="34" fill="none" stroke="${c.col}" stroke-width="4" filter="url(#${p}glow)"/>
            <text x="${x + 58}" y="${y + 79}" text-anchor="middle" font-size="38" font-weight="800" style="fill:${c.col}">${c.n}</text>
            <text x="${x + 110}" y="${y + 62}" font-size="33" font-weight="800">${esc(c.t)}</text>
            <text x="${x + 110}" y="${y + 96}" font-size="22" class="t-dim">${esc(c.s)}</text>
            <line x1="${x + 26}" x2="${x + w - 26}" y1="${y + 140}" y2="${y + 140}" stroke="${A(C.soft, .15)}"/>
            <text x="${x + 30}" y="${y + 186}" font-size="18" font-weight="800" letter-spacing="4" class="t-faint">WHO HAS HANDS</text>
            ${hands}
            <text x="${x + 30}" y="${y + 340}" font-size="18" font-weight="800" letter-spacing="4" class="t-faint">WHO HOLDS MY KEYS</text>
            ${keys}
            <text x="${x + 30}" y="${y + 500}" font-size="27" font-weight="700" style="fill:${c.col}">${esc(c.cap)}</text>
            <circle cx="${x + w / 2}" cy="690" r="13" fill="${c.col}" filter="url(#${p}glow)"/>
          </g>`;
        });
        out += `<text data-s="4" x="870" y="770" text-anchor="middle" font-size="36" font-weight="700">Step 2 gave it my hands. <tspan class="t-red">My hands hold my keys.</tspan></text>`;
        return out;
      });
      return { go: stepper(svg) };
    },
  });

  /* ------------------------------------------------------------------ controlLadder: NIOSH, mapped to agents
     Drawn as a funnel, widest (most open) at the top. data-view picks the slide:
       (none)   builds PPE down to Elimination, then boxes the top two: "Most of us stop here."
       ppe      the whole funnel, then dims all but PPE: most people stop at watching and clicking approve.
       reality  adds an auto-approve layer above the funnel, outside every control: where most people really are.
     data-flip draws it the NIOSH way up: No access on top, Approval at the bottom. In reality the auto-approve layer
     then sits below the funnel. */
  Deck.diagram('controlLadder', {
    build(host, opts) {
      const view = opts.view || '';
      const bands = [
        { n: 'PPE', p: 'Approval', a: 'Me, manually approving', e: 'works when I am paying attention', col: C.red },
        { n: 'Administrative', p: 'Guardrails', a: 'Rules and guards', e: 'prose rules · hooks', col: C.amber },
        { n: 'Engineering', p: 'Isolation', a: "Limits it can't get around", e: 'its own OS account · its own session', col: C.violet },
        { n: 'Substitution', p: 'Least privilege', a: 'Give it smaller keys', e: 'scoped token · commit, never push', col: C.cyan },
        { n: 'Elimination', p: 'No access', a: 'It gets no keys', e: 'deny the tool · no token in its account', col: C.green },
      ];
      const flip = opts.flip != null;
      if (flip) {
        bands[1].e = 'hooks · prose rules (weakest)';
        bands[3].e = 'scoped token · no push credential';
        bands.reverse();
      }
      const reality = view === 'reality';
      // The reality view moves the funnel down to make room for the auto-approve layer on top.
      // Flipped, the funnel stays on top and the auto-approve layer goes under it.
      const cx = 410, y0 = reality ? (flip ? 60 : 176) : 64, h = reality ? 96 : 118, g = reality ? 10 : 12;
      const steps = view === 'ppe' ? 1 : reality ? 3 : 6;
      const svg = mount(host, '0 0 1740 800', (p) => {
        const top = reality && !flip ? 40 : y0 - 24;
        let out = flip
          ? `<text x="${cx}" y="${top}" text-anchor="middle" font-size="20" font-weight="800" letter-spacing="5" class="t-green">STRONGEST</text>
          <text x="${cx}" y="${y0 + 5 * (h + g) + 26}" text-anchor="middle" font-size="20" font-weight="800" letter-spacing="5" class="t-red">WEAKEST</text>
          ${reality ? '' : rankArrow(p, cx, y0, h, g, C.green, C.red, true)}`
          : `<text x="${cx}" y="${top}" text-anchor="middle" font-size="20" font-weight="800" letter-spacing="5" class="t-red">MOST OPEN · WEAKEST</text>
          <text x="${cx}" y="${y0 + 5 * (h + g) + 26}" text-anchor="middle" font-size="20" font-weight="800" letter-spacing="5" class="t-green">LEAST OPEN · STRONGEST</text>
          ${reality ? '' : rankArrow(p, cx, y0, h, g, C.red, C.green, false)}`;
        bands.forEach((b, i) => {
          const y = y0 + i * (h + g), wt = 760 - i * 128, wb = wt - 116;
          // default: top band first. ppe: all at once, then all but PPE dim. reality: all at once, then all dim.
          const s = view ? 0 : flip ? 5 - i : i + 1;
          const ppeBand = b.n === 'PPE';
          const d = view === 'ppe' ? (ppeBand ? '' : 1) : reality ? 1 : '';
          // reality, step 3: the two bands I want people in light back up
          const u = reality && (b.p === 'Isolation' || b.p === 'Least privilege') ? ' data-u="3"' : '';
          const pts = `${cx - wt / 2},${y} ${cx + wt / 2},${y} ${cx + wb / 2},${y + h} ${cx - wb / 2},${y + h}`;
          out += `<g data-s="${s}"${d !== '' ? ` data-d="${d}"` : ''}${u} class="lift">
            <polygon points="${pts}" fill="${b.col}" fill-opacity=".16" stroke="${b.col}" stroke-width="2.5"/>
            <text x="${cx}" y="${y + h / 2 + 12}" text-anchor="middle" font-size="${i === 4 ? 30 : 34}" font-weight="800">${opts.plain != null ? b.p : b.n}</text>`;
          if (!reality) {
            // ppe: the lower labels leave at step 1, to clear room for the callout
            out += view === 'ppe' && !ppeBand ? `<g data-x="1">` : `<g>`;
            out += `<line x1="${cx + wt / 2 - 30}" x2="830" y1="${y + h / 2}" y2="${y + h / 2}" stroke="${b.col}" stroke-opacity=".5" stroke-dasharray="4 6"/>
            <circle cx="836" cy="${y + h / 2}" r="7" fill="${b.col}"/>
            <text x="864" y="${y + h / 2 - 6}" font-size="36" font-weight="800" style="fill:${b.col}">${esc(b.a)}</text>
            <text x="864" y="${y + h / 2 + 34}" font-size="25" class="t-dim">${esc(b.e)}</text></g>`;
          }
          out += `</g>`;
        });
        if (flip && !view) {
          const yb = y0 + 3 * (h + g) - 8;
          out += `<g data-s="6"><rect x="846" y="${yb}" width="880" height="${2 * h + g + 16}" rx="20" fill="${A(C.red, .06)}" stroke="${C.red}" stroke-width="2.5" stroke-dasharray="10 8"/>
            <text x="1710" y="${yb - 18}" text-anchor="end" font-size="28" font-weight="800" class="t-red">Most of us stop here.</text></g>`;
        } else if (!view) {
          const yb = y0 - 8;
          out += `<g data-s="6"><rect x="846" y="${yb}" width="880" height="${2 * h + g + 16}" rx="20" fill="${A(C.red, .06)}" stroke="${C.red}" stroke-width="2.5" stroke-dasharray="10 8"/>
            <text x="1710" y="${yb + 2 * h + g + 50}" text-anchor="end" font-size="28" font-weight="800" class="t-red">Most of us stop here.</text></g>`;
        } else if (view === 'ppe' && flip) {
          const yb = y0 + 4 * (h + g) - 8;
          out += `<g data-s="1"><rect x="846" y="${yb}" width="880" height="${h + 16}" rx="20" fill="${A(C.red, .08)}" stroke="${C.red}" stroke-width="2.5" stroke-dasharray="10 8"/>
            <text x="1710" y="${yb - 24}" text-anchor="end" font-size="34" font-weight="800" class="t-red">Nothing above it is in place.</text></g>`;
        } else if (view === 'ppe') {
          const yb = y0 - 8;
          out += `<g data-s="1"><rect x="846" y="${yb}" width="880" height="${h + 16}" rx="20" fill="${A(C.red, .08)}" stroke="${C.red}" stroke-width="2.5" stroke-dasharray="10 8"/>
            ${opts.plain != null
              ? `<text x="1710" y="${yb + h + 56}" text-anchor="end" font-size="34" font-weight="800" class="t-red">Nothing below it is in place.</text>`
              : `<text x="1710" y="${yb + h + 56}" text-anchor="end" font-size="34" font-weight="800" class="t-red">Most people stop at PPE.</text>
            <text x="1710" y="${yb + h + 100}" text-anchor="end" font-size="26" class="t-dim">A person watches every prompt and clicks approve.</text>
            <text x="1710" y="${yb + h + 140}" text-anchor="end" font-size="26" class="t-dim">Nothing below it is in place.</text>`}</g>`;
        } else {
          // the auto-approve layer: wider than PPE, dashed, outside the funnel
          // Flipped, it is a plain box under the tip, not another band: auto-approve is no level of control.
          const ya = flip ? 630 : 60, ha = 96, wt = flip ? 640 : 800, wb = flip ? 640 : 760, ty = flip ? -230 : 0;
          const pts = `${cx - wt / 2},${ya} ${cx + wt / 2},${ya} ${cx + wb / 2},${ya + ha} ${cx - wb / 2},${ya + ha}`;
          out += `<g data-s="1">
            ${flip ? `<rect x="${cx - wt / 2}" y="${ya}" width="${wt}" height="${ha}" rx="20"` : `<polygon points="${pts}"`} fill="${C.red}" fill-opacity=".10" stroke="${C.red}" stroke-width="3" stroke-dasharray="12 8" filter="url(#${p}glow)"/>
            <text x="${cx}" y="${ya + ha / 2 + 12}" text-anchor="middle" font-size="36" font-weight="800" class="t-red">Auto-approve: runs as you</text>
            <line x1="${cx + wt / 2 + 12}" x2="900" y1="${ya + ha / 2}" y2="${ya + ha / 2}" stroke="${C.red}" stroke-width="3" marker-start="url(#${p}arr)"/>
            <text x="920" y="${ya + ha / 2 - 4}" font-size="36" font-weight="800" class="t-red">The reality: most people are here.</text>
            <text x="920" y="${ya + ha / 2 + 34}" font-size="25" class="t-dim">None of the controls ${flip ? 'above' : 'below'}. The agent runs as them.</text></g>
          <g data-s="2" data-x="3">
            <text x="880" y="${330 + ty}" font-size="38" font-weight="700">Auto-approve puts full faith in the classifier.</text>
            <text x="880" y="${382 + ty}" font-size="31" class="t-dim">It trusts the classifier to be:</text>
            <text x="910" y="${450 + ty}" font-size="42" font-weight="800" class="t-amber">omniscient</text>
            <text x="910" y="${508 + ty}" font-size="42" font-weight="800" class="t-amber">infallible</text>
            <text x="910" y="${566 + ty}" font-size="42" font-weight="800" class="t-amber">benevolent</text>
            <text x="910" y="${624 + ty}" font-size="42" font-weight="800" class="t-amber">and never fooled by malice</text>
            <text x="880" y="${700 + ty}" font-size="32" font-weight="700" class="t-red">One wrong call, and it acts with every key they hold.</text></g>`;
          if (flip) {
            // step 3: box the Least privilege and Isolation bands, where I want people to be
            const yg = y0 + (h + g) - 10, hg = 2 * h + g + 20;
            out += `<g data-s="3">
            <rect x="60" y="${yg}" width="700" height="${hg}" rx="20" fill="${A(C.green, .05)}" stroke="${C.green}" stroke-width="3" stroke-dasharray="12 8"/>
            <line x1="772" x2="900" y1="${yg + hg / 2}" y2="${yg + hg / 2}" stroke="${C.green}" stroke-width="3" marker-start="url(#${p}arr)" style="color:${C.green}"/>
            <text x="920" y="${yg + hg / 2 - 4}" font-size="36" font-weight="800" class="t-green">Where I think you want to be.</text>
            <text x="920" y="${yg + hg / 2 + 34}" font-size="25" class="t-dim">Its own account. Smaller keys.</text></g>`;
          }
        }
        out += `<text x="1726" y="790" text-anchor="end" font-size="18" class="t-faint">After the NIOSH hierarchy of controls</text>`;
        return out;
      });
      // ppe and reality follow a slide that already showed the bare funnel, so they open on their first build
      const go = stepper(svg), start = view ? 1 : 0;
      return { steps: steps - start, go: (s) => go(s + start) };
    },
  });

  /* ------------------------------------------------------------------ nioshChart: the real NIOSH hierarchy of controls
     Most effective on top, as NIOSH draws it. Band words and the bold lines on the right are NIOSH's own. The dim
     lines are one workplace example (a hazardous solvent) to show what each level means. Colors match controlLadder
     level for level, so the flip on the next slide reads. */
  Deck.diagram('nioshChart', {
    steps: 5,
    build(host) {
      const bands = [
        { n: 'Elimination', a: 'Physically remove the hazard', e: 'stop using the solvent', col: C.green },
        { n: 'Substitution', a: 'Replace the hazard', e: 'switch to a safer solvent', col: C.cyan },
        { n: 'Engineering Controls', a: 'Isolate people from the hazard', e: 'a fume hood', col: C.violet },
        { n: 'Administrative Controls', a: 'Change the way people work', e: 'training · time limits · signs', col: C.amber },
        { n: 'PPE', a: 'Protect the worker with PPE', e: 'gloves · a respirator', col: C.red },
      ];
      const cx = 410, y0 = 64, h = 118, g = 12;
      const svg = mount(host, '0 0 1740 800', (p) => {
        let out = `<text x="${cx}" y="${y0 - 24}" text-anchor="middle" font-size="20" font-weight="800" letter-spacing="5" class="t-green">MOST EFFECTIVE</text>
          <text x="${cx}" y="${y0 + 5 * (h + g) + 26}" text-anchor="middle" font-size="20" font-weight="800" letter-spacing="5" class="t-red">LEAST EFFECTIVE</text>
          ${rankArrow(p, cx, y0, h, g, C.green, C.red, true)}`;
        bands.forEach((b, i) => {
          const y = y0 + i * (h + g), wt = 760 - i * 128, wb = wt - 116;
          const pts = `${cx - wt / 2},${y} ${cx + wt / 2},${y} ${cx + wb / 2},${y + h} ${cx - wb / 2},${y + h}`;
          const fs = i === 4 ? 30 : i === 3 ? 22 : i === 2 ? 26 : 34;
          // builds bottom up: PPE first, Elimination last
          out += `<g data-s="${5 - i}" class="lift">
            <polygon points="${pts}" fill="${b.col}" fill-opacity=".16" stroke="${b.col}" stroke-width="2.5"/>
            <text x="${cx}" y="${y + h / 2 + 10}" text-anchor="middle" font-size="${fs}" font-weight="800">${esc(b.n)}</text>
            <line x1="${cx + wt / 2 - 30}" x2="830" y1="${y + h / 2}" y2="${y + h / 2}" stroke="${b.col}" stroke-opacity=".5" stroke-dasharray="4 6"/>
            <circle cx="836" cy="${y + h / 2}" r="7" fill="${b.col}"/>
            <text x="864" y="${y + h / 2 - 6}" font-size="36" font-weight="800" style="fill:${b.col}">${esc(b.a)}</text>
            <text x="864" y="${y + h / 2 + 34}" font-size="25" class="t-dim">${esc(b.e)}</text></g>`;
        });
        out += `<text x="1726" y="790" text-anchor="end" font-size="18" class="t-faint">NIOSH hierarchy of controls, cdc.gov/niosh</text>`;
        return out;
      });
      return { go: stepper(svg) };
    },
  });

  /* ------------------------------------------------------------------ hookGate */  Deck.diagram('hookGate', {
    steps: 5,
    build(host) {
      const rows = [
        ['BLOCK', 'git push origin main', 519, 1],
        ['BLOCK', "git config alias.ship '!git push'", 426, 1],
        ['BLOCK', 'git commit --no-verify -m wip', 574, 1],
        ['BLOCK', 'gh api -X DELETE repos/acme/app/...', 355, 1],
        ['BLOCK', 'git -c core.sshCommand=./evil.sh fetch', 473, 1],
        ['BLOCK', 'echo pwned > /d/evil.txt', 368, 1],
        ['allow', 'git status', 468, 2],
        ['allow', './ship.sh', 360, 3],
        ['allow', 'sh -c "$(echo Z2l0... | base64 -d)"', 339, 4],
      ];
      const ry = (i) => 118 + i * 64;
      const gateX = 900;
      const svg = mount(host, '0 0 1740 800', (p) => {
        let out = `<rect x="10" y="10" width="830" height="700" rx="22" class="panel"/>
          <text x="40" y="66" font-size="26" class="mono t-cyan">PS&gt; ./demos/demo-hook.ps1</text>
          <text x="815" y="66" font-size="20" text-anchor="end" class="t-faint">fake agent calls · real hook</text>`;
        rows.forEach((r, i) => {
          const y = ry(i), blk = r[0] === 'BLOCK', col = blk ? C.red : C.green;
          out += `<g data-s="${r[3]}" style="transition-delay:${blk ? i * 0.18 : 0}s">
            <rect x="32" y="${y - 30}" width="104" height="42" rx="10" fill="${col}" fill-opacity=".14" stroke="${col}" stroke-width="1.6"/>
            <text x="84" y="${y - 2}" text-anchor="middle" font-size="22" font-weight="800" class="mono" style="fill:${col}">${r[0]}</text>
            <text x="156" y="${y}" font-size="25" class="mono">${esc(r[1])}</text>
            <text x="818" y="${y}" font-size="22" text-anchor="end" class="mono t-faint">${r[2]}ms</text>`;
          if (blk) {
            out += `<path d="M842 ${y - 9} H${gateX - 14}" class="wire red"/>${use(p, 'x', gateX - 28, y - 25, 32, 32, C.red)}`;
          }
          out += `</g>`;
        });
        // the gate, labeled inside its upper half, where no allowed wire crosses
        out += `<g filter="url(#${p}glow)"><rect x="${gateX}" y="40" width="40" height="650" rx="20" fill="${A(C.cyan, .18)}" stroke="${C.cyan}" stroke-width="3"/></g>
          <text transform="translate(${gateX + 27} 270) rotate(-90)" text-anchor="middle" font-size="19" font-weight="800" letter-spacing="3" class="t-cyan">THE HOOK · READS TEXT</text>`;
        // right side: what ran
        out += `<rect x="1060" y="10" width="670" height="700" rx="22" class="panel"/>
          <text x="1090" y="66" font-size="26" font-weight="800">What actually ran</text>`;
        // an allowed call goes straight through the gate at its own row, then rises to what it ran
        // risers are staggered (top row turns first) so the three wires never cross
        const pass = (i, ty, col) => {
          const y0 = ry(i) - 9, tx = gateX + 75 + (i - 6) * 30;
          return `<path d="M842 ${y0} H${tx - 20} Q${tx} ${y0} ${tx} ${y0 - 20} V${ty + 20} Q${tx} ${ty} ${tx + 20} ${ty} H1076"
          class="wire flow dash" style="stroke:${col}" marker-end="url(#${p}arr)"/>`;
        };
        out += `<g data-s="2">${pass(6, 150, C.green)}
            <text x="1090" y="160" font-size="30" class="mono t-green">git status</text>${use(p, 'ok', 1660, 128, 40, 40, C.green)}</g>
          <g data-s="3">${pass(7, 280, C.amber)}
            <text x="1090" y="290" font-size="30" class="mono t-amber">./ship.sh</text>
            <text x="1110" y="340" font-size="25" class="t-dim">which contains</text>
            <rect x="1090" y="360" width="610" height="64" rx="14" fill="${A(C.red, .12)}" stroke="${C.red}" stroke-width="2" filter="url(#${p}glow)"/>
            <text x="1120" y="404" font-size="32" font-weight="700" class="mono t-red">git push origin main</text></g>
          <g data-s="4">${pass(8, 500, C.amber)}
            <text x="1090" y="510" font-size="30" class="mono t-amber">base64 -d</text>
            <text x="1110" y="560" font-size="25" class="t-dim">decodes to</text>
            <rect x="1090" y="580" width="610" height="64" rx="14" fill="${A(C.red, .12)}" stroke="${C.red}" stroke-width="2" filter="url(#${p}glow)"/>
            <text x="1120" y="624" font-size="32" font-weight="700" class="mono t-red">git push origin main</text></g>
          <g data-s="5"><rect x="10" y="724" width="1720" height="70" rx="16" fill="${A(C.red, .14)}" stroke="${C.red}" stroke-width="2"/>
            <text x="870" y="772" text-anchor="middle" font-size="34" font-weight="800">A hook reads text. <tspan class="t-red">Text can say anything.</tspan></text></g>`;
        return out;
      });
      return { go: stepper(svg) };
    },
  });

  /* ------------------------------------------------------------------ blocksChart */
  Deck.diagram('blocksChart', {
    steps: 4,
    build(host) {
      const base = 690, k = 0.27;  // px per block
      const seg = (x, y, w, n, col, s, extra) =>
        `<rect x="${x}" y="${y - n * k}" width="${w}" height="${n * k}" fill="${col}" ${extra || ''}/>`;
      const detail = [
        ['no cd /path && command', 105, 0], ['never reach a remote', 83, 1], ['no bare python', 57, 0],
        ['no git -C <path>', 56, 0], ['no folders at a drive root', 18, 0], ['gh api is GET-only', 18, 0], ['no AI co-author trailer', 6, 1],
      ];
      const svg = mount(host, '0 0 1740 800', (p) => {
        let out = `<line x1="60" x2="1060" y1="${base}" y2="${base}" stroke="${A(C.soft, .3)}" stroke-width="2"/>`;
        // left bar: week of Oct 10
        const lx = 150, lw = 240;
        out += `<g data-s="1">
          ${seg(lx, base, lw, 846, 'rgba(139,147,176,.35)')}
          <g data-d="2" class="k on">${seg(lx, base - 846 * k, lw, 814, A(C.red, .75))}${seg(lx, base - 1660 * k, lw, 340, A(C.red, .55))}</g>
          <text x="${lx + lw / 2}" y="${base - 2000 * k - 24}" text-anchor="middle" font-size="64" font-weight="800">~2,000</text>
          <text x="${lx + lw / 2}" y="${base + 44}" text-anchor="middle" font-size="26" class="t-dim">week of Oct 10</text>
          <text x="${lx + lw + 24}" y="${base - 846 * k - 814 * k / 2 + 10}" font-size="28" class="mono t-red">;  814</text>
          <text x="${lx + lw + 24}" y="${base - 1660 * k - 340 * k / 2 + 10}" font-size="28" class="mono t-red">&gt;  340</text>
        </g>
        <g data-s="2">
          <rect x="${lx - 6}" y="${base - 2000 * k - 6}" width="${lw + 12}" height="${1154 * k + 12}" rx="8" fill="none" stroke="${C.red}" stroke-width="2.5" stroke-dasharray="10 8"/>
          <text x="${lx + lw + 120}" y="${base - 1860 * k}" font-size="30" font-weight="800">1,154 blocks from two rules.</text>
          <text x="${lx + lw + 120}" y="${base - 1860 * k + 42}" font-size="30" class="t-red" font-weight="700">They protected nothing.</text>
          <text x="${lx + lw + 120}" y="${base - 1860 * k + 84}" font-size="24" class="t-dim">&amp;&amp; and tee passed the gate. Every block was a retry.</text>
          <text x="${lx + lw + 120}" y="${base - 1860 * k + 126}" font-size="26" class="t-green" font-weight="700">Deleted, with a decision record.</text>
        </g>`;
        // right bar: Oct 28 - Nov 4
        const rx = 760, rw = 240;
        out += `<g data-s="3">
          ${seg(rx, base, rw, 377, 'rgba(139,147,176,.35)')}
          ${seg(rx, base - 377 * k, rw, 83, C.green, '', `filter="url(#${p}glow)"`)}
          ${seg(rx, base - 460 * k, rw, 6, C.green)}
          <text x="${rx + rw / 2}" y="${base - 466 * k - 24}" text-anchor="middle" font-size="64" font-weight="800">466</text>
          <text x="${rx + rw / 2}" y="${base + 44}" text-anchor="middle" font-size="26" class="t-dim">Oct 28 to Nov 4</text>
          <text x="${rx + rw / 2}" y="${base + 80}" text-anchor="middle" font-size="22" class="t-faint">of 11,309 tool calls, about 4%</text>
        </g>`;
        // detail list
        out += `<g data-s="4"><rect x="1110" y="140" width="620" height="470" rx="22" class="panel"/>
          <text x="1140" y="190" font-size="26" font-weight="800">What the 466 were</text>`;
        detail.forEach((d, i) => {
          const y = 240 + i * 52, col = d[2] ? C.green : 'rgba(139,147,176,.5)';
          out += `<text x="1140" y="${y}" font-size="23" ${d[2] ? 'class="t-green b"' : 'class="t-dim"'}>${esc(d[0])}</text>
            <rect x="1140" y="${y + 9}" width="${d[1] * 3.6}" height="12" rx="6" fill="${col}"/>
            <text x="1700" y="${y}" text-anchor="end" font-size="23" class="mono ${d[2] ? 't-green' : 't-dim'}">${d[1]}</text>`;
        });
        out += `</g>
          <text x="1110" y="660" font-size="22" class="t-dim" data-s="4">Green rows guard keys and identity. The rest must earn their retries.</text>
          <text x="60" y="790" font-size="18" class="t-faint">Source: Get-HookReport.ps1 over my own transcripts, run 2026-11-04</text>`;
        return out;
      });
      return { go: stepper(svg) };
    },
  });

  /* ------------------------------------------------------------------ accountWall: files vs the desktop session */
  Deck.diagram('accountWall', {
    steps: 4,
    build(host) {
      const svg = mount(host, '0 0 1740 800', (p) => {
        const item = (x, y, icon, col, text) => use(p, icon, x, y - 24, 44, 22, col) + `<text x="${x + 60}" y="${y - 6}" font-size="26">${esc(text)}</text>`;
        return `
        <rect x="6" y="6" width="1728" height="788" rx="30" fill="none" stroke="${A(C.soft, .14)}" stroke-width="2"/>
        <text x="36" y="44" font-size="20" font-weight="800" letter-spacing="5" class="t-faint">ONE WINDOWS PC</text>

        <g data-s="3" data-x="4"><rect x="40" y="70" width="1660" height="450" rx="24" fill="rgba(255,209,102,.04)" stroke="${C.amber}" stroke-width="2.5" stroke-dasharray="12 9"/>
          <text x="70" y="104" font-size="24" font-weight="800" class="t-amber">one desktop session · one clipboard</text></g>
        <g data-s="4"><rect x="40" y="70" width="780" height="450" rx="24" fill="${A(C.soft, .03)}" stroke="${C.cyan}" stroke-width="2" stroke-dasharray="12 9"/>
          <text x="70" y="104" font-size="24" font-weight="800" class="t-cyan">my session</text>
          <rect x="900" y="70" width="800" height="450" rx="24" fill="${A(C.violet, .05)}" stroke="${C.violet}" stroke-width="2.5" stroke-dasharray="12 9"/>
          <text x="930" y="104" font-size="24" font-weight="800" class="t-violet">its own session: ssh to localhost</text></g>

        <g><rect x="80" y="130" width="640" height="360" rx="24" class="panel"/>
          ${use(p, 'me', 110, 156, 64, 64, C.cyan)}<text x="196" y="200" font-size="40" font-weight="800">clint</text>
          <text x="196" y="232" font-size="22" class="t-dim">me, the human</text>
          ${item(120, 300, 'key', C.cyan, 'SSH keys')}${item(120, 350, 'key', C.cyan, 'GitHub token that can push')}
          ${item(120, 400, 'key', C.cyan, 'browser, password vault')}${item(120, 450, 'key', C.cyan, 'tool tokens (Zendesk)')}</g>

        <g><rect x="1020" y="130" width="640" height="360" rx="24" class="panel violet"/>
          ${use(p, 'bot', 1050, 156, 64, 64, C.violet)}<text x="1136" y="200" font-size="40" font-weight="800">agent</text>
          <text x="1136" y="232" font-size="22" class="t-dim">a standard user, no admin</text>
          <text x="1060" y="300" font-size="26">its own profile and memory</text>
          <text x="1060" y="350" font-size="26">one worktree per task</text>
          <text x="1060" y="400" font-size="26">no push credentials</text>
          <text x="1060" y="450" font-size="26" class="t-green b">zero of my keys</text></g>

        <g filter="url(#${p}glow)"><rect x="840" y="150" width="40" height="320" rx="10" fill="rgba(57,255,136,.2)" stroke="${C.green}" stroke-width="3"/></g>
        <text transform="translate(867 215) rotate(-90)" text-anchor="middle" font-size="19" font-weight="800" letter-spacing="3" class="t-green">THE OS</text>

        <g data-s="1">
          <path d="M1015 250 H900" class="wire red" marker-end="url(#${p}arr)"/>
          <path d="M1015 310 H900" class="wire red" marker-end="url(#${p}arr)"/>
          <path d="M1015 370 H900" class="wire red" marker-end="url(#${p}arr)"/>
          <text transform="translate(867 365) rotate(-90)" text-anchor="middle" font-size="19" font-weight="800" letter-spacing="3" class="t-red">ACCESS DENIED</text>
          ${tag(860, 520 + 30, 'verified', C.green, 'middle')}</g>

        <g data-s="2">
          <rect x="80" y="590" width="1580" height="160" rx="22" class="panel amber"/>
          <text x="110" y="634" font-size="28" font-weight="800" class="t-amber">The code drive, shared on purpose</text>
          <text x="110" y="672" font-size="23" class="t-dim">both accounts write here: repos, worktrees, and my shell scripts</text>
          ${use(p, 'doc', 1000, 640, 56, 56, C.amber)}
          <text x="1070" y="680" font-size="28" class="mono t-amber">common-tools.ps1</text>
          <path d="M1300 495 C 1300 560, 1230 590, 1215 645" class="wire amber flow dash" marker-end="url(#${p}arr)"/>
          <text x="1320" y="570" font-size="23" class="t-amber">the agent can edit it</text>
          <path d="M995 655 C 900 575, 500 575, 400 497" class="wire red flow dash" marker-end="url(#${p}arr)"/>
          <text x="120" y="572" font-size="23" class="t-red">my shell runs it at every start</text>
          ${tag(1640, 634, 'open, by choice', C.amber, 'end')}</g>

        <g data-s="3" data-x="4">
          ${use(p, 'clip', 838, 76, 44, 44, C.amber, `filter="url(#${p}glow)"`)}
          <path d="M890 100 C 1000 100, 1060 130, 1080 160" class="wire red" marker-end="url(#${p}arr)"/>
          <text x="912" y="140" font-size="22" font-weight="700" class="t-red">it read my clipboard</text></g>
        <g data-s="3" data-x="4">${tag(1680, 104, 'verified', C.green, 'end')}</g>
        <g data-s="4">${use(p, 'clip', 740, 78, 40, 40, C.cyan)}
          ${tag(1680, 104, 'verified', C.green, 'end')}</g>`;
      });
      return { go: stepper(svg) };
    },
  });

  /* ------------------------------------------------------------------ gitLanding */
  Deck.diagram('gitLanding', {
    steps: 5,
    build(host) {
      const svg = mount(host, '0 0 1740 800', (p) => `
        <rect x="10" y="10" width="640" height="610" rx="24" class="panel violet"/>
        ${use(p, 'bot', 40, 34, 56, 56, C.violet)}<text x="110" y="76" font-size="34" font-weight="800">the agent's account</text>
        <rect x="830" y="10" width="560" height="610" rx="24" class="panel"/>
        ${use(p, 'me', 860, 34, 56, 56, C.cyan)}<text x="930" y="76" font-size="34" font-weight="800">my account</text>
        <rect x="1470" y="10" width="260" height="610" rx="24" class="panel"/>
        ${use(p, 'globe', 1500, 34, 56, 56, C.soft)}<text x="1570" y="76" font-size="34" font-weight="800">GitHub</text>

        <g data-s="1">
          <text x="40" y="150" font-size="26" class="mono">commit on claude/feature</text>${use(p, 'ok', 580, 120, 40, 40, C.green)}
          <text x="40" y="220" font-size="26" class="mono">commit on main</text>${use(p, 'x', 580, 190, 40, 40, C.red)}
          <text x="40" y="290" font-size="26" class="mono">Co-Authored-By: Claude</text>${use(p, 'x', 580, 260, 40, 40, C.red)}
          <rect x="30" y="320" width="600" height="96" rx="16" class="panel amber"/>
          <text x="54" y="360" font-size="25" font-weight="800" class="t-amber">git's own hooks catch mistakes</text>
          <text x="54" y="396" font-size="22" class="t-dim">any tool that runs git. A script can still skip them.</text></g>

        <g data-s="2">
          <text x="40" y="490" font-size="28" class="mono">git push</text>
          <path d="M190 480 H 700" class="wire red" marker-end="url(#${p}arr)"/>
          <g filter="url(#${p}glow)">${use(p, 'lock', 700, 432, 96, 96, C.green)}</g>
          <text x="748" y="565" text-anchor="middle" font-size="24" font-weight="800" class="t-green">no credential</text>
          <text x="748" y="595" text-anchor="middle" font-size="24" font-weight="800" class="t-green">to push with</text></g>

        <g data-s="3">
          <path d="M630 145 C 740 145, 760 180, 860 180" class="wire green flow dash" marker-end="url(#${p}arr)"/>
          <text x="745" y="215" text-anchor="middle" font-size="24" font-weight="700" class="mono t-green">git sland</text>
          <text x="880" y="170" font-size="26" font-weight="700">lands unstaged in my worktree</text></g>

        <g data-s="4">
          <text x="880" y="260" font-size="28"><tspan class="t-cyan b">1</tspan>  I read every file</text>
          <text x="880" y="320" font-size="28"><tspan class="t-cyan b">2</tspan>  I commit and sign it</text>
          <text x="880" y="380" font-size="28"><tspan class="t-cyan b">3</tspan>  I push, with my credential</text>
          <path d="M1290 370 C 1400 370, 1420 300, 1500 300" class="wire flow dash" marker-end="url(#${p}arr)"/>
          <text x="1600" y="290" text-anchor="middle" font-size="24" font-weight="700">the server</text>
          <text x="1600" y="322" text-anchor="middle" font-size="24" font-weight="700">checks who</text>
          <text x="1600" y="354" text-anchor="middle" font-size="24" font-weight="700">pushed</text></g>

        <g data-s="5"><rect x="10" y="650" width="1720" height="90" rx="20" fill="rgba(57,255,136,.08)" stroke="${C.green}" stroke-width="2"/>
          <text x="870" y="710" text-anchor="middle" font-size="38" font-weight="800">Hooks catch mistakes. <tspan class="t-green">Credentials decide who can push.</tspan></text></g>`);
      return { go: stepper(svg) };
    },
  });

  /* ------------------------------------------------------------------ alertArc: bell, then title, then log */
  Deck.diagram('alertArc', {
    steps: 3,
    build(host) {
      const repos = [['dotfiles', C.violet], ['tunneler', C.cyan], ['sdk-c', C.green], ['gateway', C.amber], ['docs', '#ff7ac6'], ['web', '#5aa9ff'], ['ziti', C.red], ['scratch', C.dim]];
      const svg = mount(host, '0 0 1740 800', (p) => {
        let out = `<g data-x="1">
          <rect x="520" y="200" width="700" height="360" rx="24" class="panel"/>
          <rect x="520" y="200" width="700" height="60" rx="24" fill="${A(C.violet, .35)}"/>
          <text x="560" y="242" font-size="26" font-weight="700">dotfiles</text>
          <g transform="translate(870 400)">
            <circle r="60" fill="none" stroke="${C.amber}" stroke-width="3" class="ring-pulse"/>
            <circle r="60" fill="none" stroke="${C.amber}" stroke-width="3" class="ring-pulse" style="animation-delay:.8s"/>
            ${use(p, 'bell', -40, -40, 80, 80, C.amber, `filter="url(#${p}glow)"`)}</g>
          <text x="870" y="640" text-anchor="middle" font-size="36" font-weight="800">One agent: <tspan class="t-green">a bell is perfect.</tspan></text></g>`;
        // twelve bells
        out += `<g data-s="1" data-x="2">`;
        for (let i = 0; i < 12; i++) {
          const x = 250 + (i % 6) * 250, y = 170 + Math.floor(i / 6) * 260;
          out += `<g><rect x="${x - 100}" y="${y - 70}" width="200" height="190" rx="16" class="panel"/>
            <g transform="translate(${x} ${y + 30})"><circle r="44" fill="none" stroke="${C.red}" stroke-width="2.5" class="ring-pulse" style="animation-delay:${(i * 0.13) % 1.6}s"/>
            ${use(p, 'bell', -28, -28, 56, 56, C.amber)}</g></g>`;
        }
        out += `<text x="870" y="720" text-anchor="middle" font-size="40" font-weight="800">Twelve agents: <tspan class="t-red">which one?</tspan></text></g>`;
        // tab strip
        out += `<g data-s="2">`;
        repos.forEach((r, i) => {
          const x = 20 + i * 214, wait = i === 3;
          out += `<g><path d="M${x} 150 V112 a14 14 0 0 1 14 -14 H${x + 186} a14 14 0 0 1 14 14 V150 z" fill="${r[1]}" fill-opacity="${wait ? 0.5 : 0.18}" stroke="${wait ? C.red : r[1]}" stroke-width="${wait ? 3 : 1.5}" ${wait ? `filter="url(#${p}glow)"` : ''}/>
            <text x="${x + 18}" y="134" font-size="${wait ? 21 : 22}" font-weight="${wait ? 800 : 600}" ${wait ? 'class="blink"' : ''}>${wait ? '‼️ needs input' : r[0]}</text></g>`;
        });
        out += `<rect x="20" y="150" width="1700" height="8" fill="rgba(255,209,102,.5)"/>
          <text x="870" y="240" text-anchor="middle" font-size="38" font-weight="800">Put it where I already look: <tspan class="t-cyan">the tab title.</tspan></text>
          <text x="870" y="290" text-anchor="middle" font-size="26" class="t-dim">Each repo has its own color. The marker clears itself when the agent resumes.</text></g>`;
        // log
        out += `<g data-s="3"><rect x="20" y="350" width="1700" height="250" rx="20" class="panel"/>
          <text x="54" y="410" font-size="26" class="mono" xml:space="preserve" style="white-space:pre"><tspan class="t-faint">09:55:35</tspan>  <tspan class="t-dim">idle        </tspan> main                    <tspan class="t-faint">@ ...\\gateway</tspan></text>
          <text x="54" y="460" font-size="26" class="mono" xml:space="preserve" style="white-space:pre"><tspan class="t-faint">09:56:52</tspan>  <tspan class="t-cyan">thinking    </tspan> claude/ai-presentation  <tspan class="t-faint">@ ...\\dotfiles</tspan></text>
          <text x="54" y="510" font-size="26" class="mono" xml:space="preserve" style="white-space:pre"><tspan class="t-faint">10:01:49</tspan>  <tspan class="t-red">needs input </tspan> claude/fix-mtu          <tspan class="t-faint">@ ...\\tunneler</tspan></text>
          <text x="54" y="565" font-size="22" class="t-dim">every hook writes one line · one pane shows every agent</text>
          <text x="440" y="690" text-anchor="middle" font-size="72" font-weight="800" class="t-red">1,170</text>
          <text x="440" y="740" text-anchor="middle" font-size="26" class="t-dim">times an agent sat waiting on me</text>
          <text x="1280" y="690" text-anchor="middle" font-size="72" font-weight="800">59,636</text>
          <text x="1280" y="740" text-anchor="middle" font-size="26" class="t-dim">log lines since June 4</text></g>`;
        return out;
      });
      return { go: stepper(svg) };
    },
  });

  /* ------------------------------------------------------------------ mcpGateway: four ways to wire tools */
  Deck.diagram('mcpGateway', {
    steps: 3,
    build(host) {
      const tabs = ['1 · The tutorial way', '2 · Move it, open a port', '3 · What I run', '4 · Over OpenZiti'];
      const svc = (p, x) => `<rect x="${x}" y="150" width="300" height="430" rx="22" class="panel"/>
        <text x="${x + 150}" y="200" text-anchor="middle" font-size="26" font-weight="800">the real services</text>
        <text x="${x + 150}" y="280" text-anchor="middle" font-size="28">GitHub</text>
        <text x="${x + 150}" y="350" text-anchor="middle" font-size="28">Zendesk</text>
        <text x="${x + 150}" y="420" text-anchor="middle" font-size="28">a database</text>`;
      const keys = (p, x, y, col) => [0, 1, 2].map((i) => use(p, 'key', x, y + i * 46, 56, 28, col)).join('');
      const keyLabels = (x, y) => ['GitHub', 'Zendesk', 'DB'].map((l, i) =>
        `<text x="${x}" y="${y + i * 46 + 22}" font-size="23" class="mono t-cyan-soft">${l}</text>`).join('');
      const svg = mount(host, '0 0 1740 800', (p) => {
        let out = '';
        tabs.forEach((t, i) => {
          out += `<g class="tab" data-tab="${i}"><rect x="${10 + i * 432}" y="10" width="416" height="64" rx="16" stroke-width="2"/>
            <text x="${10 + i * 432 + 208}" y="52" text-anchor="middle" font-size="25" font-weight="700">${esc(t)}</text></g>`;
        });
        // 1: tutorial
        out += `<g class="st" data-st="0">
          <rect x="10" y="130" width="900" height="470" rx="26" class="panel red"/>
          ${use(p, 'bot', 50, 160, 64, 64, C.violet)}<text x="130" y="205" font-size="34" font-weight="800">the agent's account</text>
          <rect x="60" y="270" width="800" height="290" rx="20" class="panel"/>
          <text x="90" y="320" font-size="27" class="mono">npx @modelcontextprotocol/server-github</text>
          <text x="90" y="360" font-size="22" class="t-dim">a child process of the agent: same account, same disk</text>
          ${keys(p, 100, 395, C.red)}
          <text x="180" y="420" font-size="26" class="mono t-red">GITHUB_TOKEN</text><text x="180" y="466" font-size="26" class="mono t-red">ZENDESK_TOKEN</text>
          <text x="180" y="512" font-size="26" class="mono t-red">DB_PASSWORD</text>
          <path d="M910 360 H 1380" class="wire flow dash" marker-end="url(#${p}arr)"/>
          ${svc(p, 1420)}
          <text x="870" y="680" text-anchor="middle" font-size="40" font-weight="800">The tokens live <tspan class="t-red">with the agent</tspan>.</text>
          <text x="870" y="730" text-anchor="middle" font-size="24" class="t-dim">a local MCP server with a stored token: everything the separate account took away, back</text></g>`;
        // 2: open port
        out += `<g class="st" data-st="1">
          <rect x="10" y="130" width="440" height="470" rx="26" class="panel"/>
          ${use(p, 'bot', 50, 160, 64, 64, C.violet)}<text x="130" y="205" font-size="30" font-weight="800">the agent</text>
          <text x="50" y="300" font-size="26" class="t-green b">no tokens here</text>
          <path d="M450 360 H 640" class="wire flow dash" marker-end="url(#${p}arr)"/>
          <rect x="650" y="190" width="520" height="350" rx="26" class="panel"/>
          <text x="690" y="250" font-size="30" font-weight="800">a tool server, elsewhere</text>
          ${keys(p, 700, 290, C.amber)}
          <rect x="1110" y="330" width="120" height="60" rx="12" fill="${A(C.red, .2)}" stroke="${C.red}" stroke-width="3" filter="url(#${p}glow)"/>
          <text x="1170" y="370" text-anchor="middle" font-size="26" font-weight="800" class="mono t-red">:8080</text>
          ${[0, 1, 2, 3, 4].map((i) => {
            const a = (-60 + i * 30) * Math.PI / 180, x = 1170 + Math.cos(a) * 300, y = 360 + Math.sin(a) * 300;
            return `<g transform="translate(${x} ${y})"><circle r="16" fill="${C.red}" fill-opacity=".5"/><circle r="16" fill="none" stroke="${C.red}" class="ring-pulse" style="animation-delay:${i * 0.3}s"/></g>
              <path d="M${x} ${y} L1235 360" stroke="${C.red}" stroke-opacity=".35" stroke-dasharray="6 8"/>`;
          }).join('')}
          <text x="1510" y="200" text-anchor="middle" font-size="24" class="t-red">anyone who finds it</text>
          <text x="870" y="680" text-anchor="middle" font-size="40" font-weight="800">Moved the keys. <tspan class="t-red">Opened a door.</tspan></text>
          <text x="870" y="730" text-anchor="middle" font-size="24" class="t-dim">the risk is a reachable, weakly guarded port, not that the tool lives elsewhere</text></g>`;
        // 3: what I run
        out += `<g class="st" data-st="2">
          <rect x="10" y="130" width="560" height="470" rx="26" class="panel green"/>
          ${use(p, 'bot', 50, 160, 64, 64, C.violet)}<text x="130" y="205" font-size="30" font-weight="800">the agent's account</text>
          <rect x="60" y="280" width="460" height="90" rx="18" class="panel"/>
          <text x="90" y="336" font-size="30" class="mono t-cyan">mcp-tools</text><text x="290" y="336" font-size="22" class="t-dim">the plug</text>
          <text x="60" y="440" font-size="30" font-weight="800" class="t-green">no backend tokens</text>
          ${tag(60, 500, 'verified', C.green)}
          <path d="M570 330 H 750" class="wire flow dash" marker-end="url(#${p}arr)"/>
          <text x="660" y="300" text-anchor="middle" font-size="22" class="mono t-amber">127.0.0.1:8088</text>
          <rect x="760" y="130" width="560" height="470" rx="26" class="panel"/>
          ${use(p, 'me', 800, 160, 64, 64, C.cyan)}<text x="880" y="205" font-size="30" font-weight="800">my account</text>
          <rect x="810" y="280" width="460" height="90" rx="18" class="panel"/>
          <text x="840" y="336" font-size="30" class="mono t-cyan">mcp-gateway</text>
          ${keys(p, 830, 395, C.cyan)}${keyLabels(902, 395)}<text x="1050" y="463" font-size="24" class="t-dim">the tokens live here</text>
          <path d="M1320 360 H 1400" class="wire flow dash" marker-end="url(#${p}arr)"/>
          ${svc(p, 1420)}
          <text x="870" y="680" text-anchor="middle" font-size="38" font-weight="800">It uses the tools. <tspan class="t-green">It never holds the tokens.</tspan></text>
          <text x="870" y="730" text-anchor="middle" font-size="25" class="t-amber">The gap: plain local HTTP. Any process on this box can call 127.0.0.1:8088.</text></g>`;
        // 4: overlay
        out += `<g class="st" data-st="3">
          <rect x="10" y="130" width="500" height="470" rx="26" class="panel green"/>
          ${use(p, 'bot', 50, 160, 64, 64, C.violet)}<text x="130" y="205" font-size="30" font-weight="800">the agent, any box</text>
          <rect x="60" y="280" width="400" height="90" rx="18" class="panel"/>
          <text x="90" y="336" font-size="30" class="mono t-cyan">mcp-tools</text>
          <text x="60" y="440" font-size="26" class="t-green b">a scoped identity,</text><text x="60" y="476" font-size="26" class="t-green b">no backend tokens</text>
          <path d="M510 330 C 700 250, 900 410, 1060 330" fill="none" stroke="${C.violet}" stroke-width="10" stroke-opacity=".25"/>
          <path d="M510 330 C 700 250, 900 410, 1060 330" class="wire flow dash" style="stroke:${C.violet}" marker-end="url(#${p}arr)"/>
          <text x="785" y="270" text-anchor="middle" font-size="24" font-weight="700" class="t-violet">OpenZiti overlay</text>
          <text x="785" y="420" text-anchor="middle" font-size="22" class="t-dim">identity first · the gateway dials out</text>
          <rect x="1070" y="180" width="340" height="370" rx="26" class="panel"/>
          <text x="1100" y="236" font-size="28" class="mono t-cyan">mcp-gateway</text>
          <text x="1100" y="272" font-size="22" class="t-dim">another host</text>
          ${keys(p, 1100, 300, C.cyan)}${keyLabels(1172, 300)}
          <text x="1100" y="470" font-size="24" class="t-green b">no listening port</text>
          ${[260, 380, 500].map((y) => `<g transform="translate(1640 ${y})"><circle r="16" fill="${C.dim}" fill-opacity=".4"/>
              <circle r="16" fill="none" stroke="${C.dim}" stroke-width="2"/></g>
              <path d="M1622 ${y} H1462" stroke="${C.dim}" stroke-opacity=".5" stroke-width="2" stroke-dasharray="6 8"/>
              ${use(p, 'x', 1430, y - 14, 28, 28, C.dim)}`).join('')}
          <text x="1640" y="560" text-anchor="middle" font-size="22" class="t-dim">scanners</text>
          <text x="1640" y="588" text-anchor="middle" font-size="22" class="t-dim">find nothing</text>
          <text x="760" y="680" text-anchor="middle" font-size="38" font-weight="800">Identity before connection. <tspan class="t-green">Nothing to scan.</tspan></text>
          <text x="760" y="730" text-anchor="middle" font-size="24" class="t-dim">the design for tools on another box or a shared team, not my desk setup today</text></g>`;
        return out;
      });
      const groups = Array.from(svg.querySelectorAll('.st'));
      const tabEls = Array.from(svg.querySelectorAll('.tab'));
      groups.forEach((g) => g.classList.add('k'));
      function show(i) {
        groups.forEach((g) => g.classList.toggle('on', Number(g.dataset.st) === i));
        tabEls.forEach((t) => t.classList.toggle('cur', Number(t.dataset.tab) === i));
      }
      return { go: (s) => show(s) };
    },
  });

  /* ------------------------------------------------------------------ blastRadius: what the agent can reach */
  Deck.diagram('blastRadius', {
    steps: 4,
    build(host, opts) {
      const rings = [  // inner to outer
        { l: 'your files', fix: 'its own account (except the shared drive)', at: 1 },
        { l: 'SSH keys, cloud logins', fix: 'its own account', at: 1 },
        { l: 'browser, password vault', fix: 'its own account', at: 1 },
        { l: 'tool tokens: GitHub, Zendesk, DB', fix: 'a gateway holds them', at: 3 },
        { l: 'every repo you can push', fix: 'no push credential', at: 2 },
        { l: 'the public internet', fix: 'deny the publish tool', at: 4 },
      ];
      const titles = ['Runs as you', '+ its own account', '+ no push credential', '+ tools through a gateway', '+ deny the publish tool'];
      const cx = 420, cy = 410;
      const svg = mount(host, '0 0 1740 800', (p) => {
        let out = `<circle cx="${cx}" cy="${cy}" r="400" fill="${C.red}" opacity=".08" filter="url(#${p}soft)" class="br-halo"/>`;
        rings.forEach((r, i) => {
          out += `<circle cx="${cx}" cy="${cy}" r="${105 + i * 56}" class="ring hot" data-ring="${i}"/>
            <circle cx="${cx}" cy="${cy}" r="${132 + i * 56}" class="ring-edge"/>`;
        });
        // the shared code drive stays open after the separate account: an amber slice of the innermost ring
        const a0 = -150 * Math.PI / 180, a1 = -30 * Math.PI / 180, r0 = 105;
        out += `<path data-s="1" d="M${cx + r0 * Math.cos(a0)} ${cy + r0 * Math.sin(a0)} A${r0} ${r0} 0 0 1 ${cx + r0 * Math.cos(a1)} ${cy + r0 * Math.sin(a1)}"
          fill="none" stroke="${C.amber}" stroke-opacity=".45" stroke-width="54"/>
          <text data-s="1" x="${cx}" y="${cy - 116}" text-anchor="middle" font-size="18" font-weight="800" letter-spacing="2" style="fill:#fff3d6">SHARED DRIVE</text>`;
        out += `<circle cx="${cx}" cy="${cy}" r="76" fill="rgba(57,255,136,.18)" stroke="${C.green}" stroke-width="3" filter="url(#${p}glow)"/>
          ${use(p, 'bot', cx - 34, cy - 50, 68, 68, C.green)}
          <text x="${cx}" y="${cy + 46}" text-anchor="middle" font-size="19" font-weight="800" class="t-green">its worktree</text>
          <text x="900" y="90" font-size="56" font-weight="800" class="br-title">Runs as you</text>`;
        rings.slice().reverse().forEach((r, j) => {
          const i = rings.length - 1 - j, y = 175 + j * 92;
          out += `<g data-row="${i}"><circle cx="918" cy="${y - 9}" r="11" class="br-dot" fill="${C.red}"/>
            <text x="946" y="${y}" class="ring-label" data-lbl="${i}">${esc(r.l)}</text>
            <text x="946" y="${y + 36}" font-size="23" class="t-green k" data-fix="${i}">closed by: ${esc(r.fix)}</text></g>`;
        });
        out += `<text x="900" y="760" font-size="24" class="t-amber k" data-s="1">still open: the shared code drive, and a clipboard shared with my session</text>`;
        return out;
      });
      const go0 = stepper(svg);
      const title = svg.querySelector('.br-title');
      const halo = svg.querySelector('.br-halo');
      function go(step) {
        go0(step);
        rings.forEach((r, i) => {
          const closed = step >= r.at;
          const ring = svg.querySelector(`[data-ring="${i}"]`);
          ring.classList.toggle('hot', !closed); ring.classList.toggle('cold', closed);
          svg.querySelector(`[data-lbl="${i}"]`).classList.toggle('cold', closed);
          svg.querySelector(`[data-fix="${i}"]`).classList.toggle('on', closed);
          svg.querySelector(`[data-row="${i}"] .br-dot`).setAttribute('fill', closed ? C.green : C.red);
        });
        title.textContent = titles[Math.min(step, titles.length - 1)];
        title.setAttribute('class', 'br-title ' + (step === 0 ? 't-red' : step >= 4 ? 't-green' : ''));
        halo.setAttribute('opacity', String(0.08 * (1 - step / 4.5)));
      }
      const start = Number(opts.start || 0);
      return { go: (s) => go(s + start), steps: 4 - start };
    },
  });

  /* ------------------------------------------------------------------ teamGateway: a proposal for the team */
  Deck.diagram('teamGateway', {
    steps: 4,
    build(host) {
      const devs = ['dev-1', 'dev-2', 'dev-3', 'dev-4'];
      const svcs = ['GitHub', 'Zendesk', 'JFrog', 'a database'];
      const rowY = (i) => 110 + i * 150;          // laptop top edge
      const svcY = (i) => 190 + i * 80;           // service label baseline
      const gwIn = (i) => 300 + i * 60;           // where overlay links land on the gateway
      const titles = [
        'Today: every laptop holds every token',
        'One team gateway holds the tokens',
        'Each person reaches it with their own identity',
        'Someone leaves: revoke one identity',
        'And one log says who called what',
      ];
      const svg = mount(host, '0 0 1740 800', (p) => {
        let out = `<text x="870" y="50" text-anchor="middle" font-size="40" font-weight="800" class="tg-title">${esc(titles[0])}</text>
          ${tag(1730, 52, 'proposal', C.amber, 'end')}`;
        // services
        out += `<rect x="1360" y="110" width="340" height="380" rx="24" class="panel"/>
          <text x="1530" y="150" text-anchor="middle" font-size="25" font-weight="800">the real services</text>`;
        svcs.forEach((s, i) => { out += `<text x="1400" y="${svcY(i) + 30}" font-size="28">${esc(s)}</text>`; });
        // step 0: every laptop wired straight to every service
        devs.forEach((d, i) => svcs.forEach((s, j) => {
          out += `<path data-x="1" d="M400 ${rowY(i) + 60} L1360 ${svcY(j) + 20}" stroke="${C.red}" stroke-opacity=".35" stroke-width="2" stroke-dasharray="6 8" fill="none"/>`;
        }));
        // laptops
        devs.forEach((d, i) => {
          const y = rowY(i);
          out += `<g class="tg-dev" data-dev="${i}"><rect x="40" y="${y}" width="360" height="120" rx="20" class="panel"/>
            ${use(p, 'me', 60, y + 18, 44, 44, C.cyan)}${use(p, 'bot', 112, y + 18, 44, 44, C.violet)}
            <text x="172" y="${y + 52}" font-size="28" font-weight="800" class="mono">${d}</text>
            <g data-x="1">${[0, 1, 2, 3].map((k) => use(p, 'key', 64 + k * 70, y + 78, 52, 26, C.red)).join('')}</g>
            <text data-s="1" x="64" y="${y + 100}" font-size="24" class="t-green b">no tokens on this laptop</text></g>`;
        });
        // step 1: the gateway
        out += `<g data-s="1"><rect x="720" y="230" width="360" height="330" rx="26" class="panel green"/>
          <text x="900" y="282" text-anchor="middle" font-size="30" font-weight="800" class="mono t-cyan">team mcp-gateway</text>
          ${[0, 1, 2, 3].map((k) => use(p, 'key', 770 + (k % 2) * 150, 316 + Math.floor(k / 2) * 50, 56, 28, C.cyan)).join('')}
          <text x="900" y="450" text-anchor="middle" font-size="23" class="t-dim">the tokens live here, once</text>
          <text x="900" y="484" text-anchor="middle" font-size="23" class="t-dim">allowlisted tools per backend</text>
          ${svcs.map((s, j) => `<path d="M1080 395 L1360 ${svcY(j) + 20}" class="wire flow dash" marker-end="url(#${p}arr)"/>`).join('')}</g>`;
        // step 2: overlay links with per-person identities
        devs.forEach((d, i) => {
          const y0 = rowY(i) + 60, y1 = gwIn(i);
          const path = `M400 ${y0} C 540 ${y0}, 580 ${y1}, 720 ${y1}`;
          out += `<g data-s="2" ${i === 2 ? 'data-x="3"' : ''}>
            <path d="${path}" fill="none" stroke="${C.violet}" stroke-width="10" stroke-opacity=".22"/>
            <path d="${path}" class="wire flow dash" style="stroke:${C.violet}" marker-end="url(#${p}arr)"/></g>`;
        });
        out += `<text data-s="2" x="560" y="96" text-anchor="middle" font-size="22" font-weight="700" class="t-violet">OpenZiti overlay</text>
          <text data-s="2" x="560" y="122" text-anchor="middle" font-size="20" class="t-dim">one identity per person</text>`;
        // step 3: revoke dev-3
        const ry0 = rowY(2) + 60, ry1 = gwIn(2);
        out += `<g data-s="3"><path d="M400 ${ry0} C 540 ${ry0}, 580 ${ry1}, 720 ${ry1}" fill="none" stroke="${C.red}" stroke-width="3" stroke-dasharray="4 10"/>
          ${use(p, 'x', 538, (ry0 + ry1) / 2 - 22, 44, 44, C.red, 'filter="url(#' + p + 'glow)"')}
          <text x="560" y="${(ry0 + ry1) / 2 - 36}" text-anchor="middle" font-size="22" font-weight="800" class="t-red">revoked: one click</text>
          <text x="560" y="${(ry0 + ry1) / 2 + 48}" text-anchor="middle" font-size="20" class="t-dim">no token to rotate</text></g>`;
        // step 4: audit log
        const log = [
          ['10:02', 'dev-1', 'zendesk.get_ticket', 'ok', 't-green'],
          ['10:03', 'dev-4', 'github.create_issue', 'ok', 't-green'],
          ['10:05', 'dev-2', 'jfrog.search', 'ok', 't-green'],
          ['10:07', 'dev-3', 'github.get_issue', 'refused', 't-red'],
        ];
        out += `<g data-s="4"><rect x="1100" y="560" width="600" height="200" rx="20" class="panel amber"/>
          <text x="1124" y="598" font-size="22" font-weight="800" class="t-amber">audit log</text>
          ${log.map((r, k) => `<text x="1124" y="${636 + k * 32}" font-size="20" class="mono" xml:space="preserve" style="white-space:pre"><tspan class="t-dim">${r[0]}</tspan>  ${r[1]}  <tspan class="t-cyan-soft">${esc(r[2].padEnd(20))}</tspan><tspan class="${r[4]}">${r[3]}</tspan></text>`).join('')}</g>`;
        return out;
      });
      const go0 = stepper(svg);
      const title = svg.querySelector('.tg-title');
      const dev3 = svg.querySelector('[data-dev="2"]');
      return {
        go(step) {
          go0(step);
          title.textContent = titles[Math.min(step, titles.length - 1)];
          title.setAttribute('class', 'tg-title ' + (step === 0 ? 't-red' : step === 3 ? 't-amber' : step >= 1 ? 't-green' : ''));
          dev3.style.opacity = step >= 3 ? '.4' : '';
        },
      };
    },
  });
})();
