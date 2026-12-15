// Гардероб: хранение вещей, обработка фото, цвета, подбор образов. Без интернета и без ИИ.
const Wardrobe = (() => {
  const CATS = [
    ['top', 'Верх', 'блузы, футболки, свитеры'],
    ['bottom', 'Низ', 'брюки, юбки, джинсы'],
    ['dress', 'Платье', 'платья и комбинезоны'],
    ['outer', 'Верхняя одежда', 'пальто, куртки, жакеты'],
    ['shoes', 'Обувь', ''],
    ['bag', 'Сумка', ''],
    ['acc', 'Аксессуар', 'шарфы, ремни, украшения'],
  ];
  const SEASONS = [['summer', 'Лето'], ['mid', 'Весна / осень'], ['winter', 'Зима']];
  const OCCASIONS = [['casual', 'Повседневно'], ['office', 'Офис'], ['evening', 'Вечер'], ['rest', 'Отдых']];
  const NEAR_FACE = ['top', 'dress', 'outer'];

  const NAMES = [
    ['Белый', '#FFFFFF'], ['Молочный', '#F5F0E6'], ['Бежевый', '#D9C3A5'], ['Песочный', '#C8AD7F'], ['Кэмел', '#C19A6B'],
    ['Коричневый', '#6B4226'], ['Шоколадный', '#4A2C1A'], ['Чёрный', '#111111'], ['Графит', '#3A3D42'], ['Серый', '#8E8E8E'],
    ['Светло-серый', '#C9C9C9'], ['Тёмно-синий', '#1B2A4A'], ['Синий', '#1F4FBF'], ['Деним', '#4F6D9A'], ['Голубой', '#9CC3E6'],
    ['Бирюзовый', '#2EC4B6'], ['Зелёный', '#2E8B57'], ['Хаки', '#7C7A48'], ['Оливковый', '#6B7036'], ['Мятный', '#A8E0C8'],
    ['Жёлтый', '#F4D03F'], ['Горчичный', '#C9A227'], ['Оранжевый', '#F07F2B'], ['Терракота', '#C65D3B'], ['Красный', '#C8102E'],
    ['Бордовый', '#6D1A2A'], ['Розовый', '#F2A7BE'], ['Пудровый', '#E8C5C1'], ['Фуксия', '#D1007A'], ['Лавандовый', '#B9A8D6'],
    ['Фиолетовый', '#6A3D9A'], ['Сиреневый', '#C3A6D8'], ['Персиковый', '#FFB38A'], ['Коралловый', '#FF7F66'],
  ].map(([n, h]) => ({ n, h, lab: ColorType.rgb2lab(hexRgb(h)) }));

  // ---------- хранение: мета списком, картинки отдельными ключами ----------
  let items = [];
  const imgs = {};
  async function load() {
    items = (await DB.get('items')) || [];
    await Promise.all(items.map(async it => { imgs[it.id] = await DB.get('img:' + it.id); }));
    return items;
  }
  const all = () => items;
  const img = id => imgs[id];
  const byId = id => items.find(i => i.id === id);
  async function saveMeta() { await DB.set('items', items); }
  async function add(meta, dataUrl) {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    imgs[id] = dataUrl;
    await DB.set('img:' + id, dataUrl);
    const it = { ...meta, id, createdAt: Date.now() };
    items.unshift(it);
    await saveMeta();
    return it;
  }
  async function update(id, patch) { Object.assign(byId(id), patch); await saveMeta(); }
  async function remove(id) {
    items = items.filter(i => i.id !== id);
    delete imgs[id];
    await DB.del('img:' + id);
    await saveMeta();
  }

  // ---------- цвета ----------
  function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function rgbHex([r, g, b]) { return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1).toUpperCase(); }
  const dE = (a, b) => Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b);
  const chroma = l => Math.hypot(l.a, l.b);
  const hue = l => (Math.atan2(l.b, l.a) * 180 / Math.PI + 360) % 360;

  function nameOf(hex) {
    const lab = ColorType.rgb2lab(hexRgb(hex));
    let best = NAMES[0], d = Infinity;
    for (const c of NAMES) { const x = dE(lab, c.lab); if (x < d) { d = x; best = c; } }
    return best.n;
  }

  function isNeutral(hex) {
    const l = ColorType.rgb2lab(hexRgb(hex)), c = chroma(l), h = hue(l);
    if (c < 14) return true;                                  // белый, серый, чёрный
    if (c < 32 && (l.L < 32)) return true;                    // очень тёмные: т.-синий, шоколад
    if (c < 34 && h > 45 && h < 95) return true;              // бежевый, кэмел, коричневый
    if (c < 36 && h > 250 && h < 300 && l.L < 62) return true; // деним
    return false;
  }

  // Главные цвета вещи: k-средних по непрозрачным пикселям
  async function extractColors(src, hasAlpha) {
    const im = await loadImg(src);
    const S = 90, k = Math.min(S / im.naturalWidth, S / im.naturalHeight, 1);
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(im, 0, 0, c.width, c.height);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    const px = [];
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      if (!hasAlpha && (x < c.width * .2 || x > c.width * .8 || y < c.height * .15 || y > c.height * .85)) continue;
      const o = (y * c.width + x) * 4;
      if (d[o + 3] < 200) continue;
      px.push([d[o], d[o + 1], d[o + 2]]);
    }
    if (!px.length) return [];
    px.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
    const K = 4;
    let cents = Array.from({ length: K }, (_, i) => px[Math.floor((i + .5) / K * px.length)].slice());
    let assign = new Array(px.length).fill(0);
    for (let it = 0; it < 10; it++) {
      const sums = cents.map(() => [0, 0, 0, 0]);
      px.forEach((p, i) => {
        let bi = 0, bd = Infinity;
        cents.forEach((cc, j) => { const dd = (p[0] - cc[0]) ** 2 + (p[1] - cc[1]) ** 2 + (p[2] - cc[2]) ** 2; if (dd < bd) { bd = dd; bi = j; } });
        assign[i] = bi; const s = sums[bi]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++;
      });
      cents = sums.map((s, j) => s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : cents[j]);
    }
    const counts = cents.map((_, j) => assign.filter(a => a === j).length);
    let out = cents.map((cc, j) => ({ hex: rgbHex(cc.map(Math.round)), share: counts[j] / px.length }))
      .filter(x => x.share >= 0.12).sort((a, b) => b.share - a.share);
    // склеиваем почти одинаковые
    const merged = [];
    for (const x of out) {
      const lx = ColorType.rgb2lab(hexRgb(x.hex));
      const same = merged.find(m => dE(ColorType.rgb2lab(hexRgb(m.hex)), lx) < 12);
      if (same) same.share += x.share; else merged.push(x);
    }
    return merged.slice(0, 3).map(x => ({ ...x, name: nameOf(x.hex) }));
  }

  // Подходит ли цвет цветотипу
  function colorVerdict(hex, colorKey) {
    if (!colorKey || !hex) return null;
    const c = ColorType.info(colorKey);
    const lab = ColorType.rgb2lab(hexRgb(hex));
    const near = list => Math.min(...list.map(([, h]) => dE(lab, ColorType.rgb2lab(hexRgb(h)))));
    const good = near([...c.best, ...c.neutrals]), bad = near(c.avoid);
    if (good < 20 && good <= bad) return { v: 'good', text: 'Ваш цвет' };
    if (bad < 18 && bad < good) return { v: 'bad', text: 'Не ваш цвет у лица' };
    return { v: 'ok', text: isNeutral(hex) ? 'Нейтральный' : 'Допустимый' };
  }

  // Общий вердикт вещи: цвет (для вещей у лица) + фасон платья по фигуре
  function verdict(it, colorKey, body) {
    const out = [];
    const main = it.colors && it.colors[0];
    if (main) {
      const cv = colorVerdict(main.hex, colorKey);
      if (cv) {
        if (cv.v === 'bad' && it.cat && !NEAR_FACE.includes(it.cat)) out.push({ v: 'ok', text: 'Не ваш цвет, но далеко от лица: можно' });
        else out.push(cv);
      }
    }
    if (it.cat === 'dress' && it.style && body) {
      if (body.good.some(g => g.id === it.style)) out.push({ v: 'good', text: 'Фасон для вашей фигуры' });
      else if (body.avoid.some(g => g.id === it.style)) out.push({ v: 'bad', text: 'Фасон не лучший для фигуры' });
    }
    return out;
  }

  // ---------- обработка фото ----------
  function loadImg(src) {
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  }

  // crop: доли {x,y,w,h}; removeBg: заливка фона от краёв; tol: чувствительность 5..120
  async function processImage(src, crop, removeBg, tol) {
    const im = await loadImg(src);
    const W = im.naturalWidth, H = im.naturalHeight;
    const sx = crop.x * W, sy = crop.y * H, sw = Math.max(4, crop.w * W), sh = Math.max(4, crop.h * H);
    const k = Math.min(1, 800 / Math.max(sw, sh));
    const c = document.createElement('canvas');
    c.width = Math.round(sw * k); c.height = Math.round(sh * k);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
    const plain = () => c.toDataURL('image/jpeg', 0.9);
    if (!removeBg) return { src: plain(), bgFailed: false };

    const id = ctx.getImageData(0, 0, c.width, c.height);
    const removed = floodRemove(id, tol);
    // Вещь почти исчезла: её цвет совпадает с фоном — оставляем фото как есть
    if (removed > 0.9) return { src: plain(), bgFailed: true };
    ctx.putImageData(id, 0, 0);
    return { src: trim(c).toDataURL('image/png'), bgFailed: false };
  }

  function floodRemove(id, tol) {
    const { data, width: w, height: h } = id;
    const border = [];
    for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) border.push(y * w, y * w + w - 1);
    const ch = k => border.map(i => data[i * 4 + k]).sort((a, b) => a - b)[border.length >> 1];
    const mr = ch(0), mg = ch(1), mb = ch(2);
    const t2 = tol * tol;
    const near = i => { const o = i * 4; const a = data[o] - mr, b = data[o + 1] - mg, c = data[o + 2] - mb; return a * a + b * b + c * c <= t2; };
    const mask = new Uint8Array(w * h), q = new Int32Array(w * h);
    let qh = 0, qt = 0;
    for (const i of border) if (!mask[i] && near(i)) { mask[i] = 1; q[qt++] = i; }
    while (qh < qt) {
      const i = q[qh++], x = i % w;
      const nb = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
      for (const j of nb) if (j >= 0 && j < w * h && !mask[j] && near(j)) { mask[j] = 1; q[qt++] = j; }
    }
    if (qt / (w * h) > 0.9) return qt / (w * h);
    for (let i = 0; i < w * h; i++) {
      if (mask[i]) { data[i * 4 + 3] = 0; continue; }
      const x = i % w;
      const edge = (x > 0 && mask[i - 1]) || (x < w - 1 && mask[i + 1]) || (i >= w && mask[i - w]) || (i < w * h - w && mask[i + w]);
      if (edge) data[i * 4 + 3] = 150;
    }
    return qt / (w * h);
  }

  function trim(c) {
    const ctx = c.getContext('2d');
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      if (d[(y * c.width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) return c;
    const o = document.createElement('canvas');
    o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
    o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    return o;
  }

  // ---------- подбор образов ----------
  function pairScore(h1, h2) {
    if (isNeutral(h1) || isNeutral(h2)) return 1;
    const a = ColorType.rgb2lab(hexRgb(h1)), b = ColorType.rgb2lab(hexRgb(h2));
    let dh = Math.abs(hue(a) - hue(b)); if (dh > 180) dh = 360 - dh;
    if (dh < 30) return 1;        // родственные оттенки
    if (dh < 60) return 0.4;
    if (dh > 140) return 0.2;     // контраст
    return -0.8;                  // спорное сочетание
  }

  function scoreSet(set, colorKey, fixedId) {
    const notes = [];
    const cols = set.map(i => i.colors && i.colors[0] && i.colors[0].hex).filter(Boolean);
    let s = 0, pairs = 0, harm = 0;
    for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) { harm += pairScore(cols[i], cols[j]); pairs++; }
    if (pairs) { s += harm / pairs * 3; if (harm / pairs >= 0.8) notes.push('цвета гармонируют'); }
    const bright = cols.filter(h => !isNeutral(h)).length;
    if (bright > 2) s -= (bright - 2) * 1.5;
    if (bright <= 1 && cols.length >= 2) notes.push(bright ? 'один акцент на спокойной базе' : 'спокойная база');
    let face = 0;
    for (const it of set) {
      if (!NEAR_FACE.includes(it.cat) || !it.colors || !it.colors[0]) continue;
      const v = colorVerdict(it.colors[0].hex, colorKey);
      if (v && v.v === 'good') { s += 1; face++; }
      if (v && v.v === 'bad') { s -= 1.2; notes.push('у лица не ваш цвет'); }
    }
    if (face) notes.push('у лица ваши цвета');
    for (const it of set) if (it.status === 'wish' && it.id !== fixedId) s -= 0.3;
    return { s, notes };
  }

  function hash(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }

  // opts: { season, occasion, withWish, fixedId, colorKey, disliked:Set, seed, limit }
  function suggest(opts) {
    const fixed = opts.fixedId ? byId(opts.fixedId) : null;
    const ok = it => it === fixed || ((opts.withWish || it.status !== 'wish')
      && (!opts.season || !it.seasons || !it.seasons.length || it.seasons.includes(opts.season))
      && (!opts.occasion || !it.occasions || !it.occasions.length || it.occasions.includes(opts.occasion)));
    const pool = c => items.filter(i => i.cat === c && ok(i));
    const P = { top: pool('top'), bottom: pool('bottom'), dress: pool('dress'), outer: pool('outer'), shoes: pool('shoes'), bag: pool('bag') };
    if (fixed && P[fixed.cat] && !P[fixed.cat].includes(fixed)) P[fixed.cat].push(fixed);

    let bases = [...P.dress.map(d => [d])];
    for (const t of P.top) for (const b of P.bottom) bases.push([t, b]);
    if (fixed && ['top', 'bottom', 'dress'].includes(fixed.cat)) bases = bases.filter(b => b.includes(fixed));

    const pickBest = (set, list, required) => {
      if (!list.length) return set;
      if (fixed && list.includes(fixed)) return [...set, fixed];
      let best = null, bs = required ? -Infinity : scoreSet(set, opts.colorKey).s;
      for (const x of list) { const sc = scoreSet([...set, x], opts.colorKey).s; if (sc > bs) { bs = sc; best = x; } }
      return best ? [...set, best] : set;
    };

    const res = [];
    for (const base of bases) {
      let set = base.slice();
      set = pickBest(set, P.shoes, true);
      if (opts.season !== 'summer') set = pickBest(set, P.outer, opts.season === 'winter');
      set = pickBest(set, P.bag, false);
      if (fixed && !set.includes(fixed)) continue;
      const sig = set.map(i => i.id).sort().join('+');
      if (opts.disliked && opts.disliked.has(sig)) continue;
      const { s, notes } = scoreSet(set, opts.colorKey, opts.fixedId);
      res.push({ set, sig, score: s, rank: s + hash(sig + (opts.seed || 0)) * 1.2, notes });
    }
    res.sort((a, b) => b.rank - a.rank);
    const used = {}, out = [];
    for (const r of res) {
      const key = r.set[0].id;
      if ((used[key] || 0) >= 2 && !fixed) continue;
      used[key] = (used[key] || 0) + 1;
      out.push(r);
      if (out.length >= (opts.limit || 6)) break;
    }
    return { list: out, total: res.filter(r => r.score > 0).length };
  }

  return { CATS, SEASONS, OCCASIONS, NEAR_FACE, load, all, img, byId, add, update, remove, extractColors, processImage, verdict, colorVerdict, isNeutral, nameOf, suggest };
})();
