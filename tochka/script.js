// Ссылка на Telegram-бот Евгении. Пока пустая, кнопки открывают лист снизу.
const TG_LINK = '';

(function () {
  const root = document.documentElement;
  const motion = () => root.classList.contains('motion');

  /* ---------- таймер в шапке ---------- */
  const timerEl = document.getElementById('timer');
  const t0 = Date.now();
  const pad = (n) => String(n).padStart(2, '0');
  function tick() {
    const s = Math.floor((Date.now() - t0) / 1000);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    timerEl.textContent = h ? h + ':' + pad(m) + ':' + pad(sec) : m + ':' + pad(sec);
  }
  tick();
  setInterval(tick, 1000);

  /* ---------- полоса «дело сдвинулось на N%» и смена шапки ---------- */
  const bar = document.getElementById('bar');
  const fill = document.getElementById('barFill');
  const pct = document.getElementById('pct');
  const day = document.getElementById('day');
  let ticking = false;
  function onScroll() {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    pct.textContent = Math.round(p * 100) + '%';
    bar.classList.toggle('is-light', day.getBoundingClientRect().top <= bar.offsetHeight);
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- карточка «Отложить» ---------- */
  const STEPS = ['завтра', 'в понедельник', 'после выходных', 'со следующего месяца',
    'после праздников', 'с нового года', 'когда будет настроение', 'когда-нибудь'];
  const slot = document.getElementById('slot');
  const countEl = document.getElementById('count');
  const countWord = document.getElementById('countWord');
  const hint = document.getElementById('hint');
  let n = 0;

  function plural(k) {
    const a = k % 10, b = k % 100;
    if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return 'раза';
    return 'раз';
  }

  function setWord(text) {
    const old = slot.querySelector('.card__word:not(.is-out)');
    if (old && old.textContent === text) return;
    const next = document.createElement('span');
    next.className = 'card__word';
    next.textContent = text;
    if (!motion()) { slot.replaceChildren(next); return; }
    next.classList.add('is-in');
    slot.appendChild(next);
    next.getBoundingClientRect();
    next.classList.remove('is-in');
    if (old) {
      old.classList.add('is-out');
      setTimeout(() => old.remove(), 420);
    }
  }

  document.getElementById('snooze').addEventListener('click', () => {
    n += 1;
    setWord(STEPS[Math.min(n, STEPS.length) - 1]);
    countEl.textContent = n;
    countWord.textContent = plural(n);
    if (motion()) {
      countEl.classList.remove('bump');
      void countEl.offsetWidth;
      countEl.classList.add('bump');
    }
    if (n >= 5) hint.hidden = false;
  });

  document.getElementById('start').addEventListener('click', () => {
    const target = document.getElementById('month');
    target.scrollIntoView({ behavior: motion() ? 'smooth' : 'auto', block: 'start' });
    target.focus({ preventScroll: true });
  });

  /* ---------- появление блоков (только с движением) ---------- */
  const items = document.querySelectorAll('[data-reveal]');
  if (motion() && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('in'));
  }

  /* ---------- кнопки записи и лист снизу ---------- */
  const sheet = document.getElementById('sheet');
  const panel = sheet.querySelector('.sheet__panel');
  const ok = document.getElementById('sheetOk');
  let opener = null;
  let pushed = false;

  function openSheet(btn) {
    opener = btn;
    sheet.hidden = false;
    document.body.style.overflow = 'hidden';
    history.pushState({ sheet: true }, '');
    pushed = true;
    ok.focus();
  }

  function closeSheet(fromPop) {
    if (sheet.hidden) return;
    sheet.hidden = true;
    document.body.style.overflow = '';
    if (pushed && !fromPop) { pushed = false; history.back(); }
    pushed = false;
    if (opener) opener.focus();
  }

  document.querySelectorAll('[data-cta]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (TG_LINK) { window.open(TG_LINK, '_blank', 'noopener'); return; }
      openSheet(btn);
    });
  });

  ok.addEventListener('click', () => closeSheet(false));
  sheet.querySelector('[data-close]').addEventListener('click', () => closeSheet(false));
  addEventListener('popstate', () => closeSheet(true));
  document.addEventListener('keydown', (e) => {
    if (sheet.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); closeSheet(false); }
    if (e.key === 'Tab') { e.preventDefault(); ok.focus(); }
  });
  panel.addEventListener('click', (e) => e.stopPropagation());
})();
