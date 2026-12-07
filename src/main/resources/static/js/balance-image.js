// Draws the shareable PNGs for the WhatsApp group: the team's balances and a match's Playing XI.
// Input rows are already calculated by the app; this file only does layout and drawing.
(function (root) {
  let W = 1080;   // renderTable widens it for many columns while it draws, then puts it back
  const PAD = 64;
  const C = {
    bgTop: '#1c1c21', bgBottom: '#0e0e11', card: 'rgba(255,255,255,0.035)', line: 'rgba(255,255,255,0.08)',
    text: '#f5eee2', muted: '#a49d92', red: '#d0222c', due: '#ff6b6b', gold: '#e2b65c', goldLight: '#f7dd99',
    goldDeep: '#a57c2c', settled: '#8d8a85'
  };
  const HEAD = '"Alfa Slab One", Georgia, serif';
  const BODY = 'Figtree, system-ui, sans-serif';

  function loadImage(src) {
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async function ensureFonts() {
    if (!document.fonts) return;
    await Promise.all([
      document.fonts.load(`64px ${HEAD}`), document.fonts.load(`400 24px ${BODY}`),
      document.fonts.load(`700 30px ${BODY}`), document.fonts.load(`800 30px ${BODY}`)
    ]).catch(() => {});
  }

  function fit(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(t + '…').width > maxWidth) t = t.slice(0, -1);
    return t + '…';
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function spaced(ctx, text, x, y, spacing, align) {
    // Canvas letterSpacing isn't everywhere yet, so space characters manually.
    const chars = [...text];
    const width = chars.reduce((s, ch) => s + ctx.measureText(ch).width, 0) + spacing * (chars.length - 1);
    let cx = align === 'right' ? x - width : align === 'center' ? x - width / 2 : x;
    const prev = ctx.textAlign;
    ctx.textAlign = 'left';
    chars.forEach(ch => { ctx.fillText(ch, cx, y); cx += ctx.measureText(ch).width + spacing; });
    ctx.textAlign = prev;
  }

  // Background, crest, club name, subtitle and a red–gold rule ending at headerH.
  function drawHeader(ctx, H, logo, subtitle, dateText, headerH) {
    // Background with a red glow behind the crest.
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, C.bgTop);
    bg.addColorStop(1, C.bgBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(170, 150, 10, 170, 150, 520);
    glow.addColorStop(0, 'rgba(208,34,44,0.35)');
    glow.addColorStop(1, 'rgba(208,34,44,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Header: the whole crest, faded softly into the background (like the start screen).
    const LOGO = 220;
    if (logo) {
      const crest = document.createElement('canvas');
      crest.width = crest.height = LOGO;
      const cc = crest.getContext('2d');
      cc.drawImage(logo, 0, 0, LOGO, LOGO);
      const fade = cc.createRadialGradient(LOGO / 2, LOGO / 2, LOGO * 0.36, LOGO / 2, LOGO / 2, LOGO * 0.5);
      fade.addColorStop(0, 'rgba(0,0,0,1)');
      fade.addColorStop(1, 'rgba(0,0,0,0)');
      cc.globalCompositeOperation = 'destination-in';
      cc.fillStyle = fade;
      cc.fillRect(0, 0, LOGO, LOGO);
      ctx.drawImage(crest, PAD - 24, 150 - LOGO / 2);
    }
    const tx = PAD + LOGO + 8;
    const nameGrad = ctx.createLinearGradient(0, 90, 0, 160);
    nameGrad.addColorStop(0, C.goldLight);
    nameGrad.addColorStop(0.5, C.gold);
    nameGrad.addColorStop(1, C.goldDeep);
    ctx.fillStyle = nameGrad;
    ctx.font = `76px ${HEAD}`;
    ctx.fillText('RED FALCONS', tx, subtitle || dateText ? 122 : 150);
    if (subtitle) {
      ctx.fillStyle = C.text;
      ctx.font = `700 24px ${BODY}`;
      spaced(ctx, subtitle, tx + 4, 182, 5);
    }
    if (dateText) {
      ctx.fillStyle = C.muted;
      ctx.font = `500 24px ${BODY}`;
      ctx.fillText(dateText, tx + 4, 226);
    }

    // Red–gold rule under the header.
    const rule = ctx.createLinearGradient(PAD, 0, W - PAD, 0);
    rule.addColorStop(0, 'rgba(208,34,44,0)');
    rule.addColorStop(0.2, C.red);
    rule.addColorStop(0.5, C.gold);
    rule.addColorStop(0.8, C.red);
    rule.addColorStop(1, 'rgba(208,34,44,0)');
    ctx.fillStyle = rule;
    ctx.fillRect(PAD, headerH - 24, W - PAD * 2, 3);
  }

  function drawFooter(ctx, fy, title, link) {
    ctx.fillStyle = C.line;
    ctx.fillRect(PAD, fy, W - PAD * 2, 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = C.text;
    ctx.font = `700 26px ${BODY}`;
    ctx.fillText(title, W / 2, fy + 44);
    ctx.fillStyle = C.gold;
    ctx.font = `800 28px ${BODY}`;
    ctx.fillText(link, W / 2, fy + 86);
    ctx.textAlign = 'left';
  }

  /**
   * @param {object} o
   * @param {{name: string, net: number, cells?: {text: string, color: string}[]}[]} o.rows
   *        players in Sr. no. order; cells fill the extra columns
   * @param {{label: string, width: number}[]} [o.columns]  extra columns drawn left of the total
   * @param {{label: string, value: string}[]} [o.payTo]   account details for paying, shown above the footer
   * @param {(n: number) => string} o.money           formats a positive amount, e.g. "Rs 3,129.55"
   * @param {string[]} o.chips                        short summary lines shown under the header
   * @param {{name: string, figures: {label: string, value: string, color: string}[]}} [o.league]
   *        league money (fee, paid to management, still owed, in account) drawn as a row of boxes
   * @param {string} o.dateText, o.link, o.logoSrc
   * @returns {Promise<Blob>}
   */
  async function render(o) {
    await ensureFonts();
    const logo = await loadImage(o.logoSrc);

    // One column keeps names readable; switch to two only for big squads so the picture stays a sane height.
    // Extra columns need the full width, so they keep a single column.
    const cols = o.columns || [];
    const twoCols = !cols.length && o.rows.length > 24;
    const perCol = twoCols ? Math.ceil(o.rows.length / 2) : o.rows.length;
    const ROW_H = twoCols ? 76 : 84;
    const GAP = 10;
    const headerH = 300;
    const chipsH = o.chips.length ? 96 : 24;
    const LEAGUE_H = 190;
    const leagueTop = headerH + chipsH;
    const COLHEAD_H = cols.length ? 48 : 0;
    const colHeadTop = leagueTop + (o.league ? LEAGUE_H : 0);
    const listTop = colHeadTop + COLHEAD_H;
    const listH = Math.max(perCol, 1) * (ROW_H + GAP);
    const PAY_H = o.payTo && o.payTo.length ? 200 : 0;
    const footerH = 150;
    const H = listTop + listH + PAY_H + footerH;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.textBaseline = 'middle';

    drawHeader(ctx, H, logo, 'CRICKET CLUB · BALANCES', o.dateText, headerH);

    // Summary chips.
    if (o.chips.length) {
      ctx.font = `700 24px ${BODY}`;
      let cx = PAD;
      const cy = headerH + 22;
      o.chips.forEach(chip => {
        const w = ctx.measureText(chip.text).width + 44;
        roundRect(ctx, cx, cy, w, 52, 26);
        ctx.fillStyle = chip.bg;
        ctx.fill();
        ctx.fillStyle = chip.color;
        ctx.fillText(chip.text, cx + 22, cy + 27);
        cx += w + 14;
      });
    }

    // League money: fee, paid to management, still owed to management, in the admin's account.
    if (o.league) {
      ctx.fillStyle = C.gold;
      ctx.font = `800 20px ${BODY}`;
      spaced(ctx, o.league.name.toUpperCase(), PAD, leagueTop + 14, 3);
      const n = o.league.figures.length;
      const gap = 14;
      const boxW = (W - PAD * 2 - gap * (n - 1)) / n;
      const boxY = leagueTop + 40;
      o.league.figures.forEach((f, i) => {
        const bx = PAD + i * (boxW + gap);
        roundRect(ctx, bx, boxY, boxW, 112, 16);
        ctx.fillStyle = 'rgba(226,182,92,0.07)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(226,182,92,0.25)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = C.muted;
        ctx.font = `800 15px ${BODY}`;
        spaced(ctx, fit(ctx, f.label.toUpperCase(), boxW - 40), bx + 20, boxY + 32, 1.5);
        ctx.fillStyle = f.color;
        ctx.font = `800 30px ${BODY}`;
        ctx.fillText(fit(ctx, f.value, boxW - 40), bx + 20, boxY + 76);
      });
    }

    // Player rows.
    const colW = twoCols ? (W - PAD * 2 - 24) / 2 : W - PAD * 2;
    // Right edges of the extra columns, laid out leftwards from the total.
    const TOTAL_W = 210;
    const totalRight = PAD + colW - 24;
    const colRights = [];
    cols.reduceRight((edge, c, i) => { colRights[i] = edge; return edge - c.width; }, totalRight - TOTAL_W);
    const namesEnd = cols.length ? colRights[0] - cols[0].width : null;
    if (cols.length) {
      ctx.fillStyle = C.muted;
      ctx.font = `800 16px ${BODY}`;
      const hy = colHeadTop + 18;
      spaced(ctx, 'PLAYER', PAD + 86, hy, 2);
      cols.forEach((c, i) => spaced(ctx, c.label.toUpperCase(), colRights[i], hy, 2, 'right'));
      spaced(ctx, 'TOTAL DUE', totalRight, hy, 2, 'right');
    }
    o.rows.forEach((r, i) => {
      const col = twoCols && i >= perCol ? 1 : 0;
      const idx = col ? i - perCol : i;
      const x = PAD + col * (colW + 24);
      const y = listTop + idx * (ROW_H + GAP);
      const kind = r.net < 0 ? 'due' : r.net > 0 ? 'back' : 'settled';
      const accent = kind === 'due' ? C.due : kind === 'back' ? C.gold : C.settled;

      roundRect(ctx, x, y, colW, ROW_H, 18);
      ctx.fillStyle = C.card;
      ctx.fill();
      ctx.fillStyle = accent;
      roundRect(ctx, x, y, 6, ROW_H, 3);
      ctx.fill();

      // Sr. no. badge
      const bx = x + 46, by = y + ROW_H / 2;
      ctx.beginPath();
      ctx.arc(bx, by, 22, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(208,34,44,0.18)';
      ctx.fill();
      ctx.fillStyle = C.due;
      ctx.font = `800 20px ${BODY}`;
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), bx, by + 1);
      ctx.textAlign = 'left';

      // Amount + label on the right
      const amount = kind === 'due' ? o.money(-r.net) : kind === 'back' ? '+' + o.money(r.net) : 'Settled';
      const label = kind === 'due' ? 'DUE' : kind === 'back' ? 'PAY BACK' : '✓';
      const right = x + colW - 24;
      ctx.textAlign = 'right';
      ctx.fillStyle = accent;
      ctx.font = `800 ${twoCols ? 24 : 32}px ${BODY}`;
      const amountY = kind === 'settled' ? by : by - 11;
      ctx.fillText(amount, right, amountY);
      const amountW = ctx.measureText(amount).width;
      if (kind !== 'settled') {
        ctx.font = `800 16px ${BODY}`;
        spaced(ctx, label, right, by + 21, 2, 'right');
      }
      ctx.font = `800 26px ${BODY}`;
      (r.cells || []).forEach((cell, ci) => {
        ctx.fillStyle = cell.color;
        ctx.fillText(cell.text, colRights[ci], by + 1);
      });
      ctx.textAlign = 'left';

      // Name, truncated to the space left
      ctx.fillStyle = C.text;
      ctx.font = `700 ${twoCols ? 23 : 30}px ${BODY}`;
      const nameX = x + 86;
      const nameEnd = namesEnd !== null ? namesEnd - 20 : right - amountW - 28;
      ctx.fillText(fit(ctx, r.name || 'Unnamed', nameEnd - nameX), nameX, by + 1);
    });

    // Where to send the money.
    if (PAY_H) {
      const py = listTop + listH + 30;
      roundRect(ctx, PAD, py, W - PAD * 2, PAY_H - 30, 18);
      ctx.fillStyle = 'rgba(226,182,92,0.07)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(226,182,92,0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = C.gold;
      ctx.font = `800 20px ${BODY}`;
      spaced(ctx, 'PAY TO', PAD + 28, py + 34, 3);
      const n = o.payTo.length;
      const cw = (W - PAD * 2 - 56) / n;
      o.payTo.forEach((f, i) => {
        const cx = PAD + 28 + i * cw;
        ctx.fillStyle = C.muted;
        ctx.font = `800 15px ${BODY}`;
        spaced(ctx, f.label.toUpperCase(), cx, py + 78, 1.5);
        ctx.fillStyle = C.text;
        ctx.font = `800 30px ${BODY}`;
        ctx.fillText(fit(ctx, f.value, cw - 20), cx, py + 120);
      });
    }

    drawFooter(ctx, listTop + listH + PAY_H + 30, 'See your full breakdown', o.link);

    return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  }

  // A player's name with C, VC and WK badges after it, fitted before maxX.
  function drawNameWithBadges(ctx, p, nameX, cy, maxX) {
    const badges = [p.captain && { text: 'C', bg: C.gold, color: '#1c1c21' },
      p.viceCaptain && { text: 'VC', bg: 'rgba(226,182,92,0.22)', color: C.gold, ring: C.gold },
      p.keeper && { text: 'WK', bg: 'rgba(208,34,44,0.85)', color: C.text }].filter(Boolean);
    ctx.textAlign = 'left';
    ctx.font = `800 18px ${BODY}`;
    const badgesW = badges.reduce((w, b) => w + ctx.measureText(b.text).width + 22 + 8, 0);
    ctx.fillStyle = C.text;
    ctx.font = `700 30px ${BODY}`;
    const name = fit(ctx, p.name || 'Unnamed', maxX - badgesW - nameX);
    ctx.fillText(name, nameX, cy + 1);
    let tx = nameX + ctx.measureText(name).width + 14;
    ctx.font = `800 18px ${BODY}`;
    badges.forEach(b => {
      const w = ctx.measureText(b.text).width + 22;
      roundRect(ctx, tx, cy - 16, w, 32, 16);
      ctx.fillStyle = b.bg;
      ctx.fill();
      if (b.ring) { ctx.strokeStyle = b.ring; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.fillStyle = b.color;
      ctx.textAlign = 'center';
      ctx.fillText(b.text, tx + w / 2, cy + 1);
      ctx.textAlign = 'left';
      tx += w + 8;
    });
  }

  /**
   * A match's Playing XI.
   * @param {object} o
   * @param {string} o.matchLabel                     e.g. "Match 1"
   * @param {string} o.leagueName                     shown under the club name
   * @param {string} [o.opponent], [o.when], [o.venue] optional details typed in before sharing
   * @param {{name: string, role: string, captain: boolean, viceCaptain?: boolean, keeper: boolean, opener?: boolean}[]} o.players  in batting order
   * @param {{name: string, role: string, captain?: boolean, viceCaptain?: boolean}} [o.twelfth]  the 12th man, drawn below the XI
   * @param {boolean} [o.unordered]  a Playing XII in no particular order: no numbers, openers or batting order
   * @param {string} o.link, o.logoSrc
   * @returns {Promise<Blob>}
   */
  async function renderXI(o) {
    await ensureFonts();
    const logo = await loadImage(o.logoSrc);

    const opponent = (o.opponent || '').trim();
    const info = [o.when, o.venue].map(x => (x || '').trim()).filter(Boolean).join('  ·  ');
    const headerH = 300;
    const bannerTop = headerH + 10;
    const report = (o.report || '').trim();
    const bannerH = 120 + (opponent ? 56 : 0) + (info ? 44 : 0) + (report ? 70 : 0);
    const listTop = bannerTop + bannerH + 64;
    const ROW_H = 84;
    const GAP = 10;
    const listH = Math.max(o.players.length, 1) * (ROW_H + GAP);
    const TWELFTH_H = o.twelfth ? 56 + ROW_H + GAP : 0;
    const H = listTop + listH + TWELFTH_H + 150;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.textBaseline = 'middle';
    drawHeader(ctx, H, logo, o.unordered ? 'CRICKET CLUB · PLAYING XII' : 'CRICKET CLUB · PLAYING XI', o.leagueName, headerH);

    // Match banner: match name, opponent, then date and venue.
    roundRect(ctx, PAD, bannerTop, W - PAD * 2, bannerH, 22);
    ctx.fillStyle = 'rgba(226,182,92,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(226,182,92,0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    const titleGrad = ctx.createLinearGradient(0, bannerTop + 30, 0, bannerTop + 90);
    titleGrad.addColorStop(0, C.goldLight);
    titleGrad.addColorStop(1, C.gold);
    ctx.fillStyle = titleGrad;
    ctx.font = `60px ${HEAD}`;
    ctx.fillText(o.matchLabel.toUpperCase(), W / 2, bannerTop + 66);
    let by = bannerTop + 120;
    if (opponent) {
      ctx.fillStyle = C.text;
      ctx.font = `800 36px ${BODY}`;
      ctx.fillText(fit(ctx, 'vs ' + opponent, W - PAD * 2 - 60), W / 2, by + 6);
      by += 56;
    }
    if (info) {
      ctx.fillStyle = C.muted;
      ctx.font = `600 24px ${BODY}`;
      ctx.fillText(fit(ctx, info, W - PAD * 2 - 60), W / 2, by);
      by += 44;
    }
    // Reporting time: when the players should be at the ground.
    if (report) {
      const label = 'REPORT BY';
      ctx.font = `800 18px ${BODY}`;
      const lw = [...label].reduce((w, ch) => w + ctx.measureText(ch).width, 0) + 3 * (label.length - 1);
      ctx.font = `800 32px ${BODY}`;
      const tw = ctx.measureText(report).width;
      const pw = lw + tw + 74;
      const px = (W - pw) / 2;
      const py = by - 12;
      roundRect(ctx, px, py, pw, 54, 27);
      ctx.fillStyle = 'rgba(208,34,44,0.22)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(208,34,44,0.7)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = C.muted;
      ctx.font = `800 18px ${BODY}`;
      spaced(ctx, label, px + 28, py + 28, 3);
      ctx.fillStyle = C.goldLight;
      ctx.font = `800 32px ${BODY}`;
      ctx.fillText(report, px + 28 + lw + 18, py + 29);
    }
    ctx.textAlign = 'left';

    // Players in batting order, with captain and keeper badges; openers get gold numbers.
    const colW = W - PAD * 2;
    ctx.fillStyle = C.gold;
    ctx.font = `800 18px ${BODY}`;
    const heading = o.unordered ? 'PLAYING XII' : 'BATTING ORDER';
    spaced(ctx, heading, PAD + 4, listTop - 24, 3);
    // The order can still change (or isn't given at all), so say so next to the heading.
    const headW = [...heading].reduce((w, ch) => w + ctx.measureText(ch).width, 0) + 3 * (heading.length - 1);
    ctx.fillStyle = C.muted;
    ctx.font = `600 18px ${BODY}`;
    ctx.fillText(o.unordered ? '(in no particular order)' : '(not finalized)', PAD + 4 + headW + 14, listTop - 24);
    o.players.forEach((p, i) => {
      const x = PAD;
      const y = listTop + i * (ROW_H + GAP);
      const cy = y + ROW_H / 2;
      roundRect(ctx, x, y, colW, ROW_H, 18);
      ctx.fillStyle = C.card;
      ctx.fill();
      ctx.fillStyle = p.captain ? C.gold : C.red;
      roundRect(ctx, x, y, 6, ROW_H, 3);
      ctx.fill();

      const bx = x + 46;
      ctx.beginPath();
      ctx.arc(bx, cy, 22, 0, Math.PI * 2);
      ctx.fillStyle = p.opener ? 'rgba(226,182,92,0.2)' : 'rgba(208,34,44,0.18)';
      ctx.fill();
      ctx.fillStyle = p.opener ? C.gold : C.due;
      ctx.font = `800 20px ${BODY}`;
      ctx.textAlign = 'center';
      if (o.unordered) {
        ctx.beginPath();
        ctx.arc(bx, cy, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillText(String(i + 1), bx, cy + 1);
      }

      const right = x + colW - 24;
      ctx.textAlign = 'right';
      ctx.fillStyle = p.opener ? C.gold : C.muted;
      ctx.font = `600 22px ${BODY}`;
      const role = p.opener ? ['Opener', p.role].filter(Boolean).join(' · ') : (p.role || '');
      ctx.fillText(role, right, cy + 1);
      const roleW = role ? ctx.measureText(role).width + 24 : 0;
      ctx.textAlign = 'left';

      drawNameWithBadges(ctx, p, x + 86, cy, right - roleW - 12);
    });

    if (o.twelfth) {
      const ly = listTop + listH + 22;
      ctx.fillStyle = C.gold;
      ctx.font = `800 18px ${BODY}`;
      spaced(ctx, '12TH MAN', PAD + 4, ly, 3);
      const y = ly + 34;
      const cy = y + ROW_H / 2;
      roundRect(ctx, PAD, y, colW, ROW_H, 18);
      ctx.fillStyle = 'rgba(226,182,92,0.06)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(226,182,92,0.35)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = C.gold;
      ctx.font = `800 18px ${BODY}`;
      ctx.textAlign = 'center';
      ctx.fillText('12', PAD + 46, cy + 1);
      const right = PAD + colW - 24;
      ctx.textAlign = 'right';
      ctx.fillStyle = C.muted;
      ctx.font = `600 22px ${BODY}`;
      ctx.fillText(o.twelfth.role || '', right, cy + 1);
      const roleW = o.twelfth.role ? ctx.measureText(o.twelfth.role).width + 24 : 0;
      ctx.textAlign = 'left';
      drawNameWithBadges(ctx, o.twelfth, PAD + 86, cy, right - roleW);
    }

    drawFooter(ctx, listTop + listH + TWELFTH_H + 30, 'Follow the team', o.link);
    return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  }

  /**
   * The squad list for management: the club name and crest on top, then each player's name, role and jersey number.
   * @param {{name: string, role: string, jersey: string, captain?: boolean, viceCaptain?: boolean, keeper?: boolean}[]} o.players
   * @param {string} o.dateText, o.logoSrc
   * @returns {Promise<Blob>}
   */
  async function renderSquad(o) {
    await ensureFonts();
    const logo = await loadImage(o.logoSrc);
    const n = o.players.length;
    const ROW_H = 72;
    const GAP = 10;
    const headerH = 290;
    const titleY = headerH + 20;
    const colHeadY = headerH + 84;
    const listTop = headerH + 112;
    const H = listTop + Math.max(n, 1) * (ROW_H + GAP) + 120;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.textBaseline = 'middle';
    drawHeader(ctx, H, logo, '', '', headerH);

    ctx.fillStyle = C.gold;
    ctx.font = `800 24px ${BODY}`;
    spaced(ctx, 'SQUAD LIST', PAD + 4, titleY, 4);
    ctx.textAlign = 'right';
    ctx.fillStyle = C.muted;
    ctx.font = `700 22px ${BODY}`;
    ctx.fillText(`${n} player${n === 1 ? '' : 's'}`, W - PAD - 4, titleY);
    ctx.textAlign = 'left';

    const colW = W - PAD * 2;
    const nameX = PAD + 92;
    const roleX = PAD + 520;
    const right = PAD + colW - 28;
    ctx.fillStyle = C.muted;
    ctx.font = `800 17px ${BODY}`;
    spaced(ctx, 'NAME', nameX, colHeadY, 3);
    spaced(ctx, 'ROLE', roleX, colHeadY, 3);
    spaced(ctx, 'JERSEY', right, colHeadY, 3, 'right');

    o.players.forEach((p, i) => {
      const y = listTop + i * (ROW_H + GAP);
      const cy = y + ROW_H / 2;
      roundRect(ctx, PAD, y, colW, ROW_H, 18);
      ctx.fillStyle = C.card;
      ctx.fill();
      ctx.fillStyle = C.red;
      roundRect(ctx, PAD, y, 6, ROW_H, 3);
      ctx.fill();

      const bx = PAD + 46;
      ctx.beginPath();
      ctx.arc(bx, cy, 21, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(208,34,44,0.18)';
      ctx.fill();
      ctx.fillStyle = C.due;
      ctx.font = `800 19px ${BODY}`;
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), bx, cy + 1);
      ctx.textAlign = 'left';

      // C, VC and WK badges follow the name.
      const badges = [p.captain && { text: 'C', bg: C.gold, color: '#1c1c21' },
        p.viceCaptain && { text: 'VC', bg: 'rgba(226,182,92,0.22)', color: C.gold, ring: C.gold },
        p.keeper && { text: 'WK', bg: 'rgba(208,34,44,0.85)', color: C.text }].filter(Boolean);
      ctx.font = `800 18px ${BODY}`;
      const badgesW = badges.reduce((w, b) => w + ctx.measureText(b.text).width + 22 + 8, 0);
      ctx.fillStyle = C.text;
      ctx.font = `700 28px ${BODY}`;
      const nm = fit(ctx, p.name || 'Unnamed', roleX - nameX - 16 - badgesW);
      ctx.fillText(nm, nameX, cy + 1);
      let bxx = nameX + ctx.measureText(nm).width + 14;
      ctx.font = `800 18px ${BODY}`;
      badges.forEach(b => {
        const w = ctx.measureText(b.text).width + 22;
        roundRect(ctx, bxx, cy - 16, w, 32, 16);
        ctx.fillStyle = b.bg;
        ctx.fill();
        if (b.ring) { ctx.strokeStyle = b.ring; ctx.lineWidth = 2; ctx.stroke(); }
        ctx.fillStyle = b.color;
        ctx.textAlign = 'center';
        ctx.fillText(b.text, bxx + w / 2, cy + 1);
        ctx.textAlign = 'left';
        bxx += w + 8;
      });
      ctx.fillStyle = C.muted;
      ctx.font = `600 22px ${BODY}`;
      ctx.fillText(fit(ctx, p.role || '—', right - 110 - roleX), roleX, cy + 1);

      const label = p.jersey ? '#' + p.jersey : '—';
      ctx.font = `800 26px ${BODY}`;
      const w = Math.max(70, ctx.measureText(label).width + 36);
      roundRect(ctx, right - w, cy - 22, w, 44, 22);
      ctx.fillStyle = p.jersey ? 'rgba(226,182,92,0.16)' : 'rgba(255,255,255,0.05)';
      ctx.fill();
      ctx.fillStyle = p.jersey ? C.gold : C.muted;
      ctx.textAlign = 'center';
      ctx.fillText(label, right - w / 2, cy + 1);
      ctx.textAlign = 'left';
    });

    const fy = listTop + Math.max(n, 1) * (ROW_H + GAP) + 18;
    ctx.fillStyle = C.line;
    ctx.fillRect(PAD, fy, W - PAD * 2, 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = C.muted;
    ctx.font = `600 24px ${BODY}`;
    ctx.fillText(o.dateText, W / 2, fy + 50);
    ctx.textAlign = 'left';
    return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  }

  // ---- Role icons for the squad picture, drawn with canvas paths (s = icon size in px, centred on cx, cy) ----
  function roleKind(p) {
    const r = p.role || '';
    if (p.keeper || /keeper/i.test(r)) return 'keeper';
    if (/all.?round/i.test(r)) return 'all';
    if (/bowl/i.test(r)) return 'bowler';
    if (/bat/i.test(r)) return 'batsman';
    return '';
  }
  const ROLE_LABEL = { batsman: 'Batsman', bowler: 'Bowler', all: 'All-rounder', keeper: 'Wicket-keeper' };

  function iconBat(ctx, cx, cy, s, angle, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    roundRect(ctx, -s * 0.13, -s * 0.5, s * 0.26, s * 0.62, s * 0.08); // blade
    ctx.fill();
    roundRect(ctx, -s * 0.05, s * 0.1, s * 0.1, s * 0.4, s * 0.04);    // handle
    ctx.fill();
    ctx.restore();
  }

  function iconBall(ctx, cx, cy, r, fill, seam) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = seam;
    ctx.lineWidth = Math.max(1.5, r * 0.14);
    ctx.beginPath();
    ctx.arc(cx - r * 1.05, cy, r * 0.95, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + r * 1.05, cy, r * 0.95, Math.PI - 0.9, Math.PI + 0.9);
    ctx.stroke();
  }

  function iconGlove(ctx, cx, cy, s, color) {
    ctx.fillStyle = color;
    const fw = s * 0.15, top = cy - s * 0.46;
    [[-0.3, 0.14], [-0.1, 0], [0.1, 0.02], [0.3, 0.12]].forEach(([dx, dy]) => {
      roundRect(ctx, cx + s * dx - fw / 2, top + s * dy, fw, s * 0.42, fw / 2);
      ctx.fill();
    });
    roundRect(ctx, cx - s * 0.38, cy - s * 0.1, s * 0.76, s * 0.5, s * 0.2);   // palm
    ctx.fill();
    roundRect(ctx, cx - s * 0.5, cy + s * 0.02, s * 0.2, s * 0.3, s * 0.1);     // thumb
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, cx - s * 0.3, cy + s * 0.34, s * 0.6, s * 0.1, s * 0.05);   // cuff
    ctx.fill();
  }

  function drawRoleIcon(ctx, kind, cx, cy, s) {
    const ink = C.goldLight;
    if (kind === 'batsman') {
      iconBat(ctx, cx, cy, s, 0.6, ink);
    } else if (kind === 'bowler') {
      iconBall(ctx, cx, cy, s * 0.34, C.red, 'rgba(255,255,255,0.85)');
    } else if (kind === 'all') {
      iconBat(ctx, cx - s * 0.12, cy, s * 0.95, 0.6, ink);
      iconBall(ctx, cx + s * 0.24, cy + s * 0.2, s * 0.2, C.red, 'rgba(255,255,255,0.85)');
    } else if (kind === 'keeper') {
      iconGlove(ctx, cx, cy, s, ink);
    } else {
      ctx.fillStyle = C.muted;
      ctx.fillRect(cx - s * 0.16, cy - 1.5, s * 0.32, 3);
    }
  }

  function drawCrown(ctx, cx, cy, s) {
    ctx.beginPath();
    ctx.moveTo(cx - s / 2, cy + s * 0.32);
    ctx.lineTo(cx - s / 2, cy - s * 0.2);
    ctx.lineTo(cx - s * 0.22, cy + s * 0.04);
    ctx.lineTo(cx, cy - s * 0.34);
    ctx.lineTo(cx + s * 0.22, cy + s * 0.04);
    ctx.lineTo(cx + s / 2, cy - s * 0.2);
    ctx.lineTo(cx + s / 2, cy + s * 0.32);
    ctx.closePath();
    ctx.fillStyle = C.gold;
    ctx.fill();
  }

  function drawStar(ctx, cx, cy, r, filled, color) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 ? r * 0.45 : r;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    }
    ctx.closePath();
    if (filled) { ctx.fillStyle = color; ctx.fill(); } else { ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.stroke(); }
  }

  /**
   * The squad as a grid of player cards, each with an icon for the playing role
   * (bat, ball, bat + ball, gloves) and a crown / star for captain / vice-captain.
   * @param {{name: string, role: string, jersey?: string, captain?: boolean, viceCaptain?: boolean, keeper?: boolean}[]} o.players
   * @param {string} o.seasonLabel, o.dateText, o.logoSrc
   * @returns {Promise<Blob>}
   */
  async function renderSquadIcons(o) {
    await ensureFonts();
    const logo = await loadImage(o.logoSrc);
    const n = o.players.length;
    const COLS = 2, GAP = 16, CARD_H = 112;
    const cardW = (W - PAD * 2 - GAP) / COLS;
    const headerH = 290;
    const titleY = headerH + 20;
    const gridTop = headerH + 70;
    const rows = Math.ceil(Math.max(n, 1) / COLS);
    const gridH = rows * (CARD_H + GAP);
    const legendTop = gridTop + gridH + 16;
    const H = legendTop + 190;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.textBaseline = 'middle';
    drawHeader(ctx, H, logo, o.seasonLabel ? o.seasonLabel.toUpperCase() : '', '', headerH);

    ctx.fillStyle = C.gold;
    ctx.font = `800 24px ${BODY}`;
    spaced(ctx, 'THE SQUAD', PAD + 4, titleY, 4);
    ctx.textAlign = 'right';
    ctx.fillStyle = C.muted;
    ctx.font = `700 22px ${BODY}`;
    ctx.fillText(`${n} player${n === 1 ? '' : 's'}`, W - PAD - 4, titleY);
    ctx.textAlign = 'left';

    o.players.forEach((p, i) => {
      const x = PAD + (i % COLS) * (cardW + GAP);
      const y = gridTop + Math.floor(i / COLS) * (CARD_H + GAP);
      const cy = y + CARD_H / 2;
      roundRect(ctx, x, y, cardW, CARD_H, 22);
      ctx.fillStyle = C.card;
      ctx.fill();
      ctx.strokeStyle = p.captain ? 'rgba(226,182,92,0.55)' : C.line;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Role icon in a round badge.
      const kind = roleKind(p);
      const ix = x + 24 + 38;
      ctx.beginPath();
      ctx.arc(ix, cy, 38, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(208,34,44,0.2)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(226,182,92,0.45)';
      ctx.stroke();
      drawRoleIcon(ctx, kind, ix, cy, 48);

      // Name (with crown / star), role label and shirt number.
      const tx = ix + 38 + 20;
      const markW = p.captain || p.viceCaptain ? 38 : 0;
      const jerseyW = p.jersey ? 78 : 0;
      ctx.fillStyle = C.text;
      ctx.font = `700 27px ${BODY}`;
      const nm = fit(ctx, p.name || 'Unnamed', x + cardW - 20 - jerseyW - markW - tx);
      ctx.fillText(nm, tx, cy - 14);
      if (p.captain) drawCrown(ctx, tx + ctx.measureText(nm).width + 26, cy - 15, 24);
      else if (p.viceCaptain) drawStar(ctx, tx + ctx.measureText(nm).width + 26, cy - 15, 13, false, C.gold);
      ctx.fillStyle = C.muted;
      ctx.font = `600 20px ${BODY}`;
      const tag = p.captain ? 'Captain' : p.viceCaptain ? 'Vice-captain' : '';
      const label = [ROLE_LABEL[kind], tag].filter(Boolean).join(' · ') || '—';
      ctx.fillText(fit(ctx, label, x + cardW - 20 - jerseyW - tx), tx, cy + 22);

      if (p.jersey) {
        const jl = '#' + p.jersey;
        ctx.font = `800 24px ${BODY}`;
        const w = Math.max(60, ctx.measureText(jl).width + 28);
        roundRect(ctx, x + cardW - 18 - w, cy - 20, w, 40, 20);
        ctx.fillStyle = 'rgba(226,182,92,0.16)';
        ctx.fill();
        ctx.fillStyle = C.gold;
        ctx.textAlign = 'center';
        ctx.fillText(jl, x + cardW - 18 - w / 2, cy + 1);
        ctx.textAlign = 'left';
      }
    });

    // Legend: what each icon means.
    ctx.fillStyle = C.line;
    ctx.fillRect(PAD, legendTop, W - PAD * 2, 2);
    const items = [['batsman', 'Batsman'], ['bowler', 'Bowler'], ['all', 'All-rounder'], ['keeper', 'Keeper'], ['crown', 'Captain'], ['star', 'Vice-captain']];
    const slot = (W - PAD * 2) / 3;
    items.forEach(([k, text], i) => {
      const lx = PAD + (i % 3) * slot + 14;
      const ly = legendTop + 52 + Math.floor(i / 3) * 56;
      if (k === 'crown') drawCrown(ctx, lx + 20, ly, 26);
      else if (k === 'star') drawStar(ctx, lx + 20, ly, 14, false, C.gold);
      else drawRoleIcon(ctx, k, lx + 20, ly, 34);
      ctx.fillStyle = C.text;
      ctx.font = `700 22px ${BODY}`;
      ctx.fillText(text, lx + 52, ly + 1);
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = C.muted;
    ctx.font = `600 22px ${BODY}`;
    ctx.fillText(o.dateText, W / 2, legendTop + 160);
    ctx.textAlign = 'left';
    return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  }

  // Season awards: one card per award with the winner's name and figure.
  // o.awards: [{ title, name, value, note }]; o.leagueName; o.dateText; o.link; o.logoSrc
  async function renderAwards(o) {
    await ensureFonts();
    const logo = await loadImage(o.logoSrc);
    const list = o.awards;
    const GAP = 16;
    const headerH = 290;
    const titleY = headerH + 20;
    const listTop = headerH + 64;
    const nameW = W - PAD * 2 - 380;
    const LINE_H = 44;
    const MAX_LINES = 3;

    // Winners are listed whole: tied names wrap onto more lines (a long tie ends in "+ N more").
    const measure = document.createElement('canvas').getContext('2d');
    measure.font = `700 36px ${BODY}`;
    const wrap = names => {
      const lines = [];
      let line = '';
      let i = 0;
      for (; i < names.length; i++) {
        const t = line ? line + ', ' + names[i] : names[i];
        if (!line || measure.measureText(t).width <= nameW) { line = t; continue; }
        if (lines.length === MAX_LINES - 1) break;
        lines.push(line);
        line = names[i];
      }
      let left = names.length - i;
      if (left > 0) {
        // The last line gives up names until "+ N more" fits.
        while (line.includes(', ') && measure.measureText(`${line} + ${left} more`).width > nameW) {
          line = line.slice(0, line.lastIndexOf(', '));
          left += 1;
        }
        line += ` + ${left} more`;
      }
      lines.push(line);
      return lines;
    };
    const rows = list.map(a => {
      const lines = wrap(a.players ? a.players.map(p => p.name || 'Unnamed') : [a.name]);
      return { a, lines, h: 100 + (lines.length - 1) * LINE_H };
    });
    const total = rows.reduce((t, r) => t + r.h + GAP, 0);
    const H = listTop + Math.max(total, 130) + 120;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.textBaseline = 'middle';
    drawHeader(ctx, H, logo, '', '', headerH);

    ctx.fillStyle = C.gold;
    ctx.font = `800 24px ${BODY}`;
    spaced(ctx, 'SEASON AWARDS', PAD + 4, titleY, 4);
    if (o.leagueName) {
      ctx.textAlign = 'right';
      ctx.fillStyle = C.muted;
      ctx.font = `700 22px ${BODY}`;
      ctx.fillText(fit(ctx, o.leagueName, 520), W - PAD - 4, titleY);
      ctx.textAlign = 'left';
    }

    const colW = W - PAD * 2;
    const right = PAD + colW - 32;
    let y = listTop;
    rows.forEach(({ a, lines, h }) => {
      roundRect(ctx, PAD, y, colW, h, 22);
      ctx.fillStyle = C.card;
      ctx.fill();
      ctx.fillStyle = C.gold;
      roundRect(ctx, PAD, y, 8, h, 4);
      ctx.fill();

      ctx.fillStyle = C.gold;
      ctx.font = `800 19px ${BODY}`;
      spaced(ctx, a.title.toUpperCase(), PAD + 40, y + 26, 3);
      ctx.fillStyle = C.text;
      ctx.font = `700 36px ${BODY}`;
      lines.forEach((ln, k) => ctx.fillText(ln, PAD + 40, y + 66 + k * LINE_H));

      ctx.textAlign = 'right';
      ctx.fillStyle = C.goldLight;
      ctx.font = `800 36px ${BODY}`;
      ctx.fillText(a.value, right, y + 52);
      if (a.note) {
        ctx.fillStyle = C.muted;
        ctx.font = `600 20px ${BODY}`;
        ctx.fillText(a.note, right, y + 88);
      }
      ctx.textAlign = 'left';
      y += h + GAP;
    });

    const fy = y + 18;
    ctx.fillStyle = C.line;
    ctx.fillRect(PAD, fy, colW, 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = C.muted;
    ctx.font = `600 24px ${BODY}`;
    ctx.fillText(o.dateText || '', W / 2, fy + 50);
    ctx.fillStyle = C.gold;
    ctx.font = `800 26px ${BODY}`;
    ctx.fillText(o.link || '', W / 2, fy + 90);
    ctx.textAlign = 'left';
    return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  }

  /**
   * The contributions table: a row per player, a column per match / training, a total at the end.
   * @param {{label: string, sub: string, type: string}[]} o.cols
   * @param {{name: string, cells: string[], total: string}[]} o.rows   cells are '' when there is nothing to show
   * @param {{cells: string[], total: string}} o.totals
   */
  // A news post as a picture: tag, headline and the text (numbered lists keep their numbers).
  async function renderNews(o) {
    await ensureFonts();
    const logo = await loadImage(o.logoSrc);
    const headerH = 290;
    const colW = W - PAD * 2;
    const measure = document.createElement('canvas').getContext('2d');
    const wrap = (text, font, maxW) => {
      measure.font = font;
      const lines = [];
      let line = '';
      String(text).split(/\s+/).filter(Boolean).forEach(w => {
        const t = line ? line + ' ' + w : w;
        if (!line || measure.measureText(t).width <= maxW) line = t; else { lines.push(line); line = w; }
      });
      if (line) lines.push(line);
      return lines;
    };
    const TITLE_F = `76px ${HEAD}`, BODY_F = `600 34px ${BODY}`;
    const titleLines = wrap(o.title, TITLE_F, colW - 20).slice(0, 4);
    const paras = String(o.body || '').split('\n').map(l => l.trim()).filter(Boolean)
      .map(l => wrap(l, BODY_F, colW - 20));
    const TL = 88, BL = 48, PG = 22;
    const bodyH = paras.reduce((t, p) => t + p.length * BL + PG, 0);
    const PH = o.photo ? 300 : 0;   // the player's picture, centred under the header
    const titleY0 = headerH + 120 + (PH ? PH + 30 : 0);
    const bodyTop = titleY0 + titleLines.length * TL + 20;
    const H = bodyTop + bodyH + 190;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.textBaseline = 'middle';
    drawHeader(ctx, H, logo, '', '', headerH);

    ctx.fillStyle = C.gold;
    ctx.font = `800 26px ${BODY}`;
    spaced(ctx, (o.tag || 'TEAM NEWS').toUpperCase(), PAD + 4, headerH + 20, 5);
    ctx.textAlign = 'right';
    ctx.fillStyle = C.muted;
    ctx.font = `700 22px ${BODY}`;
    ctx.fillText(o.dateText || '', W - PAD - 4, headerH + 20);
    ctx.textAlign = 'left';

    if (PH) {
      const cx = W / 2, cy = headerH + 70 + PH / 2, r = PH / 2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      const k = Math.max(PH / o.photo.width, PH / o.photo.height);
      ctx.drawImage(o.photo, cx - o.photo.width * k / 2, cy - o.photo.height * k / 2, o.photo.width * k, o.photo.height * k);
      ctx.restore();
      ctx.lineWidth = 8;
      ctx.strokeStyle = C.gold;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
      ctx.stroke();
      if (/captain/i.test(o.tag || '')) {   // a gold "C" armband badge on the picture
        const bx = cx + r * 0.72, by = cy + r * 0.72;
        ctx.fillStyle = C.red;
        ctx.beginPath();
        ctx.arc(bx, by, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.strokeStyle = C.gold;
        ctx.stroke();
        ctx.fillStyle = C.goldLight;
        ctx.font = `76px ${HEAD}`;
        ctx.textAlign = 'center';
        ctx.fillText('C', bx, by + 4);
        ctx.textAlign = 'left';
      }
    }
    const tg = ctx.createLinearGradient(0, titleY0, 0, titleY0 + titleLines.length * TL);
    tg.addColorStop(0, C.goldLight);
    tg.addColorStop(1, C.gold);
    ctx.fillStyle = tg;
    ctx.font = TITLE_F;
    titleLines.forEach((ln, i) => ctx.fillText(ln, PAD + 4, titleY0 + i * TL + 20));

    let y = bodyTop + BL / 2;
    ctx.fillStyle = C.text;
    ctx.font = BODY_F;
    paras.forEach(lines => {
      lines.forEach(ln => { ctx.fillText(ln, PAD + 4, y); y += BL; });
      y += PG;
    });

    const fy = y + 30;
    ctx.fillStyle = C.line;
    ctx.fillRect(PAD, fy, colW, 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = C.gold;
    ctx.font = `800 28px ${BODY}`;
    ctx.fillText(o.link || '', W / 2, fy + 50);
    ctx.textAlign = 'left';
    return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  }

  async function renderTable(o) {
    await ensureFonts();
    const logo = await loadImage(o.logoSrc);
    const NAME_W = 280, COL_W = 132, TOTAL_W = 170, ROW_H = 68, HEAD_H = 92;
    const EXTRA_W = 190;   // Paid till today and Remaining columns
    const width = Math.max(1080, PAD * 2 + NAME_W + o.cols.length * COL_W + EXTRA_W + TOTAL_W + EXTRA_W);
    const headerH = 300, viewH = 70;
    const tableTop = headerH + viewH;
    const H = tableTop + HEAD_H + (o.rows.length + 1) * ROW_H + 24 + 150;
    const prevW = W;
    W = width;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      ctx.textBaseline = 'middle';
      drawHeader(ctx, H, logo, 'CRICKET CLUB · CONTRIBUTIONS', o.dateText, headerH);

      ctx.fillStyle = C.gold;
      ctx.font = `800 22px ${BODY}`;
      spaced(ctx, (o.viewLabel || '').toUpperCase(), PAD, headerH + 22, 3);

      const colX = i => PAD + NAME_W + i * COL_W;
      const paidX = PAD + NAME_W + o.cols.length * COL_W;
      const totalX = paidX + EXTRA_W;
      const remX = totalX + TOTAL_W;
      const right = x => x - 14;
      // Column heads.
      ctx.fillStyle = C.muted;
      ctx.font = `700 22px ${BODY}`;
      ctx.fillText('PLAYER', PAD + 16, tableTop + HEAD_H / 2);
      ctx.textAlign = 'right';
      o.cols.forEach((c, i) => {
        ctx.fillStyle = c.type === 'match' ? C.gold : c.type === 'training' ? C.muted : C.goldLight;
        ctx.font = `800 26px ${BODY}`;
        ctx.fillText(c.label, right(colX(i) + COL_W), tableTop + 34);
        if (c.sub) {
          ctx.fillStyle = C.muted;
          ctx.font = `600 18px ${BODY}`;
          ctx.fillText(fit(ctx, c.sub, COL_W - 20), right(colX(i) + COL_W), tableTop + 66);
        }
      });
      ctx.fillStyle = C.text;
      ctx.font = `800 26px ${BODY}`;
      ctx.fillText('PAID', right(paidX + EXTRA_W), tableTop + 34);
      ctx.fillStyle = C.muted;
      ctx.font = `600 18px ${BODY}`;
      ctx.fillText('till today', right(paidX + EXTRA_W), tableTop + 66);
      ctx.fillStyle = C.text;
      ctx.font = `800 26px ${BODY}`;
      ctx.fillText('TOTAL', right(totalX + TOTAL_W), tableTop + HEAD_H / 2);
      ctx.fillText('REMAINING', right(remX + EXTRA_W), tableTop + HEAD_H / 2);
      ctx.textAlign = 'left';

      const drawRow = (r, y, zebra, bold) => {
        if (zebra) { ctx.fillStyle = C.card; roundRect(ctx, PAD, y, W - PAD * 2, ROW_H - 6, 14); ctx.fill(); }
        const cy = y + (ROW_H - 6) / 2;
        ctx.fillStyle = bold ? C.gold : C.text;
        ctx.font = `${bold ? 800 : 700} 28px ${BODY}`;
        ctx.fillText(fit(ctx, r.name, NAME_W - 30), PAD + 16, cy);
        ctx.textAlign = 'right';
        r.cells.forEach((t, i) => {
          ctx.fillStyle = t ? (bold ? C.gold : C.text) : C.settled;
          ctx.font = `${bold ? 800 : 600} 26px ${BODY}`;
          ctx.fillText(t || '—', right(colX(i) + COL_W), cy);
        });
        ctx.fillStyle = bold ? C.goldLight : C.gold;
        ctx.font = `800 30px ${BODY}`;
        ctx.fillText(r.total, right(totalX + TOTAL_W), cy);
        ctx.fillStyle = bold ? C.gold : C.text;
        ctx.font = `${bold ? 800 : 600} 26px ${BODY}`;
        ctx.fillText(r.paid || '—', right(paidX + EXTRA_W), cy);
        ctx.font = `800 28px ${BODY}`;
        ctx.fillText(r.remaining || '—', right(remX + EXTRA_W), cy);
        ctx.textAlign = 'left';
      };
      let y = tableTop + HEAD_H;
      o.rows.forEach((r, i) => { drawRow(r, y, i % 2 === 0, false); y += ROW_H; });
      ctx.fillStyle = C.line;
      ctx.fillRect(PAD, y - 2, W - PAD * 2, 2);
      drawRow({ name: 'Total', cells: o.totals.cells, total: o.totals.total, paid: o.totals.paid, remaining: o.totals.remaining }, y + 4, false, true);
      y += ROW_H;
      drawFooter(ctx, y + 24, 'Red Falcons', o.link || '');
      return await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    } finally {
      W = prevW;
    }
  }

  /**
   * What each player pays for a new season: their share, less what the team owed them from the last season, plus
   * what they still owed it. o.rows: [{ name, last: { text, color }, paid?: { text, color }, due: { text, color } }]; o.title (the deadline
   * line), o.note, o.total ({ label, text }, optional), o.payTo, o.dateText, o.link, o.logoSrc.
   */
  async function renderDues(o) {
    await ensureFonts();
    const logo = await loadImage(o.logoSrc);
    const headerH = 300, introH = 150, HEAD_H = 64, ROW_H = 66;
    const PAY_H = o.payTo && o.payTo.length ? 200 : 0;
    const tableTop = headerH + introH;
    const H = tableTop + HEAD_H + o.rows.length * ROW_H + (o.total ? ROW_H : 0) + 30 + PAY_H + 170;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.textBaseline = 'middle';
    drawHeader(ctx, H, logo, 'CRICKET CLUB · SEASON DUES', o.dateText, headerH);

    ctx.fillStyle = C.gold;
    ctx.font = `800 26px ${BODY}`;
    spaced(ctx, o.title.toUpperCase(), PAD, headerH + 30, 3);
    ctx.fillStyle = C.text;
    ctx.font = `600 24px ${BODY}`;
    (o.note || []).forEach((line, i) => ctx.fillText(fit(ctx, line, W - PAD * 2), PAD, headerH + 76 + i * 34));

    const withPaid = o.rows.some(r => r.paid);
    const lastX = W - PAD - (withPaid ? 400 : 300), paidX = W - PAD - 210, dueX = W - PAD - 16;
    ctx.fillStyle = C.muted;
    ctx.font = `700 20px ${BODY}`;
    spaced(ctx, 'PLAYER', PAD + 16, tableTop + HEAD_H / 2, 2);
    ctx.textAlign = 'right';
    ctx.fillText(o.lastLabel || 'LAST SEASON', lastX, tableTop + HEAD_H / 2);
    if (withPaid) ctx.fillText('PAID', paidX, tableTop + HEAD_H / 2);
    ctx.fillText(withPaid ? 'STILL TO PAY' : 'TO PAY', dueX, tableTop + HEAD_H / 2);
    ctx.textAlign = 'left';

    let y = tableTop + HEAD_H;
    o.rows.forEach((r, i) => {
      if (i % 2 === 0) { ctx.fillStyle = C.card; roundRect(ctx, PAD, y, W - PAD * 2, ROW_H - 6, 14); ctx.fill(); }
      const cy = y + (ROW_H - 6) / 2;
      ctx.fillStyle = C.text;
      ctx.font = `700 28px ${BODY}`;
      ctx.fillText(fit(ctx, r.name, lastX - PAD - (withPaid ? 240 : 220)), PAD + 16, cy);
      ctx.textAlign = 'right';
      ctx.fillStyle = r.last.color || C.settled;
      ctx.font = `600 24px ${BODY}`;
      ctx.fillText(r.last.text, lastX, cy);
      if (r.paid) {
        ctx.fillStyle = r.paid.color || C.text;
        ctx.font = `700 26px ${BODY}`;
        ctx.fillText(r.paid.text, paidX, cy);
      }
      ctx.fillStyle = r.due.color || C.text;
      ctx.font = `800 30px ${BODY}`;
      ctx.fillText(r.due.text, dueX, cy);
      ctx.textAlign = 'left';
      y += ROW_H;
    });
    if (o.total) {
      ctx.fillStyle = C.line;
      ctx.fillRect(PAD, y + 2, W - PAD * 2, 2);
      const ty = y + 6 + (ROW_H - 6) / 2;
      ctx.fillStyle = C.gold;
      ctx.font = `800 28px ${BODY}`;
      ctx.fillText(o.total.label, PAD + 16, ty);
      ctx.textAlign = 'right';
      ctx.fillStyle = C.goldLight;
      ctx.font = `800 32px ${BODY}`;
      ctx.fillText(o.total.text, dueX, ty);
      ctx.textAlign = 'left';
      y += ROW_H;
    }
    y += 30;

    if (PAY_H) {
      roundRect(ctx, PAD, y, W - PAD * 2, PAY_H - 30, 18);
      ctx.fillStyle = 'rgba(226,182,92,0.07)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(226,182,92,0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = C.gold;
      ctx.font = `800 20px ${BODY}`;
      spaced(ctx, 'PAY TO', PAD + 28, y + 34, 3);
      const cw = (W - PAD * 2 - 56) / o.payTo.length;
      o.payTo.forEach((f, i) => {
        const cx = PAD + 28 + i * cw;
        ctx.fillStyle = C.muted;
        ctx.font = `800 15px ${BODY}`;
        spaced(ctx, f.label.toUpperCase(), cx, y + 78, 1.5);
        ctx.fillStyle = C.text;
        ctx.font = `800 30px ${BODY}`;
        ctx.fillText(fit(ctx, f.value, cw - 20), cx, y + 120);
      });
      y += PAY_H;
    }
    drawFooter(ctx, y, 'Red Falcons', o.link || '');
    return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  }

  root.RFBalanceImage = { renderTable, render, renderXI, renderSquad, renderSquadIcons, renderAwards, renderNews, renderDues };
})(this);
