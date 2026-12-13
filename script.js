'use strict';
const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#navigation');
const navLinks = [...nav.querySelectorAll('a')];
function closeMenu() { nav.classList.remove('open'); menu.setAttribute('aria-expanded','false'); menu.setAttribute('aria-label','Открыть меню'); }
menu.addEventListener('click', () => {
  const isOpen = nav.classList.toggle('open');
  menu.setAttribute('aria-expanded', String(isOpen));
  menu.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
});
navLinks.forEach(a => a.addEventListener('click', closeMenu));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); menu.focus(); } });
document.addEventListener('click', e => { if (!nav.contains(e.target) && !menu.contains(e.target)) closeMenu(); });
const sections = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
function updateNav() {
  let current = sections[0];
  for (const section of sections) if (section.getBoundingClientRect().top <= 170) current = section;
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 12) current = sections.at(-1);
  navLinks.forEach(a => {
    const active = a.getAttribute('href') === '#' + current.id;
    a.classList.toggle('active', active);
    if (active) a.setAttribute('aria-current','location'); else a.removeAttribute('aria-current');
  });
}
let scheduled = false;
window.addEventListener('scroll', () => { if (!scheduled) { scheduled = true; requestAnimationFrame(() => { updateNav(); scheduled = false; }); } }, {passive:true});
window.addEventListener('resize', () => { if (window.innerWidth > 700) closeMenu(); updateNav(); });
updateNav();
document.querySelector('#year').textContent = new Date().getFullYear();

const serviceData = {
  solid: {title:'Твердые и сборные грузы', description:'Организуем перевозку твердых и сборных грузов с учетом их характеристики, упаковки и объема.', points:['Уточнение параметров груза и маршрута','Подбор подходящего транспорта','Согласование стоимости и условий перевозки'], option:'Твердые и сборные грузы'},
  liquid: {title:'Жидкие и опасные грузы', description:'Подбираем решение для жидких и опасных грузов с учетом класса опасности и применимых требований к транспортировке.', points:['Уточнение свойств и класса груза','Согласование требований к транспорту и документам','Индивидуальный расчет по маршруту'], option:'Жидкие и опасные грузы'},
  oversize: {title:'Негабаритные грузы', description:'Организуем перевозки крупногабаритных грузов и техники, учитывая фактические габариты и вес.', points:['Уточнение размеров и массы груза','Подбор транспорта и маршрута','Согласование условий и необходимых документов'], option:'Негабаритные грузы'}
};
const serviceDialog = document.querySelector('#service-dialog');
const quoteDialog = document.querySelector('#quote-dialog');
let currentService;
document.querySelectorAll('[data-service]').forEach(button => button.addEventListener('click', () => {
  currentService = serviceData[button.dataset.service];
  if (!currentService) return;
  document.querySelector('#service-title').textContent = currentService.title;
  document.querySelector('#service-description').textContent = currentService.description;
  const list = document.querySelector('#service-points');
  list.replaceChildren(...currentService.points.map(point => { const li = document.createElement('li'); li.textContent = point; return li; }));
  serviceDialog.showModal();
}));
document.querySelector('#service-request').addEventListener('click', () => {
  document.querySelector('#cargo').value = currentService.option;
  serviceDialog.close();
  document.querySelector('#request').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  document.querySelector('#from').focus({preventScroll:true});
});
for (const dialog of [serviceDialog, quoteDialog]) {
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
}
const form = document.querySelector('#quote-form');
const phone = document.querySelector('#phone');
phone.addEventListener('input', () => phone.setCustomValidity(''));
const preview = document.querySelector('#quote-preview');
const copyStatus = document.querySelector('#copy-status');
form.addEventListener('submit', event => {
  event.preventDefault();
  for (const id of ['from','to','phone']) { const input = document.querySelector('#'+id); input.value = input.value.trim(); }
  if (phone.value.replace(/\D/g,'').length < 7) phone.setCustomValidity('Введите номер телефона (не менее 7 цифр).');
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const get = key => String(data.get(key) || '').trim();
  const lines = ['Здравствуйте! Прошу рассчитать стоимость перевозки.', '', 'Откуда: '+get('from'), 'Куда: '+get('to'), 'Тип груза: '+get('cargo'), 'Вес, т: '+(get('weight')||'Не указан'), 'Объем, м³: '+(get('volume')||'Не указан'), 'Телефон: '+get('phone'), 'Комментарий: '+(get('details')||'Нет')];
  const body = lines.join('\n');
  preview.value = body;
  document.querySelector('#open-mail').href = 'mailto:info@il-77.ru?subject='+encodeURIComponent('Запрос расчета перевозки — ИЛ-77')+'&body='+encodeURIComponent(body);
  copyStatus.textContent = '';
  quoteDialog.showModal();
});
document.querySelector('#copy-quote').addEventListener('click', async () => {
  try { if (!navigator.clipboard) throw new Error(); await navigator.clipboard.writeText(preview.value); copyStatus.textContent = 'Текст заявки скопирован.'; }
  catch { preview.focus(); preview.select(); copyStatus.textContent = 'Выделен текст заявки. Скопируйте его вручную (Ctrl+C или Cmd+C).'; }
});
