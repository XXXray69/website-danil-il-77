'use strict';

// The same script works on every page, including pages without a form.
const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#navigation');
const header = document.querySelector('.header');
function closeMenu() {
  nav.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-label', 'Открыть меню');
}
menu.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    closeMenu();
    menu.focus();
  }
});
document.addEventListener('click', event => {
  if (!nav.contains(event.target) && !menu.contains(event.target)) closeMenu();
});
window.addEventListener('resize', () => { if (window.innerWidth > 950) closeMenu(); });
const updateHeader = () => header.classList.toggle('scrolled', window.scrollY > 12);
window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();
document.querySelector('#year').textContent = new Date().getFullYear();

// Reveal sections once; without JS or with reduced motion all content stays visible.
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if ('IntersectionObserver' in window && !reduced) {
  const elements = [...document.querySelectorAll('.reveal')];
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.06, rootMargin: '0px 0px 12px 0px' });
  elements.forEach(el => {
    if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('visible');
    else observer.observe(el);
  });
  document.documentElement.classList.add('reveal-ready');
}

// Copy with a manual fallback for file:// and browsers without clipboard access.
async function copyText(text, status, field) {
  try {
    if (!navigator.clipboard) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(text);
    status.textContent = 'Скопировано.';
  } catch {
    if (field) {
      field.focus();
      field.select();
      status.textContent = 'Текст выделен. Нажмите Ctrl+C или Cmd+C.';
    } else {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.className = 'copy-fallback';
      status.replaceChildren('Скопируйте текст вручную:', area);
      area.focus();
      area.select();
    }
  }
}
const requisitesButton = document.querySelector('#copy-requisites');
if (requisitesButton) {
  requisitesButton.addEventListener('click', () => {
    const details = 'ООО «Империя Логистики 77»\nИНН 6449095055\nКПП 644901001\n413100, Саратовская область, г. Энгельс, ул. Демократическая, д. 1, оф. 425';
    copyText(details, document.querySelector('#requisites-status'));
  });
}

const form = document.querySelector('#quote-form');
if (form) {
  form.hidden = false;
  const categories = { solid: 'Твердые и сборные грузы', liquid: 'Жидкие и опасные грузы', oversize: 'Негабаритные грузы' };
  const category = new URLSearchParams(location.search).get('cargo');
  if (Object.hasOwn(categories, category)) document.querySelector('#cargo').value = categories[category];

  const dialog = document.querySelector('#quote-dialog');
  const preview = document.querySelector('#quote-preview');
  const status = document.querySelector('#copy-status');
  const phone = document.querySelector('#phone');
  const contact = document.querySelector('#contact');
  const validateContacts = () => {
    const phoneDigits = phone.value.replace(/\D/g, '');
    const hasPhone = phoneDigits.length >= 7;
    const hasOther = contact.value.trim().length >= 3;
    phone.setCustomValidity(phone.value.trim() && !hasPhone ? 'Введите корректный номер (не менее 7 цифр) или оставьте поле пустым и укажите другой контакт.' : '');
    contact.setCustomValidity(!hasPhone && !hasOther ? 'Укажите телефон или другой способ связи.' : '');
  };
  phone.addEventListener('input', validateContacts);
  contact.addEventListener('input', validateContacts);
  form.addEventListener('submit', event => {
    event.preventDefault();
    for (const id of ['from', 'to', 'phone', 'contact']) {
      const field = document.querySelector('#' + id);
      field.value = field.value.trim();
    }
    validateContacts();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const get = key => String(data.get(key) || '').trim();
    const text = [
      'Здравствуйте! Прошу рассчитать стоимость перевозки ИЛ-77.', '',
      'Откуда: ' + get('from'),
      'Куда: ' + get('to'),
      'Пожелание по маршруту: ' + (get('avoid_restrictions') ? 'Объезд платных участков системы «Платон», дорог с весовыми и габаритными ограничениями. Требуется проверка логистом.' : 'Особые пожелания не указаны.'),
      'Желаемая стоимость: ' + (get('price') ? get('price') + ' руб.' : 'Не указана'),
      'Требуемая машина: ' + (get('vehicle') || 'Не указана'),
      'Тип груза: ' + (get('cargo') || 'Не указан'),
      'Описание груза: ' + (get('cargo_description') || 'Не указано'),
      'Вес, т: ' + (get('weight') || 'Не указан'),
      'Объем, м³: ' + (get('volume') || 'Не указан'),
      'Телефон: ' + (get('phone') || 'Не указан'),
      'Другой контакт: ' + (get('contact') || 'Не указан'),
      'Комментарий: ' + (get('details') || 'Нет'),
      'Согласие на обработку персональных данных: ' + get('personal_data_consent')
    ].join('\n');
    preview.value = text;
    document.querySelector('#open-mail').href = 'mailto:info@il-77.ru?subject=' +
      encodeURIComponent('Заявка на перевозку ИЛ-77') + '&body=' + encodeURIComponent(text);
    status.textContent = '';
    dialog.showModal();
  });
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  document.querySelector('#copy-quote').addEventListener('click', () => copyText(preview.value, status, preview));
}

// Cross-fade hero slide images every 10 seconds, with explicit pause and manual selection.
const slider = document.querySelector('#hero-slideshow');
if (slider) {
  const slides = [...slider.querySelectorAll('.hero-slide')];
  const controls = document.querySelector('#hero-slider-controls');
  const dots = [...controls.querySelectorAll('.hero-dot')];
  const toggle = controls.querySelector('.slider-pause');
  let current = 0;
  let timer = null;
  let paused = reduced;
  let focusWithin = false;
  function showSlide(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle('is-active', i === current));
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === current);
      dot.setAttribute('aria-pressed', String(i === current));
    });
  }
  function stopTimer() { if (timer !== null) clearInterval(timer); timer = null; }
  function startTimer() {
    stopTimer();
    if (!paused && !focusWithin && !document.hidden) timer = setInterval(() => showSlide(current + 1), 10000);
  }
  function renderPause() {
    toggle.classList.toggle('is-paused', paused);
    toggle.setAttribute('aria-label', paused ? 'Возобновить автоматическую смену изображений' : 'Приостановить автоматическую смену изображений');
  }
  dots.forEach((dot, index) => dot.addEventListener('click', () => { showSlide(index); startTimer(); }));
  toggle.addEventListener('click', () => {
    paused = !paused;
    renderPause();
    startTimer();
  });
  controls.addEventListener('focusin', () => { focusWithin = true; stopTimer(); });
  controls.addEventListener('focusout', event => {
    if (!controls.contains(event.relatedTarget)) { focusWithin = false; startTimer(); }
  });
  document.addEventListener('visibilitychange', startTimer);
  controls.hidden = false;
  showSlide(0);
  renderPause();
  startTimer();
}

// Short plane flight on normal internal page links. Keep native navigation
// for same-page anchors, external links, new tabs and reduced-motion users.
(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 820;
  let flight = null;
  let fallback = null;
  let navigating = false;

  function clearFlight() {
    clearTimeout(fallback);
    fallback = null;
    if (flight) flight.remove();
    flight = null;
    navigating = false;
  }

  window.addEventListener('pageshow', clearFlight);

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        motion.matches || !(event.target instanceof Element)) return;

    const link = event.target.closest('a[href]');
    if (!link || link.hasAttribute('download') ||
        (link.target && link.target.toLowerCase() !== '_self')) return;

    const href = link.getAttribute('href').trim();
    if (!href || href.startsWith('#')) return;
    const destination = new URL(link.href, location.href);
    if (!['http:', 'https:', 'file:'].includes(destination.protocol) ||
        destination.protocol !== location.protocol ||
        destination.origin !== location.origin ||
        !/\.html$/i.test(destination.pathname) ||
        (destination.pathname === location.pathname &&
         destination.search === location.search)) return;

    event.preventDefault();
    if (navigating) return;
    navigating = true;

    const overlay = document.createElement('div');
    overlay.className = 'page-flight';
    overlay.setAttribute('aria-hidden', 'true');
    // Follow the diagonal with a moderate bank angle on narrow screens.
    const bearing = Math.atan2(-window.innerHeight, window.innerWidth) * 180 / Math.PI;
    const angle = Math.max(-52, Math.min(0, bearing + 12));
    overlay.style.setProperty('--flight-tilt', angle + 'deg');
    overlay.innerHTML = '<div class="flight-position"><img class="flight-aircraft" src="assets/airplane-flight.webp" alt="" draggable="false"></div>';
    flight = overlay;

    let finished = false;
    function openPage() {
      if (finished || flight !== overlay) return;
      finished = true;
      clearTimeout(fallback);
      location.assign(destination.href);
    }
    overlay.querySelector('.flight-position').addEventListener('animationend', openPage, { once: true });
    document.body.append(overlay);
    // Fallback if the animation is disabled or animationend is not delivered.
    fallback = window.setTimeout(openPage, duration + 80);
  });
})();
