// Бот с гайдом. Пока пусто, кнопка гайда открывает лист снизу. Запись идёт прямой ссылкой в index.html.
const GUIDE_LINK = '';

(() => {
  const root = document.documentElement;
  const motion = root.classList.contains('motion');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Кнопки записи и лист снизу ---------- */
  const sheet = $('#sheet');
  const okBtn = $('.sheet__ok', sheet);
  let lastBtn = null;
  let isOpen = false;
  let hideTimer = 0;

  function openSheet(btn) {
    if (isOpen) return;
    isOpen = true;
    lastBtn = btn;
    clearTimeout(hideTimer);
    sheet.hidden = false;
    // кадр, чтобы transition стартовал с закрытого положения
    requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('is-open')));
    history.pushState({ sheet: 1 }, '');
    okBtn.focus({ preventScroll: true });
    document.addEventListener('keydown', onKey);
  }

  function closeSheet(fromPop) {
    if (!isOpen) return;
    isOpen = false;
    sheet.classList.remove('is-open');
    document.removeEventListener('keydown', onKey);
    if (motion) hideTimer = setTimeout(() => { sheet.hidden = true; }, 300);
    else sheet.hidden = true;
    if (lastBtn) lastBtn.focus({ preventScroll: true });
    if (!fromPop && history.state && history.state.sheet) history.back();
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); closeSheet(false); }
    if (e.key === 'Tab') { e.preventDefault(); okBtn.focus(); } // в листе одна кнопка
  }

  $$('[data-close]', sheet).forEach((el) => el.addEventListener('click', () => closeSheet(false)));
  window.addEventListener('popstate', () => { if (isOpen) closeSheet(true); });

  $$('[data-cta]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (GUIDE_LINK) window.open(GUIDE_LINK, '_blank', 'noopener');
      else openSheet(btn);
    });
  });

  /* ---------- Просмотр дипломов ---------- */
  const viewer = $('#viewer');
  const docs = $$('[data-doc]');
  if (viewer && viewer.showModal) {
    const vImg = $('.viewer__img', viewer);
    const vTitle = $('.viewer__title', viewer);
    let cur = 0;

    const show = (i) => {
      cur = (i + docs.length) % docs.length;
      const a = docs[cur];
      vImg.src = a.href;
      vImg.alt = $('img', a).alt;
      vTitle.textContent = $('.doc__title', a).textContent;
    };

    docs.forEach((a, i) => a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      show(i);
      viewer.showModal();
      document.body.classList.add('is-viewing');
      history.pushState({ viewer: 1 }, '');
    }));

    // Esc, крестик и «Назад» закрывают просмотр одинаково
    viewer.addEventListener('close', () => {
      document.body.classList.remove('is-viewing');
      docs[cur].focus({ preventScroll: true });
      if (history.state && history.state.viewer) history.back();
    });
    window.addEventListener('popstate', () => { if (viewer.open) viewer.close(); });
    $('[data-view-close]', viewer).addEventListener('click', () => viewer.close());
    $$('[data-view-step]', viewer).forEach((b) => b.addEventListener('click', () => show(cur + Number(b.dataset.viewStep))));
    viewer.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') show(cur - 1);
      if (e.key === 'ArrowRight') show(cur + 1);
    });
  }

  /* ---------- Табло ---------- */
  const DESTS = ['Своё дело', 'Новая профессия', 'Найм, но другой', 'Партнёрство', 'Пауза и отдых', 'Остаться как есть'];
  const TIMES = [2, 5, 9, 14];
  const WIDTH = 17; // самая длинная строка «Остаться как есть»
  const NB = ' ';
  const GLYPHS = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ';

  const rows = $$('.board__rows .row').map((li) => {
    const dest = $('.row__dest', li);
    dest.textContent = '';
    const cells = [];
    for (let i = 0; i < WIDTH; i++) {
      const c = document.createElement('span');
      c.className = 'cell';
      c.textContent = NB;
      dest.appendChild(c);
      cells.push(c);
    }
    return { li, cells, num: $('.row__num', li), time: $('.row__time', li), text: '', timers: [] };
  });

  function flip(cell) {
    cell.animate(
      [{ transform: 'perspective(160px) rotateX(-88deg)', opacity: 0.35 }, { transform: 'none', opacity: 1 }],
      { duration: 120, easing: 'cubic-bezier(.2,.7,.3,1)' }
    );
  }

  function setRow(row, text, animate) {
    if (row.text === text) return;
    row.text = text;
    row.timers.forEach(clearTimeout);
    row.timers = [];
    const target = text.padEnd(WIDTH, ' ').split('').map((ch) => (ch === ' ' ? NB : ch));
    row.cells.forEach((cell, i) => {
      const ch = target[i];
      if (!animate) { cell.textContent = ch; return; }
      if (cell.textContent === ch) return;
      const steps = ch === NB ? 1 : 2 + (i % 2);
      const start = i * 38;
      for (let s = 0; s <= steps; s++) {
        row.timers.push(setTimeout(() => {
          cell.textContent = s === steps ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
          flip(cell);
        }, start + s * 70));
      }
    });
  }

  function setTime(row, min, animate) {
    if (row.min === min) return;
    row.min = min;
    row.time.innerHTML = `<span class="row__pre">через </span>${min}${NB}мин`;
    if (animate) row.time.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
  }

  let offset = 0;
  let selected = [];

  function render(animate) {
    let list;
    if (selected.length) list = selected.concat(DESTS.filter((d) => !selected.includes(d)));
    else list = DESTS.map((_, i) => DESTS[(offset + i) % DESTS.length]);
    rows.forEach((row, r) => {
      const dest = list[r];
      setRow(row, dest, animate);
      setTime(row, TIMES[r], animate);
      row.num.textContent = String(DESTS.indexOf(dest) + 1);
      row.li.classList.toggle('is-on', selected.includes(dest));
      row.li.classList.toggle('is-off', selected.length > 0 && !selected.includes(dest));
    });
  }

  render(false);

  // Перелистывание: верхний автобус уходит, остальные поднимаются
  let heroVisible = true;
  const hero = $('.hero');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; }).observe(hero);
  }
  if (motion) {
    // первый проход: табло «включается» и набирает строки
    rows.forEach((row) => { row.text = ''; row.cells.forEach((c) => { c.textContent = NB; }); });
    setTimeout(() => render(true), 350);
    setInterval(() => {
      if (selected.length || !heroVisible || document.hidden) return;
      offset = (offset + 1) % DESTS.length;
      render(true);
    }, 4200);
  }

  // Часы на табло
  const clock = $('[data-clock]');
  const tick = () => {
    const d = new Date();
    clock.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };
  tick();
  setInterval(tick, 20000);

  /* ---------- Собери свой маршрут ---------- */
  const status = $('[data-status]');
  const ticket = $('[data-ticket]');
  const ticketV = $('[data-ticket-v]');
  const MAX = 3;

  function setStatus(text) {
    if (status.textContent === text) return;
    status.textContent = text;
    if (motion) status.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
  }

  function updateRoute() {
    const names = selected.join(', ');
    setStatus(selected.length ? `Маршрут строится: ${names}` : 'Отметьте направления ниже');
    ticket.hidden = !selected.length;
    ticketV.textContent = names;
  }

  $$('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const d = chip.dataset.dest.replace(/\u00A0/g, ' '); // типограф ставит неразрывные пробелы
      const on = selected.includes(d);
      if (!on && selected.length >= MAX) {
        setStatus('Не больше трёх направлений: снимите одно');
        return;
      }
      selected = on ? selected.filter((x) => x !== d) : selected.concat(d);
      chip.setAttribute('aria-pressed', String(!on));
      render(motion);
      updateRoute();
    });
  });

  $('[data-go]').addEventListener('click', (e) => {
    e.preventDefault();
    const target = $('#route');
    target.scrollIntoView({ behavior: motion ? 'smooth' : 'auto', block: 'start' });
    $('#route-title').focus({ preventScroll: true });
    history.replaceState(history.state, '', '#route');
  });

  /* ---------- Линия маршрута ---------- */
  const line = $('[data-line]');
  const svg = $('.line__svg', line);
  const base = $('.line__base', svg);
  const run = $('.line__run', svg);
  const stns = $$('[data-stn]', line);
  const dots = stns.map((s) => $('.dot', s));
  let pts = [];
  let total = 0;
  let lut = [];

  function layout() {
    const box = line.getBoundingClientRect();
    if (!box.width) return;
    svg.setAttribute('width', String(Math.ceil(box.width)));
    svg.setAttribute('height', String(Math.ceil(box.height)));
    svg.setAttribute('viewBox', `0 0 ${Math.ceil(box.width)} ${Math.ceil(box.height)}`);
    pts = dots.map((d) => {
      const b = d.getBoundingClientRect();
      return { x: Math.round(b.left + b.width / 2 - box.left), y: Math.round(b.top + b.height / 2 - box.top) };
    });
    // Схема метро: вертикали и переходы под 45° между станциями
    let path = `M${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const dx = b.x - a.x;
      if (Math.abs(dx) < 1) { path += ` V${b.y}`; continue; }
      // переход под 45° прямо перед следующей станцией, ниже текста предыдущей
      const h = Math.abs(dx);
      let endY = b.y - 34;
      let startY = endY - h;
      if (startY < a.y + 20) { const mid = (a.y + b.y) / 2; startY = mid - h / 2; endY = mid + h / 2; }
      path += ` V${startY} L${b.x} ${endY} V${b.y}`;
    }
    base.setAttribute('d', path);
    run.setAttribute('d', path);
    total = run.getTotalLength();
    run.style.strokeDasharray = `${total} ${total}`;
    lut = [];
    for (let l = 0; l <= total; l += 4) lut.push([l, run.getPointAtLength(l).y]);
    lut.push([total, run.getPointAtLength(total).y]);
    update();
  }

  function lengthAtY(y) {
    if (!lut.length) return 0;
    if (y <= lut[0][1]) return 0;
    if (y >= lut[lut.length - 1][1]) return total;
    let lo = 0;
    let hi = lut.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (lut[m][1] < y) lo = m; else hi = m;
    }
    return lut[hi][0];
  }

  function update() {
    if (!motion) {
      run.style.strokeDashoffset = '0';
      stns.forEach((s) => s.classList.add('is-lit'));
      return;
    }
    const box = line.getBoundingClientRect();
    const tipY = window.innerHeight * 0.62 - box.top;
    const len = lengthAtY(tipY);
    run.style.strokeDashoffset = String(total - len);
    stns.forEach((s, i) => s.classList.toggle('is-lit', pts[i] && pts[i].y <= tipY + 1));
  }

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; update(); });
  };

  layout();
  if (motion) window.addEventListener('scroll', onScroll, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(line);
  else window.addEventListener('resize', layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
})();
