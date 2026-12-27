(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const root = document.documentElement;
  const AR = window.HS_AR;
  const UI = window.HS_UI;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PAGE = (window.HS_PAGES || {})[root.dataset.page] || UI;
  let lang = root.lang === 'ar' ? 'ar' : 'fr';
  try { if (new URLSearchParams(location.search).has('lang')) localStorage.setItem('hs-lang', lang); } catch (_) {}

  // Coordinates and population come from the water network study. The map positions
  // of Agadir Ikchrane and Tagadirt are intentionally exchanged for this visual.
  const DOUARS = [
    { id: 'boutbane', fr: 'Boutbane', ar: 'بوتبان', x: 62376.41, y: 295849.14, p21: 104, p40: 138, dx: 14, dy: 5 },
    { id: 'idaaddi', fr: 'Id Aaddi', ar: 'إد عدي', x: 62268.39, y: 295307.82, p21: 88, p40: 117, dx: 14, dy: 5 },
    { id: 'agadir', fr: 'Agadir Ikchrane', ar: 'أكادير إكشران', x: 61968.68, y: 295155.9, p21: 164, p40: 218, dx: -8, dy: -14 },
    { id: 'tagadirt', fr: 'Tagadirt', ar: 'تكاديرت', x: 61364.07, y: 295223.86, p21: 85, p40: 113, dx: -2, dy: -14 },
    { id: 'idmohamed', fr: 'Id Mohamed Oumbarek', ar: 'إد محمد أومبارك', x: 61661.2, y: 294911.14, p21: 75, p40: 100, dx: -40, dy: 24 },
    { id: 'bouzrou', fr: 'Bouzrou', ar: 'بوزرو', x: 60955.48, y: 295212.63, p21: 124, p40: 165, dx: -8, dy: -15 },
    { id: 'boutsrfine', fr: 'Boutsrfine', ar: 'بوتسرفين', x: 62187.08, y: 294576.35, p21: 212, p40: 281, dx: 16, dy: 5 },
    { id: 'alkasbat', fr: 'Alkasbat', ar: 'القصبة', x: 62009.52, y: 294156.93, p21: 368, p40: 488, dx: 20, dy: 5 },
    { id: 'zaouit', fr: 'Zaouit', ar: 'الزاويت', x: 61621.45, y: 293724.28, p21: 324, p40: 430, dx: 18, dy: 18 },
    { id: 'bougsaa', fr: 'Bougsaa', ar: 'بوكساع', x: 60698.65, y: 293575.09, p21: 128, p40: 170, dx: 2, dy: 26 }
  ];
  const LINKS = [
    ['boutbane', 'idaaddi'], ['idaaddi', 'tagadirt'], ['tagadirt', 'idmohamed'],
    ['tagadirt', 'agadir'], ['agadir', 'bouzrou'], ['idaaddi', 'boutsrfine'],
    ['boutsrfine', 'alkasbat'], ['alkasbat', 'zaouit'], ['zaouit', 'bougsaa']
  ];
  const mapPoint = d => ({ x: 34 + (d.x - 60698.65) * .262, y: 58 + (295849.14 - d.y) * .222 });
  let selected = 'alkasbat';
  let year = 2021;

  function renderMap() {
    const svg = $('#netMap');
    if (!svg) return;
    const positions = Object.fromEntries(DOUARS.map(d => [d.id, mapPoint(d)]));
    const pathFor = ([from, to]) => `M${positions[from].x.toFixed(1)} ${positions[from].y.toFixed(1)}L${positions[to].x.toFixed(1)} ${positions[to].y.toFixed(1)}`;
    const route = LINKS.map(pathFor).join('');
    const start = positions.boutbane;
    const names = DOUARS.map(d => {
      const p = positions[d.id];
      const radius = 6 + Math.sqrt(d.p21) * .55;
      const label = lang === 'ar' ? d.ar : d.fr;
      const anchor = ['bougsaa', 'bouzrou', 'agadir', 'tagadirt', 'idmohamed'].includes(d.id) ? 'middle' : (lang === 'ar' ? 'end' : 'start');
      const labelX = p.x + d.dx + (anchor !== 'middle' ? radius - 4 : 0);
      const labelY = p.y + d.dy + (d.dy > 0 && anchor === 'middle' ? radius - 4 : 0) + (d.dy < 0 ? -radius + 4 : 0);
      return `<g class="node${d.id === selected ? ' is-on' : ''}" data-id="${d.id}" tabindex="0" role="button" aria-label="${label}" aria-pressed="${d.id === selected}"><circle class="halo" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${(radius + 9).toFixed(1)}"/><circle class="dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${radius.toFixed(1)}"/><text x="${labelX.toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="${anchor}" direction="${lang === 'ar' ? 'rtl' : 'ltr'}">${label}</text></g>`;
    }).join('');
    svg.innerHTML = `<path class="pipe" d="${route}"/><path class="pipe-flow" d="${route}"/><g aria-hidden="true"><circle cx="${start.x}" cy="${start.y - 34}" r="5" fill="#a9c6ad"/><path d="M${start.x} ${start.y - 29}V${start.y}" stroke="#a9c6ad" stroke-width="2" stroke-dasharray="3 4"/></g>${names}`;
    $$('.node', svg).forEach(node => {
      const choose = () => setSelected(node.dataset.id);
      node.addEventListener('click', choose);
      node.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(); }
      });
    });
  }

  const population = d => year === 2021 ? d.p21 : d.p40;
  const formatNumber = n => n.toLocaleString(lang === 'ar' ? 'ar-MA' : 'fr-FR').replace(/\u202f/g, ' ');
  function renderDouars() {
    const list = $('#douars');
    if (!list) return;
    const max = Math.max(...DOUARS.map(d => d.p40));
    list.innerHTML = DOUARS.map(d => `<li><button type="button" class="douar${d.id === selected ? ' is-on' : ''}" data-id="${d.id}" aria-pressed="${d.id === selected}"><span>${lang === 'ar' ? d.ar : d.fr}</span><span class="bar" aria-hidden="true"><i style="--v:${(population(d) / max).toFixed(3)}"></i></span><span class="n">${formatNumber(population(d))}</span></button></li>`).join('');
    $('#wTotal').textContent = formatNumber(DOUARS.reduce((sum, d) => sum + population(d), 0));
    $$('.douar', list).forEach(button => button.addEventListener('click', () => setSelected(button.dataset.id)));
  }
  function setSelected(id) {
    selected = id;
    $$('.node').forEach(node => {
      const active = node.dataset.id === id;
      node.classList.toggle('is-on', active);
      node.setAttribute('aria-pressed', String(active));
    });
    $$('.douar').forEach(button => {
      const active = button.dataset.id === id;
      button.classList.toggle('is-on', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }
  $$('.seg').forEach(button => button.addEventListener('click', () => {
    year = Number(button.dataset.year);
    $$('.seg').forEach(item => {
      const active = item === button;
      item.classList.toggle('is-on', active);
      item.setAttribute('aria-pressed', String(active));
    });
    renderDouars();
    setSelected(selected);
  }));

  function applyLanguage(save = false) {
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = PAGE[lang].title;
    $('meta[name="description"]').content = PAGE[lang].description;
    $$('[data-i18n]').forEach(el => {
      if (el.dataset.fr === undefined) el.dataset.fr = el.innerHTML;
      const translation = AR[el.dataset.i18n];
      el.innerHTML = lang === 'ar' && translation ? translation : el.dataset.fr;
    });
    $$('[data-i18n-alt]').forEach(el => {
      if (el.dataset.frAlt === undefined) el.dataset.frAlt = el.alt;
      el.alt = lang === 'ar' ? (AR[el.dataset.i18nAlt] || el.dataset.frAlt) : el.dataset.frAlt;
    });
    $$('[data-i18n-al]').forEach(el => {
      if (el.dataset.frAl === undefined) el.dataset.frAl = el.getAttribute('aria-label');
      el.setAttribute('aria-label', lang === 'ar' ? (AR[el.dataset.i18nAl] || el.dataset.frAl) : el.dataset.frAl);
    });
    const button = $('#langBtn');
    button.textContent = UI[lang].toAr;
    button.lang = UI[lang].toArL;
    button.setAttribute('aria-label', UI[lang].toAr);
    if (save) {
      try { localStorage.setItem('hs-lang', lang); } catch (_) {}
      const next = new URL(location.href);
      next.searchParams.set('lang', lang);
      history.replaceState(null, '', next);
    }
    renderMap();
    renderDouars();
    syncFormTab(false);
  }
  $('#langBtn').addEventListener('click', () => {
    lang = lang === 'ar' ? 'fr' : 'ar';
    applyLanguage(true);
  });

  // Header state is updated once per animation frame while scrolling.
  const nav = $('#nav');
  let scrollQueued = false;
  addEventListener('scroll', () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      nav.classList.toggle('is-solid', scrollY > 36);
      scrollQueued = false;
    });
  }, { passive: true });
  nav.classList.toggle('is-solid', scrollY > 36);

  // Mobile navigation closes on link selection or Escape and returns focus.
  const burger = $('#burger');
  const menu = $('#menu');
  function setMenu(open) {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', lang === 'ar' ? (open ? AR.menuClose : AR.menuOpen) : (open ? 'Fermer le menu' : 'Ouvrir le menu'));
    menu.hidden = !open;
    root.classList.toggle('menu-open', open);
    document.body.classList.toggle('menu-open', open);
    if (open) menu.querySelector('a')?.focus({ preventScroll: true });
    else burger.focus({ preventScroll: true });
  }
  burger.addEventListener('click', () => setMenu(menu.hidden));
  $$('a', menu).forEach(link => link.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.hidden) setMenu(false);
  });

  // Scroll reveals are one-time and stagger only nearby siblings.
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      }
    }), { rootMargin: '0px 0px -6% 0px', threshold: .06 });
    reveals.forEach(el => {
      const peers = [...el.parentElement.children].filter(sibling => sibling.classList.contains('reveal'));
      const index = Math.max(0, peers.indexOf(el));
      el.style.setProperty('--d', `${Math.min(index, 4) * 45}ms`);
      observer.observe(el);
    });
  } else {
    reveals.forEach(el => el.classList.add('in'));
  }

  // The form prepares an email locally; the site does not store submissions.
  const tabs = $$('.tab');
  const pill = $('#tabPill');
  const description = $('#tabDesc');
  let tabKey = 'join';
  function syncFormTab(animate = true) {
    if (!pill) return;
    const index = tabs.findIndex(tab => tab.dataset.k === tabKey);
    const direction = root.dir === 'rtl' ? -1 : 1;
    pill.style.transform = `translateX(${direction * index * 100}%)`;
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.classList.toggle('is-on', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    if (animate && !reduceMotion) {
      description.classList.add('is-swapping');
      setTimeout(() => {
        description.textContent = UI[lang][tabKey];
        description.classList.remove('is-swapping');
      }, 100);
    } else {
      description.textContent = UI[lang][tabKey];
      description.classList.remove('is-swapping');
    }
  }
  tabs.forEach(tab => tab.addEventListener('click', () => {
    tabKey = tab.dataset.k;
    syncFormTab(true);
  }));
  $('#joinForm')?.addEventListener('submit', event => {
    event.preventDefault();
    const name = $('#fName').value.trim();
    const message = $('#fMsg').value.trim();
    const error = $('#fErr');
    error.hidden = Boolean(name);
    if (!name) { $('#fName').focus(); return; }
    const subject = UI[lang][`subject_${tabKey}`];
    const body = `${UI[lang].hello}\n\n${UI[lang].from} ${name},\n\n${message || UI[lang][tabKey]}\n\n${UI[lang].signoff}`;
    location.href = `mailto:ass.horizonsud@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });

  applyLanguage(false);
})();
