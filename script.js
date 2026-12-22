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
  const method = document.querySelector('#contact-method');
  const contact = document.querySelector('#contact');
  const contactTitle = document.querySelector('#contact-title-text');
  const sections = [...form.querySelectorAll('.quote-step')];
  const stepLinks = [...document.querySelectorAll('.quote-steps a')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fields = [...form.querySelectorAll('input, select, textarea')];

  function setStep(id) {
    stepLinks.forEach(link => {
      const current = link.hash === '#' + id;
      link.classList.toggle('is-current', current);
      if (current) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
  }
  function scrollStep(id) {
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({behavior: reducedMotion ? 'instant' : 'smooth', block: 'start'});
    setStep(id);
  }
  function currentStep() {
    const threshold = window.innerHeight * .42;
    const shown = [...sections].reverse().find(el => el.getBoundingClientRect().top <= threshold) || sections[0];
    setStep(shown.id);
  }
  window.addEventListener('scroll', currentStep, {passive: true});
  window.addEventListener('resize', currentStep);
  currentStep();

  function contactMode() {
    const isPhone = method.value === 'Телефон';
    const isEmail = method.value === 'Email';
    contact.type = isPhone ? 'tel' : isEmail ? 'email' : 'text';
    contact.autocomplete = isPhone ? 'tel' : isEmail ? 'email' : 'off';
    contactTitle.textContent = isPhone ? 'Номер телефона' : isEmail ? 'Электронная почта' : 'Контакт для связи';
    contact.placeholder = isPhone ? '+7 (___) ___-__-__' : isEmail ? 'name@example.com' : 'Номер, имя пользователя или ссылка';
    contact.setCustomValidity('');
  }
  function validateField(field) {
    field.setCustomValidity('');
    if (['from','to','cargo','contact'].includes(field.id)) field.value = field.value.trim();
    if (field === contact) {
      const value = contact.value;
      if (value && method.value === 'Телефон' && value.replace(/\D/g, '').length < 7)
        field.setCustomValidity('Введите номер телефона (не менее 7 цифр).');
      else if (value && method.value !== 'Телефон' && method.value !== 'Email' && value.length < 3)
        field.setCustomValidity('Укажите контакт для связи.');
    }
    return field.checkValidity();
  }
  function validate(fieldsToCheck) {
    let invalid = null;
    fieldsToCheck.forEach(field => { if (!validateField(field) && !invalid) invalid = field; });
    if (invalid) {
      const section = invalid.closest('.quote-step');
      if (section) setStep(section.id);
      invalid.focus({preventScroll:true});
      invalid.scrollIntoView({behavior: 'instant', block:'center'});
      invalid.reportValidity();
      return false;
    }
    return true;
  }
  method.addEventListener('change', contactMode);
  contactMode();
  fields.forEach(field => field.addEventListener('input', () => field.setCustomValidity('')));
  stepLinks.forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    scrollStep(link.hash.slice(1));
  }));
  form.querySelectorAll('[data-next]').forEach(button => button.addEventListener('click', () => {
    const step = button.closest('.quote-step');
    if (validate([...step.querySelectorAll('input,select,textarea')])) scrollStep(button.dataset.next);
  }));

  const QUOTE_RECIPIENT = 'pacanpacanskey@gmail.com';
  const QUOTE_ENDPOINT = 'https://formsubmit.co/ajax/' + QUOTE_RECIPIENT;
  const subject = 'ИЛ-77: заявка на перевозку';
  const submitButton = document.querySelector('#submit-quote');
  const sendStatus = document.querySelector('#quote-send-status');
  const unconfirmed = 'Подтверждение не получено. Уточните статус заявки по телефону 8 800 550 92 90.';
  let sending = false;
  let submitted = false;

  // A new edit after a successful submission starts a new request.
  form.addEventListener('input', () => {
    if (sending) return;
    submitted = false;
    submitButton.disabled = false;
    submitButton.textContent = 'Отправить заявку';
    setSendStatus('', '');
  });

  function setSendStatus(message, state) {
    sendStatus.textContent = message;
    sendStatus.dataset.state = state;
    sendStatus.hidden = !message;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || submitted || !validate(fields)) return;
    const data = Object.fromEntries(new FormData(form));
    const get = key => String(data[key] || '').trim();
    const application = {
      'Откуда': get('from'),
      'Куда': get('to'),
      'Предпочтительный маршрут': get('route_mode'),
      'Предложенная стоимость': get('price') ? get('price') + ' руб.' : 'Не указана',
      'Требуемая машина': get('vehicle'),
      'Груз': get('cargo'),
      'Вес, т': get('weight') || 'Не указан',
      'Объём, м³': get('volume') || 'Не указан',
      'Комментарий': get('details') || 'Нет',
      'Способ связи': get('contact_method'),
      'Контакт': get('contact'),
      'Согласие': get('personal_data_consent')
    };
    if (!['https:', 'http:'].includes(location.protocol)) {
      setSendStatus('Для отправки откройте форму на сайте компании.', 'error');
      return;
    }
    if (navigator.onLine === false) {
      setSendStatus('Проверьте подключение к интернету и попробуйте ещё раз.', 'error');
      return;
    }

    sending = true;
    const snapshot = JSON.stringify(data);
    submitButton.disabled = true;
    submitButton.textContent = 'Отправляем заявку…';
    setSendStatus('', 'pending');
    const pendingNote = setTimeout(() => {
      setSendStatus('Можно продолжить просмотр сайта. Повторно отправлять заявку не нужно.', 'pending');
    }, 2500);
    const slowNote = setTimeout(() => {
      setSendStatus('Отправка ещё идёт. Если груз нужно забрать срочно, позвоните нам по номеру 8 800 550 92 90.', 'pending');
    }, 20000);

    try {
      const response = await fetch(QUOTE_ENDPOINT, {
        method: 'POST',
        headers: {'Accept': 'application/json'},
        // A regular form body needs no CORS preflight. Exclude query parameters and fragments.
        body: new URLSearchParams({
          _url: location.origin + location.pathname,
          _subject: subject,
          _template: 'table',
          ...application
        }),
        keepalive: true
      });
      const result = await response.json().catch(() => null);
      const success = result?.success === true || result?.success === 'true';
      const message = String(result?.message || '');
      const activation = /\b(?:activation (?:email|link|message|required)|(?:activate|confirm) (?:your|the|this) (?:form|e-?mail|address)|not (?:yet )?activated|needs? (?:to be )?activat(?:ed|ion)|confirmation (?:email|link))\b/i.test(message);
      if (response.ok && success && !activation) {
        submitted = snapshot === JSON.stringify(Object.fromEntries(new FormData(form)));
        setSendStatus('', 'success');
        dialog.showModal();
      } else if (response.status === 429) {
        setSendStatus('Попробуйте отправить заявку через несколько минут.', 'error');
      } else if (activation || result?.success === false || result?.success === 'false') {
        setSendStatus('Заявка не принята. Попробуйте позже или позвоните нам по номеру 8 800 550 92 90.', 'error');
      } else {
        setSendStatus(unconfirmed, 'error');
      }
    } catch {
      // A lost response does not imply a failed delivery. Never automatically repeat a POST.
      setSendStatus(unconfirmed, 'error');
    } finally {
      clearTimeout(pendingNote);
      clearTimeout(slowNote);
      sending = false;
      submitButton.disabled = submitted;
      submitButton.textContent = submitted ? 'Заявка отправлена' : 'Отправить заявку';
    }
  });
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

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
    overlay.innerHTML = '<div class="flight-position"><img class="flight-aircraft" src="assets/airplane-flight.webp?v=16" alt="" draggable="false"></div>';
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
