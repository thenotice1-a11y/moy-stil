// Экраны «Гардероб» и «Образы» + окно добавления / просмотра вещи.
(() => {
  const W = Wardrobe;
  const sheetEl = document.getElementById('sheet');
  const month = new Date().getMonth();
  const ui = {
    tab: 'own', cat: 'all', sheet: null,
    outfit: { season: month >= 5 && month <= 7 ? 'summer' : (month === 11 || month <= 1) ? 'winter' : 'mid', occasion: '', withWish: false, seed: 0 },
  };
  const esc = s => App.esc(s);
  const catLabel = c => (W.CATS.find(x => x[0] === c) || [, ''])[1];
  const autoName = it => [catLabel(it.cat), it.colors && it.colors[0] ? it.colors[0].name.toLowerCase() : ''].filter(Boolean).join(', ');
  const looks = () => (App.state.profile.looks = App.state.profile.looks || { saved: [], disliked: [] });
  const tags = list => list.map(x => `<span class="tag ${x.v}">${x.text}</span>`).join('');
  const verdictOf = it => W.verdict(it, App.colorKey(), App.bodyType());

  // ---------- ГАРДЕРОБ ----------
  App.views.wardrobe = () => {
    const all = W.all();
    const own = all.filter(i => i.status !== 'wish'), wish = all.filter(i => i.status === 'wish');
    const list = ui.tab === 'wish' ? wish : own;
    const counts = {};
    list.forEach(i => { counts[i.cat] = (counts[i.cat] || 0) + 1; });
    if (ui.cat !== 'all' && !counts[ui.cat]) ui.cat = 'all';
    const shown = ui.cat === 'all' ? list : list.filter(i => i.cat === ui.cat);
    return `
      <section class="intro w-head">
        <div><h1>Гардероб</h1><p>${own.length} ${plural(own.length, 'вещь', 'вещи', 'вещей')} · ${wish.length} в вишлисте</p></div>
        <button class="btn primary" data-act="w-add">+ Добавить вещь</button>
      </section>
      ${App.colorKey() ? '' : `<p class="notice">Пройдите тест цветотипа в профиле, чтобы видеть, подходит ли вам цвет каждой вещи.</p>`}
      <div class="seg">
        <button class="${ui.tab === 'own' ? 'on' : ''}" data-act="w-tab" data-tab="own">Мои вещи</button>
        <button class="${ui.tab === 'wish' ? 'on' : ''}" data-act="w-tab" data-tab="wish">Хочу купить</button>
      </div>
      ${list.length ? `<div class="chips filters">
        ${[['all', 'Все'], ...W.CATS].filter(c => c[0] === 'all' || counts[c[0]]).map(([k, l]) =>
          `<button class="chip ${ui.cat === k ? 'on' : ''}" data-act="w-cat" data-cat="${k}">${l}${k === 'all' ? '' : ` <small>${counts[k]}</small>`}</button>`).join('')}
      </div>` : ''}
      ${shown.length ? `<div class="w-grid">${shown.map(card).join('')}</div>` : emptyState()}`;
  };

  function emptyState() {
    return ui.tab === 'wish'
      ? `<div class="empty"><b>Вишлист пуст</b><p>Делайте скрины понравившихся вещей в интернет-магазинах и добавляйте сюда. Приложение покажет, подходит ли вам вещь и с чем из вашего гардероба её носить.</p><button class="btn primary" data-act="w-add">+ Добавить скрин</button></div>`
      : `<div class="empty"><b>Здесь будет ваш гардероб</b><p>Сфотографируйте вещи на ровном светлом фоне: на кровати, на полу или повесив на дверь. Начните с базы: 3–4 верха, 2–3 низа, обувь.</p><button class="btn primary" data-act="w-add">+ Добавить первую вещь</button></div>`;
  }

  function card(it) {
    return `<button class="w-card" data-act="w-open" data-id="${it.id}">
      <div class="w-img"><img src="${W.img(it.id)}" alt="" loading="lazy"></div>
      <div class="w-meta">
        <b>${esc(it.name || autoName(it))}</b>
        <div class="w-dots">${(it.colors || []).map(c => `<i style="background:${c.hex}" title="${c.name}"></i>`).join('')}${it.price ? `<small>${esc(it.price)}</small>` : ''}</div>
        ${tags(verdictOf(it))}
      </div>
    </button>`;
  }

  function plural(n, one, few, many) {
    const m10 = n % 10, m100 = n % 100;
    return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
  }

  // ---------- коллаж образа ----------
  const BOX = {
    outer: { l: 1, t: 2, w: 46, h: 60 }, top: { l: 29, t: 2, w: 42, h: 38 }, dress: { l: 26, t: 2, w: 48, h: 72 },
    bottom: { l: 31, t: 39, w: 38, h: 44 }, shoes: { l: 52, t: 78, w: 34, h: 20 }, bag: { l: 70, t: 42, w: 29, h: 28 }, acc: { l: 2, t: 66, w: 26, h: 22 },
  };
  const ZORDER = ['outer', 'bottom', 'top', 'dress', 'acc', 'bag', 'shoes'];
  function collage(set) {
    const hasOuter = set.some(i => i.cat === 'outer');
    return `<div class="collage">${set.slice().sort((a, b) => ZORDER.indexOf(a.cat) - ZORDER.indexOf(b.cat)).map(it => {
      const b = { ...BOX[it.cat] };
      if (hasOuter && (it.cat === 'top' || it.cat === 'dress' || it.cat === 'bottom')) b.l += 12;
      return `<img src="${W.img(it.id)}" alt="" style="left:${b.l}%;top:${b.t}%;width:${b.w}%;height:${b.h}%">`;
    }).join('')}</div>`;
  }

  function outfitCard(r, saved) {
    return `<div class="o-card">
      ${collage(r.set)}
      <div class="o-meta">
        ${r.notes && r.notes.length ? `<small>${[...new Set(r.notes)].join(' · ')}</small>` : ''}
        <div class="o-btns">
          ${saved
            ? `<button class="chip" data-act="o-unsave" data-sig="${r.sig}">Убрать из сохранённых</button>`
            : `<button class="chip" data-act="o-save" data-sig="${r.sig}">♥ Сохранить</button><button class="chip" data-act="o-dislike" data-sig="${r.sig}">Не моё</button>`}
        </div>
      </div>
    </div>`;
  }

  // ---------- ОБРАЗЫ ----------
  App.views.outfits = () => {
    const o = ui.outfit, L = looks();
    const head = `<section class="intro"><h1>Образы</h1><p>Комплекты из вашего гардероба: ваши цвета у лица и гармоничные сочетания.</p></section>`;
    const own = W.all().filter(i => i.status !== 'wish');
    const has = c => own.some(i => i.cat === c);
    if (!(has('dress') || (has('top') && has('bottom')))) {
      return head + `<div class="empty"><b>Пока не из чего собирать</b><p>Добавьте в гардероб хотя бы один верх и один низ (или платье), а лучше ещё и обувь.</p><button class="btn primary" data-act="nav" data-view="wardrobe">Перейти в гардероб</button></div>`;
    }
    const r = W.suggest({ ...o, colorKey: App.colorKey(), disliked: new Set(L.disliked), limit: 6 });
    const savedSets = L.saved.map(s => ({ sig: s.sig, set: s.ids.map(W.byId) })).filter(s => s.set.every(Boolean));
    return head + `
      <div class="o-controls">
        <div><span class="lbl">Погода</span><div class="chips">${W.SEASONS.map(([k, l]) => `<button class="chip ${o.season === k ? 'on' : ''}" data-act="o-set" data-k="season" data-v="${k}">${l}</button>`).join('')}</div></div>
        <div><span class="lbl">Повод</span><div class="chips">${[['', 'Любой'], ...W.OCCASIONS].map(([k, l]) => `<button class="chip ${o.occasion === k ? 'on' : ''}" data-act="o-set" data-k="occasion" data-v="${k}">${l}</button>`).join('')}</div></div>
        <div class="o-row">
          <label class="switch"><input type="checkbox" data-o="withWish" ${o.withWish ? 'checked' : ''}><span>Добавлять вещи из вишлиста</span></label>
          <button class="btn" data-act="o-more">Другие варианты ↻</button>
        </div>
      </div>
      ${r.list.length ? `<div class="o-grid">${r.list.map(x => outfitCard(x, false)).join('')}</div>`
        : `<div class="empty"><b>Под эти условия ничего не нашлось</b><p>Попробуйте другую погоду или повод, или отметьте у вещей подходящие сезоны.</p></div>`}
      ${savedSets.length ? `<h3 class="section-h">Сохранённые образы</h3><div class="o-grid">${savedSets.map(s => outfitCard(s, true)).join('')}</div>` : ''}`;
  };

  // ---------- ОКНО (sheet) ----------
  function openSheet(s) { ui.sheet = s; renderSheet(); }
  function closeSheet() { ui.sheet = null; renderSheet(); App.render(); }

  function renderSheet() {
    const s = ui.sheet;
    document.body.classList.toggle('noscroll', !!s);
    if (!s) { sheetEl.innerHTML = ''; return; }
    const body = s.mode === 'add' ? sheetAdd(s) : s.mode === 'edit' ? sheetEdit(s) : sheetItem(s);
    sheetEl.innerHTML = `<div class="sheet-bg" data-act="w-close"></div>
      <div class="sheet"><button class="sheet-x" data-act="w-close" aria-label="Закрыть">×</button>${body}</div>`;
    if (s.mode === 'add' && s.src) bindCrop();
    if (s.mode === 'item') bindItemTryon();
  }

  function formHtml(f) {
    const chip = (k, v, l, on) => `<button class="chip ${on ? 'on' : ''}" data-act="w-set" data-k="${k}" data-v="${v}">${l}</button>`;
    return `<div class="w-form">
      <div class="q"><p>Что это?</p><div class="chips">${W.CATS.map(([k, l]) => chip('cat', k, l, f.cat === k)).join('')}</div></div>
      ${f.cat === 'dress' ? `<div class="q"><p>Фасон <small>необязательно: тогда приложение скажет, идёт ли он вашей фигуре</small></p>
        <div class="chips">${Object.entries(Dresses.STYLES).map(([k, st]) => chip('style', k, st.name, f.style === k)).join('')}</div></div>` : ''}
      <div class="q"><p>Сезон <small>можно несколько</small></p><div class="chips">${W.SEASONS.map(([k, l]) => chip('seasons', k, l, f.seasons.includes(k))).join('')}</div></div>
      <div class="q"><p>Куда носить <small>можно несколько</small></p><div class="chips">${W.OCCASIONS.map(([k, l]) => chip('occasions', k, l, f.occasions.includes(k))).join('')}</div></div>
      <div class="q"><p>Статус</p><div class="chips">${chip('status', 'own', 'Есть в гардеробе', f.status !== 'wish')}${chip('status', 'wish', 'Хочу купить', f.status === 'wish')}</div></div>
      <div class="w-fields">
        <label class="field"><span>Название <small>необязательно</small></span><input class="txt" data-w="name" value="${esc(f.name)}" placeholder="${esc(autoName(f)) || 'Например: белая рубашка'}"></label>
        ${f.status === 'wish' ? `
          <label class="field"><span>Ссылка на товар</span><input class="txt" data-w="link" value="${esc(f.link)}" placeholder="https://…" inputmode="url"></label>
          <label class="field"><span>Цена</span><input class="txt" data-w="price" value="${esc(f.price)}" placeholder="например 19 990 ₸"></label>` : ''}
      </div>
    </div>`;
  }

  function colorsHtml(colors, f) {
    if (!colors || !colors.length) return '';
    const fake = { ...f, colors };
    return `<div class="w-colors">${colors.map(c => `<span class="cchip"><i style="background:${c.hex}"></i>${c.name} <small>${Math.round(c.share * 100)}%</small></span>`).join('')}</div>
      <div>${tags(verdictOf(fake))}</div>`;
  }

  function sheetAdd(s) {
    if (!s.src) {
      return `<div class="sheet-pad">
        <h2>Новая вещь</h2>
        <div class="tips">
          <div><b>Своя вещь</b><p>Разложите на ровном однотонном фоне (кровать, пол, дверь), снимайте сверху при дневном свете.</p></div>
          <div><b>Скрин из магазина</b><p>Лучше фото товара на однотонном фоне, без модели. Лишнее обрежете рамкой.</p></div>
        </div>
        <button class="btn primary big" data-act="w-pick">Выбрать фото или скрин</button>
        <input type="file" id="wFile" accept="image/*" hidden>
      </div>`;
    }
    const c = s.crop;
    return `<div class="sheet-pad">
      <h2>Новая вещь</h2>
      <div class="add-grid">
        <div>
          <p class="step"><span class="dt-num">1</span>Обведите вещь рамкой</p>
          <div class="crop-box" id="cropBox">
            <img src="${s.src}" alt="" draggable="false">
            <div class="crop-rect" id="cropRect" style="left:${c.x * 100}%;top:${c.y * 100}%;width:${c.w * 100}%;height:${c.h * 100}%">
              <i class="hd tl" data-h="tl"></i><i class="hd tr" data-h="tr"></i><i class="hd bl" data-h="bl"></i><i class="hd br" data-h="br"></i>
            </div>
          </div>
          <label class="switch"><input type="checkbox" data-w="removeBg" ${s.removeBg ? 'checked' : ''}><span>Убрать фон</span></label>
          ${s.removeBg ? `<label class="range"><span>Сила</span><input type="range" min="8" max="130" value="${s.tol}" data-w="tol"></label>
          <p class="hint">Осталась часть фона — сдвиньте вправо. Пропала часть вещи — влево. Если вещь на модели или фон пёстрый, выключите «Убрать фон» и просто обрежьте рамкой.</p>` : ''}
        </div>
        <div>
          <p class="step"><span class="dt-num">2</span>Результат</p>
          <div class="preview checker" id="wPreview">${s.result ? `<img src="${s.result}" alt="">` : '<span class="hint">Обработка…</span>'}</div>
          <div id="wColors">${colorsHtml(s.colors, s.form)}</div>
        </div>
      </div>
      <p class="step"><span class="dt-num">3</span>Расскажите о вещи</p>
      ${formHtml(s.form)}
      <div class="sheet-actions">
        <button class="btn" data-act="w-close">Отмена</button>
        <button class="btn primary" data-act="w-save" ${s.result ? '' : 'disabled'}>Сохранить</button>
      </div>
    </div>`;
  }

  function sheetEdit(s) {
    return `<div class="sheet-pad">
      <h2>Редактировать</h2>
      <div class="edit-top"><div class="preview checker small"><img src="${W.img(s.id)}" alt=""></div><div>${colorsHtml(s.form.colors, s.form)}</div></div>
      ${formHtml(s.form)}
      <div class="sheet-actions">
        <button class="btn" data-act="w-open" data-id="${s.id}">Отмена</button>
        <button class="btn primary" data-act="w-save-edit">Сохранить</button>
      </div>
    </div>`;
  }

  function defaultFit(cat) {
    return { top: { x: 50, y: 17, w: 42 }, outer: { x: 50, y: 15, w: 55 }, dress: { x: 50, y: 17, w: 46 }, bottom: { x: 50, y: 44, w: 36 },
      shoes: { x: 50, y: 88, w: 30 }, bag: { x: 72, y: 45, w: 22 }, acc: { x: 50, y: 15, w: 30 } }[cat] || { x: 50, y: 20, w: 40 };
  }

  function sheetItem(s) {
    const it = W.byId(s.id);
    if (!it) return '';
    const front = App.state.profile.photos.front;
    const fit = it.fit || defaultFit(it.cat);
    const sug = W.suggest({ fixedId: it.id, colorKey: App.colorKey(), withWish: false, limit: 4 });
    const meta = [
      it.seasons && it.seasons.length ? it.seasons.map(k => W.SEASONS.find(x => x[0] === k)[1]).join(', ') : '',
      it.occasions && it.occasions.length ? it.occasions.map(k => W.OCCASIONS.find(x => x[0] === k)[1]).join(', ') : '',
      it.style ? Dresses.STYLES[it.style].name : '',
    ].filter(Boolean);
    return `<div class="sheet-pad">
      <div class="item-grid">
        <div class="preview checker"><img src="${W.img(it.id)}" alt=""></div>
        <div>
          <span class="eyebrow">${catLabel(it.cat)}${it.status === 'wish' ? ' · вишлист' : ''}</span>
          <h2>${esc(it.name || autoName(it))}</h2>
          <div class="tagrow">${tags(verdictOf(it))}</div>
          <div class="w-colors">${(it.colors || []).map(c => `<span class="cchip"><i style="background:${c.hex}"></i>${c.name}</span>`).join('')}</div>
          ${meta.length ? `<p class="hint">${meta.join(' · ')}</p>` : ''}
          ${it.price ? `<p><b>${esc(it.price)}</b></p>` : ''}
          ${it.link ? `<p><a href="${esc(it.link)}" target="_blank" rel="noopener">Открыть в магазине →</a></p>` : ''}
          <div class="item-btns">
            ${it.status === 'wish' ? `<button class="btn primary" data-act="w-bought" data-id="${it.id}">Купила, в гардероб</button>` : ''}
            <button class="btn" data-act="w-edit" data-id="${it.id}">Редактировать</button>
            <button class="btn danger" data-act="w-del" data-id="${it.id}">Удалить</button>
          </div>
        </div>
      </div>

      <h3 class="section-h">Примерить на себя</h3>
      ${front ? `<div class="item-try">
          <div class="tryon" id="itemTry"><img src="${front}" alt="" draggable="false">
            <div class="dress-layer" id="itemLayer" style="left:${fit.x}%;top:${fit.y}%;width:${fit.w}%"><img src="${W.img(it.id)}" alt="" draggable="false"></div>
          </div>
          <div><label class="range"><span>Размер</span><input type="range" min="10" max="100" value="${fit.w}" data-w="fit-w"></label>
          <p class="hint">Перетащите вещь пальцем на нужное место. Это наложение картинки, чтобы оценить цвет и длину, а не точная примерка по размеру.</p></div>
        </div>`
        : `<p class="hint">Добавьте фото спереди в профиле, чтобы прикладывать вещи к себе.</p>`}

      <h3 class="section-h">С чем носить</h3>
      ${sug.list.length ? `<p>Сочетается с вашим гардеробом в <b>${sug.total}</b> ${plural(sug.total, 'комплекте', 'комплектах', 'комплектах')}. Лучшие:</p>
        <div class="o-grid small">${sug.list.map(r => outfitCard(r, false)).join('')}</div>`
        : `<p class="hint">Пока не с чем сочетать: ${['top', 'bottom', 'dress'].includes(it.cat) ? 'добавьте в гардероб вещи для пары и обувь' : 'добавьте в гардероб верх и низ или платье'}.</p>`}
    </div>`;
  }

  // ---------- рамка обрезки ----------
  function bindCrop() {
    const box = document.getElementById('cropBox'), rect = document.getElementById('cropRect');
    let st = null;
    rect.addEventListener('pointerdown', e => {
      e.preventDefault();
      rect.setPointerCapture(e.pointerId);
      st = { h: e.target.dataset.h || 'move', px: e.clientX, py: e.clientY, c: { ...ui.sheet.crop }, r: box.getBoundingClientRect() };
    });
    rect.addEventListener('pointermove', e => {
      if (!st) return;
      const dx = (e.clientX - st.px) / st.r.width, dy = (e.clientY - st.py) / st.r.height;
      let { x, y, w, h } = st.c;
      const min = 0.08;
      if (st.h === 'move') { x = clamp(x + dx, 0, 1 - w); y = clamp(y + dy, 0, 1 - h); }
      if (st.h.includes('l')) { const nx = clamp(x + dx, 0, x + w - min); w += x - nx; x = nx; }
      if (st.h.includes('r')) w = clamp(w + dx, min, 1 - x);
      if (st.h.includes('t')) { const ny = clamp(y + dy, 0, y + h - min); h += y - ny; y = ny; }
      if (st.h[0] === 'b') h = clamp(h + dy, min, 1 - y);
      ui.sheet.crop = { x, y, w, h };
      Object.assign(rect.style, { left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: h * 100 + '%' });
    });
    const end = () => { if (st) { st = null; reprocess(); } };
    rect.addEventListener('pointerup', end);
    rect.addEventListener('pointercancel', end);
  }
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  let procToken = 0, procTimer;
  function reprocess(delay = 0) {
    clearTimeout(procTimer);
    procTimer = setTimeout(async () => {
      const s = ui.sheet;
      if (!s || !s.src) return;
      const my = ++procToken;
      try {
        const { src: result, bgFailed } = await W.processImage(s.src, s.crop, s.removeBg, s.tol);
        const colors = await W.extractColors(result, s.removeBg && !bgFailed);
        if (my !== procToken || ui.sheet !== s) return;
        s.result = result; s.colors = colors;
        const pv = document.getElementById('wPreview');
        if (pv) pv.innerHTML = `<img src="${result}" alt="">` + (bgFailed
          ? `<p class="bg-warn">Фон слишком похож на вещь, поэтому он не убран. Уменьшите «Силу» или переснимите на контрастном фоне (светлую вещь на тёмном).</p>` : '');
        const wc = document.getElementById('wColors');
        if (wc) wc.innerHTML = colorsHtml(colors, s.form);
        const sv = sheetEl.querySelector('[data-act="w-save"]');
        if (sv) sv.disabled = false;
      } catch (err) { App.toast('Не удалось обработать фото'); }
    }, delay);
  }

  function bindItemTryon() {
    const it = W.byId(ui.sheet.id);
    if (!it) return;
    if (!it.fit) it.fit = defaultFit(it.cat);
    App.makeDraggable(document.getElementById('itemLayer'), document.getElementById('itemTry'), it.fit, () => W.update(it.id, { fit: it.fit }));
  }

  // ---------- действия ----------
  const A = App.actions;
  A['w-add'] = () => openSheet({
    mode: 'add', src: null, crop: { x: 0.02, y: 0.02, w: 0.96, h: 0.96 }, removeBg: true, tol: 45, result: null, colors: [],
    form: { cat: '', style: '', seasons: [], occasions: [], status: ui.tab === 'wish' ? 'wish' : 'own', name: '', link: '', price: '' },
  });
  A['w-pick'] = () => document.getElementById('wFile').click();
  A['w-close'] = () => closeSheet();
  A['w-tab'] = el => { ui.tab = el.dataset.tab; ui.cat = 'all'; App.render(); };
  A['w-cat'] = el => { ui.cat = el.dataset.cat; App.render(); };
  A['w-open'] = el => openSheet({ mode: 'item', id: el.dataset.id });
  A['w-edit'] = el => {
    const it = W.byId(el.dataset.id);
    openSheet({ mode: 'edit', id: it.id, form: { style: '', seasons: [], occasions: [], name: '', link: '', price: '', ...JSON.parse(JSON.stringify(it)) } });
  };
  A['w-set'] = el => {
    const f = ui.sheet.form, k = el.dataset.k, v = el.dataset.v;
    if (k === 'seasons' || k === 'occasions') f[k] = f[k].includes(v) ? f[k].filter(x => x !== v) : [...f[k], v];
    else if (k === 'style') f.style = f.style === v ? '' : v;
    else f[k] = v;
    const y = sheetEl.querySelector('.sheet').scrollTop;
    renderSheet();
    sheetEl.querySelector('.sheet').scrollTop = y;
  };
  A['w-save'] = async () => {
    const s = ui.sheet, f = s.form;
    if (!f.cat) { App.toast('Выберите, что это: верх, низ, платье…'); return; }
    if (!s.result) return;
    await W.add({ cat: f.cat, style: f.cat === 'dress' ? f.style : '', seasons: f.seasons, occasions: f.occasions, status: f.status,
      name: f.name.trim(), link: f.link.trim(), price: f.price.trim(), colors: s.colors }, s.result);
    ui.tab = f.status === 'wish' ? 'wish' : 'own';
    App.state.view = 'wardrobe';
    closeSheet();
    App.toast('Вещь добавлена');
  };
  A['w-save-edit'] = async () => {
    const f = ui.sheet.form;
    await W.update(ui.sheet.id, { cat: f.cat, style: f.cat === 'dress' ? f.style : '', seasons: f.seasons, occasions: f.occasions,
      status: f.status, name: (f.name || '').trim(), link: (f.link || '').trim(), price: (f.price || '').trim() });
    openSheet({ mode: 'item', id: ui.sheet.id });
  };
  A['w-bought'] = async el => {
    await W.update(el.dataset.id, { status: 'own' });
    App.toast('Перенесено в гардероб');
    openSheet({ mode: 'item', id: el.dataset.id });
  };
  A['w-del'] = async el => {
    if (!confirm('Удалить вещь?')) return;
    await W.remove(el.dataset.id);
    closeSheet();
  };
  A['o-set'] = el => { ui.outfit[el.dataset.k] = el.dataset.v; App.render(); };
  A['o-more'] = () => { ui.outfit.seed++; App.render(); };
  A['o-save'] = el => {
    const L = looks(), sig = el.dataset.sig;
    if (!L.saved.some(s => s.sig === sig)) L.saved.unshift({ sig, ids: sig.split('+'), at: Date.now() });
    App.save(); App.toast('Образ сохранён');
    ui.sheet ? renderSheet() : App.render();
  };
  A['o-unsave'] = el => { const L = looks(); L.saved = L.saved.filter(s => s.sig !== el.dataset.sig); App.save(); App.render(); };
  A['o-dislike'] = el => {
    const L = looks();
    if (!L.disliked.includes(el.dataset.sig)) L.disliked.push(el.dataset.sig);
    App.save();
    ui.sheet ? renderSheet() : App.render();
  };

  App.onChange = async e => {
    const t = e.target;
    if (t.id === 'wFile' && t.files[0]) {
      try {
        ui.sheet.src = await App.readImage(t.files[0], 1600);
        renderSheet();
        reprocess();
      } catch (err) { App.toast(err.message); }
      return;
    }
    if (t.dataset.w === 'removeBg') { ui.sheet.removeBg = t.checked; ui.sheet.result = null; renderSheet(); reprocess(); }
    if (t.dataset.o === 'withWish') { ui.outfit.withWish = t.checked; App.render(); }
  };
  App.onInput = e => {
    const t = e.target, k = t.dataset.w;
    if (!k || !ui.sheet) return;
    if (k === 'tol') { ui.sheet.tol = +t.value; reprocess(120); }
    else if (k === 'fit-w') {
      const it = W.byId(ui.sheet.id);
      it.fit.w = +t.value;
      document.getElementById('itemLayer').style.width = t.value + '%';
      clearTimeout(App._fitT); App._fitT = setTimeout(() => W.update(it.id, { fit: it.fit }), 300);
    } else if (['name', 'link', 'price'].includes(k)) ui.sheet.form[k] = t.value;
  };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ui.sheet) closeSheet(); });
})();
