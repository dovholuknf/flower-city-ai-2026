/* v4-only diagrams. Loaded after ../deck/diagrams.js, so Deck.diagram is already defined.
   zitiGateway: the agent reaches mcp-gateway over a private zrok share. Click a box to read what it does. */

(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  let seq = 0;

  const css = getComputedStyle(document.documentElement);
  const v = (n, d) => css.getPropertyValue('--' + n).trim() || d;
  const C = { blue: v('cyan', '#4d94ff'), soft: v('cyan-soft', '#a8c8ff'), deep: v('zt-blue', '#0068f9'),
    pink: v('zt-pink', '#fc0147'), green: v('green', '#39ff88'), grey: '#5E819C', ink: '#F2F8FF', body: '#9FBDD4' };

  const icons = {
    bot: `<path d="M20 4 V9" stroke="currentColor" stroke-width="3"/><circle cx="20" cy="4" r="3" fill="currentColor"/>
      <rect x="5" y="9" width="30" height="25" rx="8" fill="none" stroke="currentColor" stroke-width="3"/>
      <circle cx="14" cy="20" r="3.4" fill="currentColor"/><circle cx="26" cy="20" r="3.4" fill="currentColor"/>
      <path d="M14 28 H26" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`,
    plug: `<path d="M14 4 V13 M26 4 V13" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M8 13 H32 V20 a12 12 0 0 1 -24 0 z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
      <path d="M20 32 V38" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>`,
    gate: `<rect x="5" y="8" width="30" height="26" rx="5" fill="none" stroke="currentColor" stroke-width="3"/>
      <path d="M5 16 H35 M12 24 H22 M12 29 H18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="29" cy="26.5" r="3" fill="currentColor"/>`,
    doc: `<path d="M9 3 H25 L33 11 V37 H9 z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
      <path d="M25 3 V11 H33 M14 19 H28 M14 25 H28 M14 31 H23" stroke="currentColor" stroke-width="2.5" fill="none"/>`,
    ticket: `<path d="M5 11 H35 V17 a3 3 0 0 0 0 6 V29 H5 V23 a3 3 0 0 0 0 -6 z" fill="none" stroke="currentColor"
      stroke-width="3" stroke-linejoin="round"/><path d="M15 15 V25" stroke="currentColor" stroke-width="2.4"
      stroke-dasharray="2.5 3"/>`,
    chat: `<path d="M6 8 H34 V27 H17 L9 34 V27 H6 z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
      <path d="M12 15 H28 M12 21 H23" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>`,
    key: `<circle cx="9" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="3.2"/>
      <path d="M16 11 H41 M33 11 V18 M38 11 V16" stroke="currentColor" stroke-width="3.2" fill="none" stroke-linecap="round"/>`,
    lock: `<rect x="7" y="17" width="26" height="20" rx="5" fill="none" stroke="currentColor" stroke-width="3"/>
      <path d="M13 17 V12 a7 7 0 0 1 14 0 V17" fill="none" stroke="currentColor" stroke-width="3"/>
      <circle cx="20" cy="27" r="3" fill="currentColor"/>`,
  };
  const icon = (name, x, y, s, col) =>
    `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 ${name === 'key' ? '44 22' : '40 40'}"
      style="color:${col}" overflow="visible">${icons[name]}</svg>`;

  // a card: icon in a ringed circle, a title, a sub line. key = the caption it shows when clicked.
  function card(p, o) {
    const { x, y, w, h = 100, col, ic, title, sub, mono, key } = o;
    const cy = y + h / 2;
    return `<g class="zg-node clickable" data-key="${key}" role="button">
      <g filter="url(#${p}lift)"><rect class="zg-card" x="${x}" y="${y}" width="${w}" height="${h}" rx="22"
        fill="url(#${p}card)" stroke="${col}" stroke-width="2.5"/></g>
      <circle cx="${x + 52}" cy="${cy}" r="30" fill="${col}" fill-opacity=".12" stroke="${col}" stroke-width="2"/>
      ${icon(ic, x + 34, cy - 18, 36, col)}
      <text x="${x + 100}" y="${sub ? cy - 4 : cy + 11}" font-size="${mono ? 26 : 28}" font-weight="800"
        class="${mono ? 'mono' : ''}" style="fill:${C.ink}">${title}</text>
      ${sub ? `<text x="${x + 100}" y="${cy + 30}" font-size="22" style="fill:${C.body}">${sub}</text>` : ''}</g>`;
  }

  // a dotted wire with dots that travel along it. One 1.2 s loop, dots evenly spaced, so the loop has no jump.
  function wire(p, id, d, col, n = 3, dur = 1.2) {
    let out = `<path id="${p}${id}" d="${d}" fill="none" stroke="${col}" stroke-opacity=".55" stroke-width="3.5"
      stroke-dasharray="1 13" stroke-linecap="round"/>`;
    for (let i = 0; i < n; i++) {
      out += `<circle r="7" fill="${col}" filter="url(#${p}glow)"><animateMotion dur="${dur}s" repeatCount="indefinite"
        begin="-${(i * dur / n).toFixed(2)}s"><mpath href="#${p}${id}"/></animateMotion></circle>`;
    }
    return out;
  }

  const shell = (x, y, w, h, label, col, dashed) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="30" fill="rgba(8,22,37,.55)" stroke="${col}"
      stroke-opacity=".5" stroke-width="2" ${dashed ? 'stroke-dasharray="8 10"' : ''}/>
    <text x="${x + w / 2}" y="${y + 40}" text-anchor="middle" font-size="21" font-weight="700" letter-spacing="6"
      style="fill:${col}">${label}</text>`;

  const chip = (x, y, label, col) => {
    const w = label.length * 13.4 + 44;
    return `<rect x="${x - w / 2}" y="${y - 24}" width="${w}" height="40" rx="20" fill="${col}" fill-opacity=".1"
      stroke="${col}" stroke-opacity=".6" stroke-width="1.6"/>
      <text x="${x}" y="${y + 3}" text-anchor="middle" font-size="22" class="mono" style="fill:${col}">${label}</text>`;
  };

  const captions = {
    agent: 'Claude Code, as its own Windows account. Same desk, different keys.',
    tools: 'mcp-tools: the plug. Speaks MCP to the agent, dials the gateway with its own identity.',
    share: 'A private zrok share on OpenZiti. Only an identity with access can dial it. Nothing listens.',
    gw: 'mcp-gateway runs as me. It adds the token to each call and redacts what comes back.',
    cfg: 'config.yml holds the Zendesk and Discourse keys. Only my account can read it.',
    zd: 'Zendesk sees a normal API call with my token. The agent gets status and priority only.',
    dc: 'A public Discourse topic, through the same gateway.',
  };

  Deck.diagram('zitiGateway', {
    steps: 3,
    build(host) {
      const p = 'zg' + (++seq) + '-';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 1740 700');
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      let out = `<defs>
        <filter id="${p}lift" x="-30%" y="-30%" width="160%" height="180%">
          <feDropShadow dx="0" dy="16" stdDeviation="18" flood-color="#020609" flood-opacity=".7"/></filter>
        <filter id="${p}glow" x="-200%" y="-200%" width="500%" height="500%">
          <feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <linearGradient id="${p}card" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#12293F" stop-opacity=".97"/><stop offset="1" stop-color="#0A1A2B" stop-opacity=".97"/></linearGradient>
        <linearGradient id="${p}tube" x1="0" x2="1"><stop offset="0" stop-color="${C.deep}"/><stop offset="1" stop-color="${C.blue}"/></linearGradient>
      </defs>`;

      // the three zones
      out += `<g data-s="0">${shell(20, 40, 420, 500, "THE AGENT'S ACCOUNT", C.green)}</g>`;
      out += `<g data-s="2">${shell(490, 40, 520, 500, 'OPENZITI', C.blue, true)}</g>`;
      out += `<g data-s="2">${shell(1060, 40, 360, 500, 'MY ACCOUNT', C.blue)}
        <text x="1240" y="578" text-anchor="middle" font-size="24" style="fill:${C.body}">runs on any box</text></g>`;

      // agent and its plug
      out += `<g data-s="0">${wire(p, 'a2t', 'M230 232 V 328', C.blue, 2, 1.2)}
        ${card(p, { x: 55, y: 120, w: 350, col: C.green, ic: 'bot', title: 'AI agent', sub: 'Claude Code', key: 'agent' })}
        ${card(p, { x: 55, y: 330, w: 350, col: C.blue, ic: 'plug', title: 'mcp-tools', sub: 'the plug', mono: true, key: 'tools' })}
        ${chip(230, 492, 'no tokens here', C.green)}</g>`;

      // the private share: a glowing tube, dots running through it
      out += `<g data-s="2">
        <g class="zg-node clickable" data-key="share" role="button">
          <rect x="530" y="345" width="440" height="70" rx="35" fill="url(#${p}tube)" fill-opacity=".14"
            stroke="url(#${p}tube)" stroke-width="2.5" filter="url(#${p}glow)"/>
          <text x="750" y="321" text-anchor="middle" font-size="24" font-weight="700" style="fill:${C.soft}">private zrok share</text>
          <text x="750" y="460" text-anchor="middle" font-size="22" style="fill:${C.body}">identity first · no open port</text></g>
        ${wire(p, 't2g', 'M405 380 H 1085', C.blue, 6, 1.2)}
        ${card(p, { x: 1080, y: 330, w: 320, col: C.blue, ic: 'gate', title: 'mcp-gateway', sub: 'adds the token', mono: true, key: 'gw' })}
        ${card(p, { x: 1080, y: 120, w: 320, col: C.blue, ic: 'lock', title: 'config.yml', sub: 'all the keys', mono: true, key: 'cfg' })}
        ${chip(1240, 492, 'keys stay here', C.green)}
        ${wire(p, 'c2g', 'M1240 222 V 328', C.blue, 2, 1.2)}</g>`;

      // the real services
      out += `<g data-s="3">
        ${wire(p, 'g2z', 'M1400 370 C 1430 370, 1430 300, 1460 300', C.green, 2, 1.2)}
        ${wire(p, 'g2d', 'M1400 390 C 1430 390, 1430 450, 1460 450', C.green, 2, 1.2)}
        ${card(p, { x: 1460, y: 255, w: 270, h: 90, col: C.green, ic: 'ticket', title: 'Zendesk', key: 'zd' })}
        ${card(p, { x: 1460, y: 405, w: 270, h: 90, col: C.green, ic: 'chat', title: 'Discourse', key: 'dc' })}
        </g>`;

      // caption line: names the box in focus. Each step moves the focus, a click on a box does too.
      out += `<text class="zg-cap" x="870" y="662" text-anchor="middle" font-size="34" style="fill:${C.body}"></text>`;

      svg.innerHTML = out;
      host.appendChild(svg);

      const steps = Array.from(svg.querySelectorAll('[data-s]'));
      steps.forEach((el) => el.classList.add('k'));
      const cap = svg.querySelector('.zg-cap');
      const nodes = Array.from(svg.querySelectorAll('.zg-node'));
      // the focus at each step, in story order. The last step shows the whole picture with no focus.
      const focus = ['agent', 'tools', 'share', null];
      let picked = null;

      function paint() {
        cap.innerHTML = picked ? captions[picked] : '';
        nodes.forEach((n) => {
          n.classList.toggle('sel', n.dataset.key === picked);
          n.classList.toggle('zg-faded', !!picked && n.dataset.key !== picked);
        });
      }
      nodes.forEach((n) => n.addEventListener('click', (e) => {
        e.stopPropagation();
        picked = picked === n.dataset.key ? null : n.dataset.key;
        paint();
      }));
      function go(s) {
        picked = focus[s] || null;
        steps.forEach((el) => el.classList.toggle('on', s >= Number(el.dataset.s)));
        paint();
      }
      return { go };
    },
  });

  // directKeys: the same job with no gateway. The token lives in the agent's account, so the agent can read it.
  const directCaptions = {
    agent: 'Claude Code, as its own Windows account. Better than running as me.',
    tok: 'A Zendesk MCP server in its account, with ZENDESK_AUTH_TOKEN. Anything it runs can read it.',
    dtok: 'A Discourse MCP server, with its own DISCOURSE_API_KEY. One more key per service.',
    zd: 'Each server calls its service with the full token, and every scope the token has.',
    dc: 'Each server calls its service with the full token, and every scope the token has.',
    leak: 'One curl or git push, and the key is out.',
  };

  Deck.diagram('directKeys', {
    steps: 3,
    build(host) {
      const p = 'dk' + (++seq) + '-';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 1740 700');
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      let out = `<defs>
        <filter id="${p}lift" x="-30%" y="-30%" width="160%" height="180%">
          <feDropShadow dx="0" dy="16" stdDeviation="18" flood-color="#020609" flood-opacity=".7"/></filter>
        <filter id="${p}glow" x="-200%" y="-200%" width="500%" height="500%">
          <feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <linearGradient id="${p}card" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#12293F" stop-opacity=".97"/><stop offset="1" stop-color="#0A1A2B" stop-opacity=".97"/></linearGradient>
      </defs>`;

      out += `<g data-s="0">${shell(20, 20, 600, 580, "THE AGENT'S ACCOUNT", C.green)}
        ${card(p, { x: 75, y: 85, w: 490, h: 90, col: C.green, ic: 'bot', title: 'AI agent', sub: 'Claude Code', key: 'agent' })}</g>`;

      out += `<g data-s="1">
        ${card(p, { x: 75, y: 215, w: 490, col: C.pink, ic: 'key', title: 'zendesk mcp', sub: 'ZENDESK_AUTH_TOKEN', mono: true, key: 'tok' })}
        ${card(p, { x: 75, y: 345, w: 490, col: C.pink, ic: 'key', title: 'discourse mcp', sub: 'DISCOURSE_API_KEY', mono: true, key: 'dtok' })}</g>`;

      out += `<g data-s="2">
        ${wire(p, 'k2z', 'M565 265 C 900 265, 900 150, 1180 150', C.green, 3, 1.2)}
        ${wire(p, 'k2d', 'M565 395 C 900 395, 900 300, 1180 300', C.blue, 3, 1.2)}
        ${card(p, { x: 1180, y: 105, w: 340, h: 90, col: C.green, ic: 'ticket', title: 'Zendesk', key: 'zd' })}
        ${card(p, { x: 1180, y: 255, w: 340, h: 90, col: C.blue, ic: 'chat', title: 'Discourse', key: 'dc' })}</g>`;

      out += `<g data-s="3">
        ${wire(p, 'r2l', 'M565 525 C 900 525, 900 465, 1180 465', C.pink, 3, 1.2)}
        ${card(p, { x: 75, y: 475, w: 490, col: C.pink, ic: 'doc', title: 'curl -X POST', sub: 'or git push', mono: true, key: 'leak' })}
        ${card(p, { x: 1180, y: 410, w: 340, h: 110, col: C.pink, ic: 'doc', title: 'Anywhere', sub: 'log, paste, commit', key: 'leak' })}</g>`;

      out += `<text class="zg-cap" x="870" y="662" text-anchor="middle" font-size="34" style="fill:${C.body}"></text>`;

      svg.innerHTML = out;
      host.appendChild(svg);

      const steps = Array.from(svg.querySelectorAll('[data-s]'));
      steps.forEach((el) => el.classList.add('k'));
      const cap = svg.querySelector('.zg-cap');
      const nodes = Array.from(svg.querySelectorAll('.zg-node'));
      const focus = ['agent', 'tok', 'zd', 'leak'];
      let picked = null;

      function paint() {
        cap.innerHTML = picked ? directCaptions[picked] : '';
        nodes.forEach((n) => {
          n.classList.toggle('sel', n.dataset.key === picked);
          n.classList.toggle('zg-faded', !!picked && n.dataset.key !== picked);
        });
      }
      nodes.forEach((n) => n.addEventListener('click', (e) => {
        e.stopPropagation();
        picked = picked === n.dataset.key ? null : n.dataset.key;
        paint();
      }));
      function go(s) {
        picked = focus[s] || null;
        steps.forEach((el) => el.classList.toggle('on', s >= Number(el.dataset.s)));
        paint();
      }
      return { go };
    },
  });
})();
