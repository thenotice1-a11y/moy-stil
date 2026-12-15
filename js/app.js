// Главная логика приложения: профиль → разбор (цветотип + фигура).
(() => {
  const app = document.getElementById('app');
  const SLOTS = [
    ['front', 'Спереди', 'В полный рост, облегающая одежда'],
    ['side', 'Сбоку', 'В полный рост, руки вдоль тела'],
    ['back', 'Сзади', 'В полный рост'],
    ['face', 'Лицо крупно', 'Без макияжа, дневной свет у окна'],
  ];
  const PARAMS = [
    ['height', 'Рост', 'см'], ['weight', 'Вес', 'кг'],
    ['bust', 'Обхват груди', 'см', 'По самым выступающим точкам'],
    ['waist', 'Обхват талии', 'см', 'По самому узкому месту'],
    ['hips', 'Обхват бёдер', 'см', 'По самым выступающим точкам ягодиц'],
  ];
  const PICKS = [['skin', 'Кожа', 'щека'], ['hair', 'Волосы', 'у корней'], ['eyes', 'Глаза', 'радужка']];

  const state = {
    view: 'profile',
    pickMode: null,
    profile: { photos: {}, params: {}, quiz: {}, picks: {}, pickPos: {}, seasonOverride: '', tryon: {} },
  };

  // ---------- хранение ----------
  let saveTimer;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => DB.set('profile', state.profile).catch(err => toast('Не удалось сохранить: ' + err)), 250);
  }

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3200);
  }

  function readImage(file, max = 1400) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * s);
        c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.88));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Формат не поддерживается. Сохраните фото как JPG или PNG.')); };
      img.src = url;
    });
  }

  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- профиль ----------
  function viewProfile() {
    const p = state.profile;
    const pickSrc = p.photos.face || p.photos.front;
    const pickSlot = p.photos.face ? 'face' : 'front';
    return `
      <section class="intro">
        <h1>Мой профиль</h1>
        <p>Всё хранится только на этом устройстве: фото никуда не отправляются.</p>
      </section>

      <section class="card">
        <h2><span class="num">1</span>Фото</h2>
        <div class="slots">
          ${SLOTS.map(([key, label, hint]) => `
            <div class="slot ${p.photos[key] ? 'filled' : ''}">
              ${p.photos[key]
                ? `<img src="${p.photos[key]}" alt="${label}"><button class="slot-x" data-act="remove-photo" data-slot="${key}" title="Удалить">×</button>`
                : `<button class="slot-add" data-act="upload" data-slot="${key}"><span>+</span></button>`}
              <div class="slot-label"><b>${label}</b><small>${hint}</small></div>
              ${p.photos[key] ? `<button class="link" data-act="upload" data-slot="${key}">заменить</button>` : ''}
            </div>`).join('')}
        </div>
        <input type="file" id="fileInput" accept="image/*" hidden>
      </section>

      <section class="card">
        <h2><span class="num">2</span>Параметры</h2>
        <div class="params">
          ${PARAMS.map(([key, label, unit, hint]) => `
            <label class="field">
              <span>${label}${hint ? `<small>${hint}</small>` : ''}</span>
              <div class="input-unit"><input type="number" inputmode="decimal" min="0" data-param="${key}" value="${esc(p.params[key])}"><em>${unit}</em></div>
            </label>`).join('')}
        </div>
        <p class="hint">Сантиметровую ленту держите ровно и параллельно полу, без натяжения, в белье.</p>
      </section>

      <section class="card">
        <h2><span class="num">3</span>Цвета внешности</h2>
        ${pickSrc ? `
          <p class="hint">Выберите, что отмечаем, и нажмите на это место на фото. Лучше всего подходит крупное фото лица при дневном свете.</p>
          <div class="pick-wrap">
            <div class="pick-img ${state.pickMode ? 'picking' : ''}">
              <img id="pickImg" src="${pickSrc}" alt="">
              ${PICKS.map(([k]) => p.pickPos[k] && p.pickPos[k].slot === pickSlot ? `<span class="pick-dot" style="left:${p.pickPos[k].x}%;top:${p.pickPos[k].y}%;background:${rgb(p.picks[k])}"></span>` : '').join('')}
            </div>
            <div class="pick-tools">
              ${PICKS.map(([k, label, hint]) => `
                <button class="pick-btn ${state.pickMode === k ? 'active' : ''}" data-act="pick-mode" data-mode="${k}">
                  <span class="sw" style="background:${p.picks[k] ? rgb(p.picks[k]) : 'transparent'}"></span>
                  <span><b>${label}</b><small>${p.picks[k] ? 'отмечено' : 'нажмите и отметьте: ' + hint}</small></span>
                </button>`).join('')}
            </div>
          </div>` : `<p class="hint">Сначала добавьте фото лица или фото спереди.</p>`}

        <h3>Тест у лица</h3>
        <p class="hint">Так цветотип определяют стилисты: прикладывают к лицу ткани и сравнивают. Смотрите <b>на лицо, а не на цвет</b>: где кожа ровнее и светится, глаза ярче, меньше заметны тени под глазами и покраснения. Первое впечатление обычно самое верное.
          ${p.photos.face ? '' : '<br><b>Для теста лучше добавить фото лица крупно</b>: при дневном свете, без макияжа и фильтров.'}</p>
        <div class="drape-tests">
          ${ColorType.DRAPES.map((t, i) => `
            <div class="dt">
              <p><span class="dt-num">${i + 1}</span>Где вы выглядите лучше? <small>${t.what}</small></p>
              <div class="dt-pair">
                ${['a', 'b'].map(s => `
                  <button class="dt-opt ${p.quiz[t.key] === s ? 'on' : ''}" data-act="quiz" data-key="${t.key}" data-val="${s}">
                    <div class="drape small" style="--c:${t[s][1]}">${pickSrc ? `<img src="${pickSrc}" alt="">` : '<div class="noface"></div>'}<div class="cape"></div></div>
                    <span>${t[s][0]}</span>
                  </button>`).join('')}
              </div>
              <button class="chip ${p.quiz[t.key] === 'same' ? 'on' : ''}" data-act="quiz" data-key="${t.key}" data-val="same">Не вижу разницы</button>
            </div>`).join('')}
        </div>

        <h3>О вашей внешности</h3>
        <div class="quiz">
          ${ColorType.QUIZ.map(q => `
            <div class="q">
              <p>${q.q}${q.hint ? `<small>${q.hint}</small>` : ''}</p>
              <div class="chips">
                ${q.opts.map(([v, l]) => `<button class="chip ${p.quiz[q.key] === v ? 'on' : ''}" data-act="quiz" data-key="${q.key}" data-val="${v}">${l}</button>`).join('')}
              </div>
            </div>`).join('')}
        </div>
      </section>

      <div class="cta-row">
        <button class="btn primary" data-act="nav" data-view="report">Сделать разбор →</button>
      </div>`;
  }

  // ---------- разбор ----------
  function viewReport() {
    const p = state.profile;
    const body = BodyType.classify(p.params);
    const missing = [];
    if (!body) missing.push('обхваты груди, талии и бёдер');
    const answered = [...ColorType.DRAPES, ...ColorType.QUIZ].filter(q => p.quiz[q.key]).length;
    if (answered < 5) missing.push('хотя бы 5 ответов в тесте цветотипа');
    if (missing.length) {
      return `<section class="intro"><h1>Мой разбор</h1>
        <p>Для разбора не хватает: <b>${missing.join(' и ')}</b>.</p>
        <button class="btn primary" data-act="nav" data-view="profile">← Заполнить профиль</button></section>`;
    }

    const analysis = ColorType.analyze(p);
    const key = p.seasonOverride || analysis.key;
    const c = ColorType.info(key);
    const t = p.tryon;
    if (!t.style || ![...body.good, ...body.avoid].some(g => g.id === t.style)) t.style = body.good[0].id;
    if (!t.color) t.color = c.best[0][1];
    if (t.x == null) Object.assign(t, { x: 50, y: 17, w: 46 });
    const drapeBest = state.drapeBest || c.best[0];
    const drapeAvoid = state.drapeAvoid || c.avoid[0];
    const facePhoto = p.photos.face || p.photos.front;
    const hn = BodyType.heightNote(p.params.height);

    return `
      <section class="intro">
        <h1>Мой разбор</h1>
        <div class="badges">
          <span class="badge">Фигура: <b>${body.name}</b></span>
          <span class="badge">Цветотип: <b>${c.subName}</b></span>
        </div>
      </section>

      <!-- ЦВЕТОТИП -->
      <section class="split">
        <div class="visual">
          <div class="sticky">
            ${facePhoto ? `
              <div class="drapes">
                <figure>
                  <div class="drape" id="drapeBest" style="--c:${drapeBest[1]}"><img src="${facePhoto}" alt=""><div class="cape"></div></div>
                  <figcaption class="ok">✓ <span id="drapeBestName">${drapeBest[0]}</span></figcaption>
                </figure>
                <figure>
                  <div class="drape" id="drapeAvoid" style="--c:${drapeAvoid[1]}"><img src="${facePhoto}" alt=""><div class="cape"></div></div>
                  <figcaption class="no">✕ <span id="drapeAvoidName">${drapeAvoid[0]}</span></figcaption>
                </figure>
              </div>
              <p class="hint center">Нажимайте на цвета, чтобы «приложить» их к лицу. Слева ваши цвета, справа те, что лучше не носить.</p>`
              : `<div class="placeholder">Добавьте фото лица, чтобы увидеть цвета рядом с собой</div>`}
          </div>
        </div>
        <div class="text">
          <span class="eyebrow">Цветотип</span>
          <h2>${c.subName}</h2>
          <p class="lead">${c.desc}</p>
          <p>${c.subNote}</p>
          <details class="why">
            <summary>Почему так? (точность: ${analysis.confidence})</summary>
            <ul>${analysis.reasons.map(r => `<li>${r}</li>`).join('')}</ul>
            <p class="hint">Цветотип по фото без ИИ — приблизительная оценка: свет и камера искажают цвета. Сравните себя в цветах слева и справа: если результат не похож, выберите свой вариант ниже.</p>
            <label class="field inline"><span>Мой цветотип</span>
              <select data-act-change="season">
                <option value="">Автоопределение (${ColorType.SUBS[analysis.key][0]})</option>
                ${Object.entries(ColorType.SUBS).map(([k, [n]]) => `<option value="${k}" ${p.seasonOverride === k ? 'selected' : ''}>${n}</option>`).join('')}
              </select>
            </label>
          </details>

          <h3>Ваши лучшие цвета</h3>
          <div class="swatches">${c.best.map(([n, h]) => swatch(n, h, 'drape-best')).join('')}</div>
          <h3>Базовые цвета для гардероба</h3>
          <div class="swatches">${c.neutrals.map(([n, h]) => swatch(n, h, 'drape-best')).join('')}</div>
          <h3>Лучше не носить у лица</h3>
          <div class="swatches">${c.avoid.map(([n, h]) => swatch(n, h, 'drape-avoid')).join('')}</div>
          <p class="hint">«Не носить» значит не у лица. В брюках, юбках и обуви эти цвета допустимы.</p>

          <div class="facts">
            <div><b>Металлы и украшения</b><p>${c.metals}</p></div>
            <div><b>Принты</b><p>${c.prints}</p></div>
            <div><b>Макияж</b><p>${c.makeup}</p></div>
          </div>
        </div>
      </section>

      <!-- ФИГУРА -->
      <section class="split">
        <div class="visual">
          <div class="sticky">
            ${p.photos.front ? `
              <div class="tryon" id="tryon">
                <img src="${p.photos.front}" alt="" draggable="false">
                <div class="dress-layer" id="dressLayer" style="left:${t.x}%;top:${t.y}%;width:${t.w}%">${Dresses.svg(t.style, t.color)}</div>
              </div>
              <div class="try-controls">
                <p class="try-title" id="tryTitle">${Dresses.STYLES[t.style].name}</p>
                <div class="mini-swatches">${[...c.best, ...c.neutrals].map(([n, h]) => `<button class="mini-sw ${t.color === h ? 'on' : ''}" title="${n}" style="background:${h}" data-act="try-color" data-color="${h}"></button>`).join('')}</div>
                <label class="range"><span>Размер</span><input type="range" min="20" max="90" value="${t.w}" data-act-input="try-size"></label>
                <p class="hint">Перетащите силуэт пальцем или мышкой, чтобы совместить его с плечами. Это схема фасона, а не точная примерка.</p>
              </div>`
              : `<div class="placeholder">Добавьте фото спереди, чтобы примерять фасоны на себя</div>`}
            <div class="figure-card">
              ${Dresses.figure(p.params)}
              <div><b>${body.letter}-силуэт</b><small>схема по вашим обхватам</small></div>
            </div>
          </div>
        </div>
        <div class="text">
          <span class="eyebrow">Тип фигуры</span>
          <h2>${body.name} <span class="letter">${body.letter}</span></h2>
          <p class="lead">${body.summary}</p>
          <p class="hint">${body.explain}</p>
          <div class="chips static">${body.reasons.map(r => `<span class="chip">${r}</span>`).join('')}</div>

          <h3>Ваши сильные стороны</h3>
          <ul class="strengths">${body.strengths.map(s => `<li>${s}</li>`).join('')}</ul>

          <h3>Что можно скорректировать, если хочется</h3>
          <div class="corrections">
            ${body.corrections.map(x => `<div class="corr"><b>${x.issue}</b><p>${x.how}</p></div>`).join('')}
          </div>

          <h3>Фасоны платьев, которые вам идут</h3>
          <p class="hint">Нажмите на фасон, чтобы приложить его к своему фото.</p>
          <div class="dress-grid">
            ${body.good.map((g, i) => dressCard(g, c.best[i % c.best.length][1], t.style, true)).join('')}
          </div>

          <h3>Фасоны, с которыми осторожнее</h3>
          <div class="dress-grid">
            ${body.avoid.map(g => dressCard(g, '#b9b3ae', t.style, false)).join('')}
          </div>

          <div class="facts">
            <div><b>Вырезы</b><p>${body.necklines}</p></div>
            <div><b>Длина</b><p>${body.lengths}</p></div>
            ${hn ? `<div><b>${hn.title}</b><p>${hn.text}</p></div>` : ''}
          </div>
        </div>
      </section>

      <p class="disclaimer">Рекомендации стилистические, а не правила: носите то, в чём вам хорошо.</p>`;
  }

  function swatch(name, hex, act) {
    return `<button class="swatch" data-act="${act}" data-name="${esc(name)}" data-color="${hex}">
      <span style="background:${hex}"></span><small>${name}</small></button>`;
  }

  function dressCard(g, color, active, good) {
    return `<button class="dress-card ${good ? '' : 'bad'} ${active === g.id ? 'active' : ''}" data-act="try-style" data-style="${g.id}">
      <div class="dress-svg">${Dresses.svg(g.id, color)}</div>
      <b>${good ? '' : '✕ '}${Dresses.STYLES[g.id].name}</b>
      <small>${g.why}</small>
    </button>`;
  }

  const rgb = a => a ? `rgb(${a[0]},${a[1]},${a[2]})` : 'transparent';

  // ---------- рендер ----------
  const views = { profile: viewProfile, report: viewReport };
  function render() {
    document.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === state.view));
    const v = views[state.view] || App.views[state.view] || viewProfile;
    app.innerHTML = v();
    if (state.view === 'report') bindDrag();
    if (App.after[state.view]) App.after[state.view]();
  }

  // Текущий цветотип (или null, если тест не пройден) и тип фигуры
  function colorKey() {
    const p = state.profile;
    if (p.seasonOverride) return p.seasonOverride;
    const answered = [...ColorType.DRAPES, ...ColorType.QUIZ].filter(q => p.quiz[q.key]).length;
    return answered >= 5 ? ColorType.analyze(p).key : null;
  }
  const bodyType = () => BodyType.classify(state.profile.params);

  // ---------- события ----------
  let uploadSlot = null;
  document.addEventListener('click', async e => {
    const nav = e.target.closest('[data-nav]');
    if (nav) { state.view = nav.dataset.nav; render(); window.scrollTo(0, 0); return; }

    const el = e.target.closest('[data-act]');
    if (!el) {
      if (e.target.id === 'pickImg' && state.pickMode) pickColor(e);
      return;
    }
    const p = state.profile;
    switch (el.dataset.act) {
      case 'nav':
        state.view = el.dataset.view; render(); window.scrollTo(0, 0); break;
      case 'upload':
        uploadSlot = el.dataset.slot;
        document.getElementById('fileInput').click(); break;
      case 'remove-photo':
        delete p.photos[el.dataset.slot];
        for (const k in p.pickPos) if (p.pickPos[k].slot === el.dataset.slot) { delete p.pickPos[k]; delete p.picks[k]; }
        save(); render(); break;
      case 'pick-mode':
        state.pickMode = state.pickMode === el.dataset.mode ? null : el.dataset.mode; render(); break;
      case 'quiz':
        p.quiz[el.dataset.key] = el.dataset.val; save(); render(); break;
      case 'drape-best':
      case 'drape-avoid': {
        const which = el.dataset.act === 'drape-best' ? 'Best' : 'Avoid';
        state['drape' + which] = [el.dataset.name, el.dataset.color];
        const d = document.getElementById('drape' + which);
        if (d) {
          d.style.setProperty('--c', el.dataset.color);
          document.getElementById('drape' + which + 'Name').textContent = el.dataset.name;
          if (window.innerWidth < 860) d.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        break;
      }
      case 'try-style':
        p.tryon.style = el.dataset.style; save(); updateTryon(true); break;
      case 'try-color':
        p.tryon.color = el.dataset.color; save(); updateTryon(false); break;
      default:
        if (App.actions[el.dataset.act]) App.actions[el.dataset.act](el, e);
    }
  });

  document.addEventListener('change', async e => {
    if (e.target.id === 'fileInput' && e.target.files[0]) {
      try {
        state.profile.photos[uploadSlot] = await readImage(e.target.files[0]);
        save(); render();
      } catch (err) { toast(err.message); }
      e.target.value = '';
    }
    if (e.target.dataset.actChange === 'season') {
      state.profile.seasonOverride = e.target.value;
      state.profile.tryon.color = null;
      state.drapeBest = state.drapeAvoid = null;
      save(); render();
    }
    if (App.onChange) App.onChange(e);
  });

  document.addEventListener('input', e => {
    if (App.onInput) App.onInput(e);
    const k = e.target.dataset.param;
    if (k) { state.profile.params[k] = e.target.value; save(); }
    if (e.target.dataset.actInput === 'try-size') {
      state.profile.tryon.w = +e.target.value;
      document.getElementById('dressLayer').style.width = e.target.value + '%';
      save();
    }
  });

  function updateTryon(scroll) {
    const t = state.profile.tryon;
    const layer = document.getElementById('dressLayer');
    document.querySelectorAll('.dress-card').forEach(c => c.classList.toggle('active', c.dataset.style === t.style));
    document.querySelectorAll('.mini-sw').forEach(c => c.classList.toggle('on', c.dataset.color === t.color));
    if (!layer) return;
    layer.innerHTML = Dresses.svg(t.style, t.color);
    document.getElementById('tryTitle').textContent = Dresses.STYLES[t.style].name;
    if (scroll && window.innerWidth < 860) document.getElementById('tryon').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // Пипетка: среднее по квадрату 9×9 пикселей
  let pickCanvas = null, pickCanvasSrc = null;
  function pickColor(e) {
    const img = e.target;
    const r = img.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    if (pickCanvasSrc !== img.src) {
      pickCanvas = document.createElement('canvas');
      pickCanvas.width = img.naturalWidth; pickCanvas.height = img.naturalHeight;
      pickCanvas.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0);
      pickCanvasSrc = img.src;
    }
    const x = Math.round(fx * img.naturalWidth), y = Math.round(fy * img.naturalHeight);
    const data = pickCanvas.getContext('2d').getImageData(Math.max(0, x - 4), Math.max(0, y - 4), 9, 9).data;
    let R = 0, G = 0, B = 0, n = 0;
    for (let i = 0; i < data.length; i += 4) { R += data[i]; G += data[i + 1]; B += data[i + 2]; n++; }
    const p = state.profile;
    p.picks[state.pickMode] = [R / n, G / n, B / n].map(Math.round);
    p.pickPos[state.pickMode] = { x: +(fx * 100).toFixed(2), y: +(fy * 100).toFixed(2), slot: p.photos.face ? 'face' : 'front' };
    const order = PICKS.map(x => x[0]);
    const next = order.find(k => !p.picks[k]);
    state.pickMode = next || null;
    save(); render();
  }

  // Перетаскивание силуэта по фото
  function bindDrag() {
    makeDraggable(document.getElementById('dressLayer'), document.getElementById('tryon'), state.profile.tryon, save);
  }

  // Перетаскивание слоя по фото; obj хранит x, y (в % от контейнера)
  function makeDraggable(layer, box, obj, onEnd) {
    if (!box || !layer) return;
    let start = null;
    layer.addEventListener('pointerdown', e => {
      e.preventDefault();
      layer.setPointerCapture(e.pointerId);
      start = { px: e.clientX, py: e.clientY, x: obj.x, y: obj.y, r: box.getBoundingClientRect() };
    });
    layer.addEventListener('pointermove', e => {
      if (!start) return;
      obj.x = Math.min(100, Math.max(0, start.x + (e.clientX - start.px) / start.r.width * 100));
      obj.y = Math.min(95, Math.max(-20, start.y + (e.clientY - start.py) / start.r.height * 100));
      layer.style.left = obj.x + '%';
      layer.style.top = obj.y + '%';
    });
    const end = () => { if (start) { start = null; onEnd && onEnd(); } };
    layer.addEventListener('pointerup', end);
    layer.addEventListener('pointercancel', end);
  }

  Object.assign(App, { state, save, render, toast, readImage, esc, colorKey, bodyType, makeDraggable });

  // ---------- старт ----------
  Promise.all([DB.get('profile'), Wardrobe.load().catch(() => [])]).then(([saved]) => {
    if (saved) state.profile = { ...state.profile, ...saved };
    for (const k of ColorType.OBSOLETE) delete state.profile.quiz[k];
    const has = BodyType.classify(state.profile.params);
    if (has && Object.keys(state.profile.quiz).length >= 5) state.view = Wardrobe.all().length ? 'wardrobe' : 'report';
    render();
  }).catch(() => { toast('Хранилище недоступно: данные не сохранятся'); render(); });
})();
