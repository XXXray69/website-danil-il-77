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
window.addEventListener('resize', () => { if (window.innerWidth > 760) closeMenu(); });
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
  const categories = {
    solid: 'Твердые и сборные грузы',
    liquid: 'Жидкие и опасные грузы',
    oversize: 'Негабаритные грузы'
  };
  const category = new URLSearchParams(location.search).get('cargo');
  if (Object.hasOwn(categories, category)) document.querySelector('#cargo').value = categories[category];

  const dialog = document.querySelector('#quote-dialog');
  const preview = document.querySelector('#quote-preview');
  const status = document.querySelector('#copy-status');
  const phone = document.querySelector('#phone');
  // Never send personal information automatically; prepare a draft only.
  phone.addEventListener('input', () => phone.setCustomValidity(''));
  form.addEventListener('submit', event => {
    event.preventDefault();
    for (const id of ['from', 'to', 'phone']) {
      const field = document.querySelector('#' + id);
      field.value = field.value.trim();
    }
    phone.setCustomValidity(phone.value.replace(/\D/g, '').length < 7 ? 'Введите номер телефона (не менее 7 цифр).' : '');
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const get = key => String(data.get(key) || '').trim();
    const text = [
      'Здравствуйте! Прошу рассчитать стоимость перевозки.',
      '',
      'Откуда: ' + get('from'),
      'Куда: ' + get('to'),
      'Тип груза: ' + get('cargo'),
      'Вес, т: ' + (get('weight') || 'Не указан'),
      'Объем, м³: ' + (get('volume') || 'Не указан'),
      'Телефон: ' + get('phone'),
      'Комментарий: ' + (get('details') || 'Нет')
    ].join('\n');
    preview.value = text;
    document.querySelector('#open-mail').href = 'mailto:info@il-77.ru?subject=' +
      encodeURIComponent('Запрос расчета перевозки ИЛ-77') + '&body=' + encodeURIComponent(text);
    status.textContent = '';
    dialog.showModal();
  });
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  document.querySelector('#copy-quote').addEventListener('click', () => copyText(preview.value, status, preview));
}
