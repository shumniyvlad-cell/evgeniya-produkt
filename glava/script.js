// Ссылка на Telegram-бота Евгении. Пока пустая, кнопки открывают лист снизу.
const TG_LINK = '';

(function () {
  const root = document.documentElement;
  const motion = () => root.classList.contains('motion');

  /* ---------- Главы: переворот страницы ---------- */
  document.querySelectorAll('.chapter').forEach((btn) => {
    const front = btn.querySelector('.face--front');
    const back = btn.querySelector('.face--back');
    const sync = () => {
      const open = btn.getAttribute('aria-expanded') === 'true';
      front.setAttribute('aria-hidden', open ? 'true' : 'false');
      back.setAttribute('aria-hidden', open ? 'false' : 'true');
    };
    sync();
    // button сам отдаёт click на Enter и Space
    btn.addEventListener('click', () => {
      btn.setAttribute('aria-expanded', btn.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');
      sync();
    });
  });

  /* ---------- Кнопки записи и лист снизу ---------- */
  const sheet = document.getElementById('sheet');
  const panel = sheet.querySelector('.sheet__panel');
  const okBtn = sheet.querySelector('.sheet__ok');
  let opener = null;
  let pushed = false;
  let closeTimer = 0;

  function openSheet(from) {
    opener = from;
    clearTimeout(closeTimer);
    sheet.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('is-open')));
    document.body.style.overflow = 'hidden';
    try { history.pushState({ glavaSheet: true }, ''); pushed = true; } catch (e) { pushed = false; }
    okBtn.focus({ preventScroll: true });
  }

  function finishClose() {
    sheet.classList.remove('is-open');
    document.body.style.overflow = '';
    const done = () => { sheet.hidden = true; };
    if (motion()) closeTimer = setTimeout(done, 320); else done();
    if (opener) opener.focus({ preventScroll: true });
    opener = null;
  }

  // закрытие руками: шаг назад по истории, сам лист закроет popstate
  function requestClose() {
    if (sheet.hidden || opener === null) return;
    if (pushed) { pushed = false; history.back(); } else finishClose();
  }

  window.addEventListener('popstate', () => {
    if (!sheet.hidden && opener !== null) { pushed = false; finishClose(); }
  });

  sheet.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) requestClose();
  });

  document.addEventListener('keydown', (e) => {
    if (sheet.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); requestClose(); }
    if (e.key === 'Tab') { e.preventDefault(); okBtn.focus(); } // в листе одна кнопка
  });

  document.querySelectorAll('[data-cta]').forEach((a) => {
    if (TG_LINK) {
      a.href = TG_LINK;
      a.target = '_blank';
      a.rel = 'noopener';
      return;
    }
    a.addEventListener('click', (e) => { e.preventDefault(); openSheet(a); });
  });

  /* ---------- Появление блоков ---------- */
  const reveals = document.querySelectorAll('.reveal');
  if (!motion() || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach((el) => io.observe(el));
  }
})();
