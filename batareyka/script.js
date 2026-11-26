// Ссылка на Telegram-бот Евгении. Пока пустая: кнопки открывают лист снизу.
const TG_LINK = '';

(() => {
  const root = document.documentElement;
  const motion = () => root.classList.contains('motion');
  const NB = ' ';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------- живой заряд устройства ---------- */
  const liveText = document.getElementById('liveText');
  const liveBat = document.getElementById('liveBat');
  if (liveText && typeof navigator.getBattery === 'function') {
    const device = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'телефон' : 'ноутбук';
    navigator.getBattery().then((b) => {
      const show = () => {
        // настольный компьютер без батареи отдаёт 100%, заряжается, время 0: оставляем запасную фразу
        if (b.charging && b.level === 1 && b.chargingTime === 0) return;
        const pct = Math.round(b.level * 100);
        liveText.textContent = `Ваш${NB}${device} заряжен на${NB}${pct}%. А${NB}вы?`;
        liveBat.hidden = false;
        liveBat.style.setProperty('--l', String(b.level));
      };
      show();
      b.addEventListener('levelchange', show);
    }).catch(() => {});
  }

  /* ---------- индикатор и небо по прокрутке ---------- */
  const meter = document.querySelector('.meter');
  const meterNum = meter.querySelector('.meter-num b');
  const meterLabel = meter.querySelector('.meter-label');
  const stops = [...document.querySelectorAll('[data-level]')].map((el) => ({
    el, lvl: +el.dataset.level, label: el.dataset.label.replace(/\u00A0/g, ' '),
  }));
  const dawn = document.querySelector('.sky-dawn');
  const morning = document.querySelector('.sky-morning');
  const skyFrom = document.querySelector('.scene .scene-text');
  const skyTo = document.querySelector('.month .wrap');

  let anchors = [];
  let skyA = 0;
  let skyB = 1;
  let shownLabel = '';
  let ticking = false;

  const docTop = (el) => el.getBoundingClientRect().top + window.scrollY;

  function measure() {
    const vh = window.innerHeight;
    anchors = stops.map((s, i) => (i === 0 ? 0 : Math.max(0, docTop(s.el) - vh * 0.55)));
    // небо светлеет, когда тёмный текст сцены уже ушёл вверх, и заканчивает до того, как снизу появится текст месяца
    skyA = docTop(skyFrom) + skyFrom.offsetHeight;
    skyB = docTop(skyTo) - vh;
    if (skyB - skyA < 80) { const mid = (skyA + skyB) / 2; skyA = mid - 40; skyB = mid + 40; }
    update();
  }

  function levelAt(y) {
    let i = 0;
    while (i < anchors.length - 1 && y >= anchors[i + 1]) i++;
    if (!motion() || i === anchors.length - 1) return { v: stops[i].lvl, i };
    const p = clamp((y - anchors[i]) / (anchors[i + 1] - anchors[i]));
    return { v: stops[i].lvl + (stops[i + 1].lvl - stops[i].lvl) * p, i };
  }

  function update() {
    ticking = false;
    const y = window.scrollY;
    const { v, i } = levelAt(y);
    const f = v / 100;
    meter.style.setProperty('--v', f.toFixed(4));
    meter.style.setProperty('--pe', clamp((f - 0.25) / 0.2).toFixed(3));
    meter.style.setProperty('--gr', clamp((f - 0.6) / 0.15).toFixed(3));
    meterNum.textContent = String(Math.round(v));
    const label = stops[i].label;
    if (label !== shownLabel) {
      shownLabel = label;
      if (motion()) {
        meterLabel.classList.add('swap');
        setTimeout(() => { meterLabel.textContent = shownLabel; meterLabel.classList.remove('swap'); }, 180);
      } else {
        meterLabel.textContent = label;
      }
    }

    let t = clamp((y - skyA) / (skyB - skyA));
    if (!motion()) t = t >= 0.5 ? 1 : 0;
    dawn.style.opacity = clamp(t * 2).toFixed(3);
    morning.style.opacity = clamp(t * 2 - 1).toFixed(3);
  }

  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  window.addEventListener('resize', measure);
  if ('ResizeObserver' in window) new ResizeObserver(() => measure()).observe(document.body);
  window.addEventListener('load', measure);
  measure();

  /* ---------- появление блоков (только с движением) ---------- */
  const revealEls = document.querySelectorAll('.rv');
  if (motion() && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* ---------- тест ---------- */
  const QUESTIONS = [
    'Просыпаюсь уже уставшей или уставшим.',
    'К вечеру нет сил даже на приятное.',
    'Раздражают близкие, хотя они ничего не сделали.',
    'Выходные уходят на то, чтобы отлежаться.',
    'Давно не делала или не делал ничего просто для себя.',
    'Говорю «да», когда хочется сказать «нет».',
  ].map((q) => q.replace(/(^|\s)([А-Яа-яЁё]{1,2}|что|для|без|при) /g, `$1$2${NB}`));
  const LEVELS = [5, 20, 50, 80, 100];

  const quiz = document.getElementById('quiz');
  const screens = {};
  quiz.querySelectorAll('.q-screen').forEach((s) => { screens[s.dataset.screen] = s; });
  const qNum = document.getElementById('qNum');
  const qText = document.getElementById('qText');
  const cells = [...quiz.querySelectorAll('.q-cells i')];
  const resNum = document.getElementById('resNum');
  const resFill = document.getElementById('resFill');
  const resCap = document.getElementById('resCap');
  const resItems = [...document.querySelectorAll('#resScale li')];
  let idx = 0;
  let answers = [];

  function showScreen(name) {
    quiz.dataset.state = name;
    Object.entries(screens).forEach(([k, s]) => {
      s.hidden = k !== name;
      s.classList.remove('enter');
    });
    if (motion()) { void screens[name].offsetWidth; screens[name].classList.add('enter'); }
  }

  function renderQuestion() {
    qNum.textContent = String(idx + 1);
    qText.textContent = QUESTIONS[idx];
    cells.forEach((c, n) => {
      c.classList.toggle('done', n < idx);
      c.classList.toggle('now', n === idx);
    });
  }

  function startQuiz() {
    idx = 0; answers = [];
    showScreen('q');
    renderQuestion();
    qText.focus({ preventScroll: true });
  }

  function finish() {
    const avg = answers.reduce((a, b) => a + b, 0) / answers.length;
    const pct = Math.round(avg / 5) * 5;
    const near = LEVELS.reduce((best, l) => (Math.abs(l - pct) < Math.abs(best - pct) ? l : best), LEVELS[0]);
    resNum.textContent = String(pct);
    resFill.style.setProperty('--fill', pct < 35 ? 'var(--red)' : pct < 65 ? 'var(--peach)' : 'var(--green)');
    resFill.style.setProperty('--r', '0');
    resItems.forEach((li) => li.setAttribute('aria-current', String(+li.dataset.l === near)));
    showScreen('result');
    requestAnimationFrame(() => requestAnimationFrame(() => resFill.style.setProperty('--r', String(pct / 100))));
    resCap.focus({ preventScroll: true });
  }

  document.getElementById('qStart').addEventListener('click', startQuiz);
  document.getElementById('qAgain').addEventListener('click', startQuiz);
  quiz.querySelectorAll('.q-a').forEach((btn) => btn.addEventListener('click', () => {
    answers[idx] = +btn.dataset.v;
    idx += 1;
    if (idx < QUESTIONS.length) {
      showScreen('q');
      renderQuestion();
      qText.focus({ preventScroll: true });
    } else {
      finish();
    }
  }));

  /* ---------- запись: Telegram или лист снизу ---------- */
  const sheet = document.getElementById('sheet');
  const sheetOk = document.getElementById('sheetOk');
  let lastFocus = null;
  let hideTimer = 0;

  function openSheet(trigger) {
    lastFocus = trigger;
    clearTimeout(hideTimer);
    sheet.hidden = false;
    root.style.overflow = 'hidden';
    requestAnimationFrame(() => sheet.classList.add('open'));
    history.pushState({ sheet: true }, '');
    sheetOk.focus({ preventScroll: true });
  }

  function hideSheet() {
    if (sheet.hidden) return;
    sheet.classList.remove('open');
    root.style.overflow = '';
    const done = () => { sheet.hidden = true; };
    if (motion()) hideTimer = setTimeout(done, 320); else done();
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }

  function requestClose() {
    if (history.state && history.state.sheet) history.back(); // закроется в popstate
    else hideSheet();
  }

  window.addEventListener('popstate', hideSheet);
  sheet.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', requestClose));
  document.addEventListener('keydown', (e) => {
    if (sheet.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); requestClose(); }
    if (e.key === 'Tab') { e.preventDefault(); sheetOk.focus(); }
  });

  document.querySelectorAll('[data-cta]').forEach((btn) => btn.addEventListener('click', () => {
    if (TG_LINK) window.open(TG_LINK, '_blank', 'noopener');
    else openSheet(btn);
  }));
})();
