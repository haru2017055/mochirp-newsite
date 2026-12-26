'use strict';

const server = { cfx: '6mm8pj7', maxPlayers: 50 };
const scenes = [
  ['peak-towers', '巔峰雙塔', '新紀元夜景，月光下的雙子塔與市中心'],
  ['city-event-plaza', '城市廣場', '夜晚廣場上的花拱門與燈串'],
  ['west-fox-coast', '西狐海岸', '棕櫚樹與燈火通明的海岸'],
];
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const pad = (number) => String(number).padStart(2, '0');
const homeTitle = document.title;
const main = $('#main');
const header = $('.header');
const menuButton = $('#menuBtn');
const mobile = matchMedia('(max-width:990px)');
const connect = $('#connect');
const lightbox = $('#lightbox');
const menu = $('#menu');
const pages = $$('.page');
let currentPage = '';
let sceneIndex = 0;

// Navigation uses real links, including the original shared hash URLs.
function stickyHeader() {
  header.classList.toggle('solid', scrollY > 10 || document.body.classList.contains('menu-open'));
}
function setMenu(open, restoreFocus = false) {
  document.body.classList.toggle('menu-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? '關閉導覽' : '開啟導覽');
  main.inert = $('footer').inert = open;
  stickyHeader();
  if (open) (menu.querySelector('[aria-current]') || menu.firstElementChild).focus();
  else if (restoreFocus) menuButton.focus({ preventScroll: true });
}
function navigate(initial = false) {
  const page = pages.find((el) => '#' + el.dataset.page === location.hash) || $('#page-home');
  currentPage = page.dataset.page;
  if (connect.open) connect.close();
  if (lightbox.open) lightbox.close();
  setMenu(false);
  for (const el of pages) el.hidden = el !== page;
  for (const link of menu.querySelectorAll('a')) {
    if (link.hash === '#' + currentPage) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.title =
    currentPage === 'home' ? homeTitle : page.querySelector('h1').textContent + '｜麻糬新紀元 NEW ERA';
  if (currentPage === 'gallery' && !$('#gallery').children.length) renderGallery(1);
  if (location.hash === '#period-plans' || location.hash === '#support-title') {
    $(location.hash).scrollIntoView({ block: 'start' });
  } else {
    window.scrollTo(0, 0);
  }
  if (!initial) main.focus({ preventScroll: true });
  stickyHeader();
  refreshStatus();
}
menuButton.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open'), true));
mobile.addEventListener('change', () => setMenu(false));
window.addEventListener('hashchange', () => navigate());
window.addEventListener('scroll', stickyHeader, { passive: true });
document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[href^="#"]');
  if (link?.hash === '#main') {
    event.preventDefault();
    setMenu(false);
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  } else if (link && link.hash === location.hash) {
    event.preventDefault();
    navigate();
  } else if (document.body.classList.contains('menu-open') && !header.contains(event.target)) {
    setMenu(false, true);
  }
});
document.addEventListener('focusin', (event) => {
  if (document.body.classList.contains('menu-open') && !header.contains(event.target)) setMenu(false);
});

for (const button of $$('[data-scene]')) {
  button.onclick = () => {
    sceneIndex = (sceneIndex + Number(button.dataset.scene) + scenes.length) % scenes.length;
    const [filename, name, description] = scenes[sceneIndex];
    const base = './assets/web/site/' + filename;
    $('.scene source').srcset = base + '-small.webp';
    $('#backdrop').src = base + '.webp';
    $('#backdrop').alt = description;
    $('#locationName').textContent = name;
    $$('.tracks span').forEach((el, i) => el.classList.toggle('current', i === sceneIndex));
  };
}

// Keep the original public status source. A missing reading is not zero players.
let lastRead = 0;
let reading = false;
async function refreshStatus() {
  if (currentPage !== 'home' || document.hidden || reading || Date.now() - lastRead < 60000) return;
  reading = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6500);
  try {
    const source = encodeURIComponent('https://frontend.cfx-services.net/api/servers/single/' + server.cfx);
    const response = await fetch(
      'https://img.shields.io/badge/dynamic/json?url=' +
        source +
        '&query=%24.Data.clients&label=players&cacheSeconds=60',
      {
        signal: controller.signal,
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
      },
    );
    if (!response.ok) throw new Error('Status unavailable');
    const xml = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
    const result = xml
      .querySelector('title')
      ?.textContent.trim()
      .match(/^players:\s*(\d+)$/i);
    if (!result || xml.querySelector('parsererror')) throw new Error('Missing player count');
    $('#players').textContent = String(Number(result[1]));
    $('#state').textContent = '城市開放中';
    $('#dot').classList.add('online');
  } catch {
    $('#players').textContent = '—';
    $('#state').textContent = '暫無資料';
    $('#dot').classList.remove('online');
  } finally {
    clearTimeout(timeout);
    reading = false;
    lastRead = Date.now();
  }
}
document.addEventListener('visibilitychange', refreshStatus);
setInterval(refreshStatus, 15000);

// Copy is optional. A read-only, selectable command remains available on HTTP and mobile.
for (const button of $$('[data-copy]')) {
  const area = button.closest('.copy-area');
  const input = area.querySelector('input');
  const feedback = area.querySelector('.feedback');
  input.onclick = () => input.select();
  button.onclick = async () => {
    button.disabled = true;
    try {
      await navigator.clipboard.writeText(input.value);
      feedback.textContent = '已複製連線指令，請在電腦的 FiveM 按 F8 貼上。';
    } catch {
      input.focus();
      input.select();
      feedback.textContent = '無法自動複製，請手動複製上方指令。';
    } finally {
      button.disabled = false;
    }
  };
}
for (const button of $$('[data-connect]')) {
  button.onclick = () => {
    connect.querySelector('.feedback').textContent = '';
    connect.showModal();
  };
}
for (const dialog of [connect, lightbox]) {
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}

// Album previews use small web images. Only a deliberate open fetches the full-size file.
const total = Number($('#total').textContent);
const perPage = 12;
const pageCount = Math.ceil(total / perPage);
let albumPage = 1;
let albumIndex = 0;
let opener = null;
const pageFor = (number) => Math.floor((total - number) / perPage) + 1;
function renderGallery(page, move = false) {
  albumPage = Math.min(pageCount, Math.max(1, page));
  const first = total - perPage * (albumPage - 1);
  const last = Math.max(1, first - perPage + 1);
  $('#galleryCount').textContent = '第 ' + albumPage + ' / ' + pageCount + ' 頁';
  const fragment = document.createDocumentFragment();
  for (let i = first; i >= last; i--) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.album = String(i);
    const img = new Image();
    img.loading = 'lazy';
    img.decoding = 'async';
    img.src = './assets/web/album/' + pad(i) + '.webp';
    img.alt = '放大城市影像 ' + pad(i);
    button.append(img);
    fragment.append(button);
  }
  $('#gallery').replaceChildren(fragment);
  const pagination = $('#pagination');
  pagination.replaceChildren();
  function addButton(text, label, to, current = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.setAttribute('aria-label', label);
    if (current) button.setAttribute('aria-current', 'page');
    button.disabled = to < 1 || to > pageCount;
    button.onclick = () => renderGallery(to, true);
    pagination.append(button);
  }
  addButton('←', '上一頁', albumPage - 1);
  for (let i = 1; i <= pageCount; i++) addButton(i, '第 ' + i + ' 頁', i, i === albumPage);
  addButton('→', '下一頁', albumPage + 1);
  if (move) {
    $('.gallery-bar').focus({ preventScroll: true });
    $('.gallery-bar').scrollIntoView({ block: 'start' });
  }
}
function showPhoto(number, src, title) {
  albumIndex = number;
  const img = new Image();
  img.id = 'full';
  img.onerror = () => {
    if (!img.isConnected) return;
    $('#imageError').hidden = false;
    img.hidden = true;
  };
  $('#imageHost').replaceChildren(img);
  const isAlbum = number > 0;
  if (isAlbum) {
    src = './assets/album/' + pad(number) + (number <= 4 ? '.jpg' : '.png');
    title = '城市影像　' + pad(total - number + 1) + ' / ' + total;
  }
  if (!lightbox.open) lightbox.showModal();
  $('#imageError').hidden = true;
  img.alt = title;
  img.src = src;
  $('#caption').textContent = title;
  for (const button of $$('[data-photo]')) button.hidden = !isAlbum;
}
function changePhoto(direction) {
  if (albumIndex) showPhoto(((albumIndex - direction - 1 + total) % total) + 1);
}
for (const button of $$('[data-photo]')) button.onclick = () => changePhoto(Number(button.dataset.photo));
document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-album],[data-lightbox-src]');
  if (!el) return;
  opener = el;
  showPhoto(Number(el.dataset.album || 0), el.dataset.lightboxSrc, el.dataset.lightboxTitle);
});
lightbox.addEventListener('close', () => {
  if (lightbox.open) return;
  $('#imageHost').replaceChildren();
  if (currentPage === 'gallery' && albumIndex && pageFor(albumIndex) !== albumPage) {
    renderGallery(pageFor(albumIndex));
    opener = $('#gallery [data-album="' + albumIndex + '"]');
  }
  if (opener && !opener.closest('[hidden]')) opener.focus();
  opener = null;
  albumIndex = 0;
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false, true);
  if (lightbox.open && albumIndex) {
    if (event.key === 'ArrowRight') changePhoto(1);
    if (event.key === 'ArrowLeft') changePhoto(-1);
  }
});
$('#max').textContent = server.maxPlayers;
$('#year').textContent = new Date().getFullYear();
navigate(true);
