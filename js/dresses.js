// Параметрические силуэты платьев (SVG, viewBox 0 0 100 160).
const Dresses = (() => {
  const STYLES = {
    wrap:        { name: 'Платье с запахом', neck: 'v', nw: 9, nd: 22, sh: 17, bust: 17, waistY: 58, waist: 13, hipY: 80, hip: 19.5, hemY: 128, hem: 26, sleeve: 'short', wrap: true },
    aline:       { name: 'А-силуэт', neck: 'round', nw: 8, nd: 5, sh: 16, bust: 16, waistY: 55, waist: 13.5, hipY: 76, hip: 21, hemY: 122, hem: 33, sleeve: 'none', belt: 'thin' },
    fitflare:    { name: 'Приталенное с пышной юбкой', neck: 'round', nw: 9, nd: 8, sh: 16, bust: 16, waistY: 55, waist: 12.5, hipY: 66, hip: 23, hemY: 118, hem: 38, sleeve: 'none', belt: 'thin' },
    sheath:      { name: 'Футляр', neck: 'boat', nw: 12, nd: 3, sh: 17, bust: 16.5, waistY: 56, waist: 14, hipY: 78, hip: 19, hemY: 122, hem: 16.5, sleeve: 'none' },
    bodycon:     { name: 'Облегающее (бодикон)', neck: 'round', nw: 7, nd: 4, sh: 15.5, bust: 16, waistY: 55, waist: 12.5, hipY: 76, hip: 18.5, hemY: 102, hem: 16.5, sleeve: 'none' },
    shift:       { name: 'Прямое', neck: 'round', nw: 8, nd: 5, sh: 17, bust: 17.5, waistY: 56, waist: 18.5, hipY: 78, hip: 19.5, hemY: 118, hem: 21, sleeve: 'short' },
    trapeze:     { name: 'Трапеция', neck: 'round', nw: 8, nd: 5, sh: 16, bust: 17, waistY: 56, waist: 21, hipY: 78, hip: 25, hemY: 114, hem: 31, sleeve: 'none' },
    empire:      { name: 'Ампир (завышенная талия)', neck: 'v', nw: 8, nd: 13, sh: 16, bust: 16, waistY: 37, waist: 15, hipY: 72, hip: 21, hemY: 132, hem: 28, sleeve: 'short', empire: true },
    belted:      { name: 'Платье-рубашка с поясом', neck: 'collar', nw: 6, nd: 14, sh: 18, bust: 17, waistY: 56, waist: 14.5, hipY: 78, hip: 20, hemY: 120, hem: 23, sleeve: 'short', belt: 'wide', buttons: true },
    peplum:      { name: 'С баской', neck: 'boat', nw: 11, nd: 3, sh: 16, bust: 16, waistY: 54, waist: 13, hipY: 78, hip: 17.5, hemY: 120, hem: 16, sleeve: 'none', peplum: true },
    slip:        { name: 'Платье-комбинация', neck: 'straps', sh: 15.5, bust: 15.5, waistY: 56, waist: 14, hipY: 80, hip: 19, hemY: 136, hem: 22, sleeve: 'none' },
    offshoulder: { name: 'С открытыми плечами', neck: 'off', sh: 23, bust: 17, waistY: 55, waist: 13.5, hipY: 72, hip: 20, hemY: 120, hem: 30, sleeve: 'none', belt: 'thin' },
    puff:        { name: 'С рукавами-фонариками', neck: 'round', nw: 8, nd: 6, sh: 15, bust: 15.5, waistY: 55, waist: 13, hipY: 74, hip: 19.5, hemY: 116, hem: 27, sleeve: 'puff', belt: 'thin' },
  };

  let uid = 0;

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  function svg(id, color = '#c9a29b', extraAttrs = '') {
    const p = STYLES[id];
    if (!p) return '';
    const gid = 'dg' + (++uid);
    const stroke = shade(color, -0.35);
    const dark = shade(color, -0.18);
    const armY = 30, shY = 13, topY = 9;
    const L = x => (50 - x).toFixed(1), R = x => (50 + x).toFixed(1);

    // Бока: подмышка → талия → бёдра → подол
    const leftDown = `C ${L(p.bust)} ${armY + 10} ${L(p.waist)} ${p.waistY - 10} ${L(p.waist)} ${p.waistY}
      C ${L(p.waist)} ${p.waistY + 8} ${L(p.hip)} ${p.hipY - 8} ${L(p.hip)} ${p.hipY}
      L ${L(p.hem)} ${p.hemY} Q 50 ${p.hemY + 4} ${R(p.hem)} ${p.hemY} L ${R(p.hip)} ${p.hipY}
      C ${R(p.hip)} ${p.hipY - 8} ${R(p.waist)} ${p.waistY + 8} ${R(p.waist)} ${p.waistY}
      C ${R(p.waist)} ${p.waistY - 10} ${R(p.bust)} ${armY + 10} ${R(p.bust)} ${armY}`;

    let d, sleeves = '', extras = '';
    if (p.neck === 'off' || p.neck === 'straps') {
      const topW = p.neck === 'off' ? p.sh : p.bust;
      const ty = p.neck === 'off' ? 24 : 26;
      d = `M ${L(topW)} ${ty} L ${L(p.bust)} ${armY + 2} ${leftDown} L ${R(topW)} ${ty} Q 50 ${p.neck === 'off' ? ty - 1 : ty - 6} ${L(topW)} ${ty} Z`;
      if (p.neck === 'straps') {
        extras += `<path d="M ${L(p.bust - 3)} 27 L ${L(11)} 7 M ${R(p.bust - 3)} 27 L ${R(11)} 7" stroke="${stroke}" stroke-width="1.2" fill="none"/>`;
      } else {
        extras += `<path d="M ${L(topW)} ${ty} Q 50 ${ty - 1} ${R(topW)} ${ty} L ${R(topW - 0.5)} ${ty + 5} Q 50 ${ty + 4} ${L(topW - 0.5)} ${ty + 5} Z" fill="${dark}" stroke="${stroke}" stroke-width=".5"/>`;
      }
    } else {
      let neckBack;
      if (p.neck === 'v' || p.neck === 'collar') neckBack = `L 50 ${topY + p.nd} L ${L(p.nw)} ${topY}`;
      else neckBack = `Q 50 ${topY + p.nd * 2} ${L(p.nw)} ${topY}`;
      d = `M ${L(p.nw)} ${topY} L ${L(p.sh)} ${shY} L ${L(p.bust)} ${armY} ${leftDown} L ${R(p.sh)} ${shY} L ${R(p.nw)} ${topY} ${neckBack} Z`;

      if (p.sleeve === 'short') {
        for (const s of [-1, 1]) {
          const x = v => (50 + s * v).toFixed(1);
          sleeves += `<path d="M ${x(p.sh)} ${shY} L ${x(p.sh + 9)} ${shY + 14} L ${x(p.bust + 4)} ${armY + 6} L ${x(p.bust)} ${armY} Z" fill="${dark}" stroke="${stroke}" stroke-width=".6"/>`;
        }
      }
      if (p.sleeve === 'puff') {
        for (const s of [-1, 1]) {
          const cx = 50 + s * (p.sh + 4);
          sleeves += `<ellipse cx="${cx}" cy="${shY + 9}" rx="8" ry="10" fill="${dark}" stroke="${stroke}" stroke-width=".6"/>
            <path d="M ${cx - 6} ${shY + 17} Q ${cx} ${shY + 21} ${cx + 6} ${shY + 17}" stroke="${stroke}" stroke-width=".8" fill="none"/>`;
        }
      }
      if (p.neck === 'collar') {
        for (const s of [-1, 1]) {
          const x = v => (50 + s * v).toFixed(1);
          extras += `<path d="M ${x(p.nw)} ${topY} L ${x(p.nw + 5)} ${topY + 8} L ${x(1)} ${topY + p.nd - 2} Z" fill="${shade(color, 0.25)}" stroke="${stroke}" stroke-width=".6"/>`;
        }
      }
    }

    if (p.wrap) {
      extras += `<path d="M ${R(p.nw)} ${topY} Q 52 ${p.waistY - 16} ${L(p.waist)} ${p.waistY}" stroke="${stroke}" stroke-width=".9" fill="none"/>
        <path d="M ${L(p.waist - 1)} ${p.waistY + 1} Q 54 ${p.hipY + 6} ${R(p.hem * 0.35)} ${p.hemY + 1}" stroke="${stroke}" stroke-width=".8" fill="none"/>
        <path d="M ${L(p.waist)} ${p.waistY} l -5 12 M ${L(p.waist)} ${p.waistY} l -1 14" stroke="${stroke}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
    }
    if (p.empire) {
      extras += `<path d="M ${L(p.bust - 0.8)} ${p.waistY - 1} Q 50 ${p.waistY + 3} ${R(p.bust - 0.8)} ${p.waistY - 1}" stroke="${stroke}" stroke-width="1.4" fill="none"/>`;
    }
    if (p.peplum) {
      extras += `<path d="M ${L(p.waist)} ${p.waistY} L ${L(p.waist + 10)} ${p.waistY + 14} Q 50 ${p.waistY + 20} ${R(p.waist + 10)} ${p.waistY + 14} L ${R(p.waist)} ${p.waistY} Z" fill="${dark}" stroke="${stroke}" stroke-width=".6"/>`;
    }
    if (p.belt) {
      const h = p.belt === 'wide' ? 5 : 2.5;
      extras += `<rect x="${L(p.waist + 0.6)}" y="${p.waistY - h / 2}" width="${2 * p.waist + 1.2}" height="${h}" rx="1" fill="${shade(color, -0.4)}"/>`;
    }
    if (p.buttons) {
      for (let y = topY + p.nd; y < p.waistY - 3; y += 7) extras += `<circle cx="50" cy="${y}" r=".9" fill="${stroke}"/>`;
    }

    return `<svg viewBox="0 0 100 160" xmlns="http://www.w3.org/2000/svg" ${extraAttrs}>
      <defs><linearGradient id="${gid}" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient></defs>
      ${sleeves}
      <path d="${d}" fill="${color}" stroke="${stroke}" stroke-width=".7" stroke-linejoin="round"/>
      <path d="${d}" fill="url(#${gid})"/>
      ${extras}
    </svg>`;
  }

  // Схема фигуры по реальным обхватам
  function figure(m, color = '#d9c2b8') {
    const k = 0.17;
    const b = m.bust * k, w = m.waist * k, h = m.hips * k;
    const sh = b + 2;
    const L = x => (50 - x).toFixed(1), R = x => (50 + x).toFixed(1);
    const d = `M ${L(4)} 18 L ${L(sh)} 26 C ${L(b + 1)} 34 ${L(b)} 40 ${L(b)} 44
      C ${L(b)} 54 ${L(w)} 58 ${L(w)} 66 C ${L(w)} 74 ${L(h)} 80 ${L(h)} 90
      C ${L(h)} 104 ${L(h * 0.6)} 128 ${L(h * 0.35)} 150 L ${L(2)} 150 L 50 104 L ${R(2)} 150 L ${R(h * 0.35)} 150
      C ${R(h * 0.6)} 128 ${R(h)} 104 ${R(h)} 90 C ${R(h)} 80 ${R(w)} 74 ${R(w)} 66
      C ${R(w)} 58 ${R(b)} 54 ${R(b)} 44 C ${R(b)} 40 ${R(b + 1)} 34 ${R(sh)} 26 L ${R(4)} 18 Z`;
    const line = (y, half, label) => `<line x1="${L(half)}" x2="${R(half)}" y1="${y}" y2="${y}" stroke="#8a5a5a" stroke-dasharray="1.5 1.5" stroke-width=".5"/>
      <text x="${(50 + half + 3).toFixed(1)}" y="${y + 1.5}" font-size="5" fill="#6b4a4a">${label}</text>`;
    return `<svg viewBox="0 0 120 160" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="9" r="7" fill="${color}"/>
      <path d="${d}" fill="${color}"/>
      ${line(44, b, m.bust)}${line(66, w, m.waist)}${line(90, h, m.hips)}
    </svg>`;
  }

  return { STYLES, svg, figure, shade };
})();
