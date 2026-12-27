(() => {
  function initKotoSidebar() {
    const existingNav = document.querySelector('nav');
    const logoLink = existingNav?.querySelector('.home-logo') || document.querySelector('.home-logo');
    if (!logoLink) return;

    document.body.classList.add('has-koto-sidebar');
    document.body.dataset.kotoScrolled = 'false';

    const path = location.pathname.split('/').pop() || 'index.html';
    const routes = [
      { href: './index.html', label: 'Home', sub: 'Anshum Lal', file: 'index.html' },
      { href: './work.html', label: 'Work', sub: 'Selected portfolio', file: 'work.html' },
      { href: './about.html', label: 'About', sub: 'Bio & contact', file: 'about.html' },
      { href: './barapez.html', label: 'Barapez', sub: 'Brand identity', file: 'barapez.html' },
      { href: './letter.html', label: 'Juliet Letters', sub: 'Record packaging', file: 'letter.html' },
      { href: './verve.html', label: 'Verve', sub: 'Brand identity', file: 'verve.html' },
      { href: './stamps.html', label: 'Stamps', sub: 'Illustration & print', file: 'stamps.html' }
    ];

    const activeEntry = routes.find(r => r.file === path) || routes[0];

    // 1. Horizontal Top Links (visible before scrolling)
    const inlineLinks = document.createElement('div');
    inlineLinks.className = 'koto-inline-links';
    inlineLinks.innerHTML = `
      <a href="./index.html">Home</a>
      <a href="./work.html">Work</a>
      <a href="./about.html">About</a>
    `;

    // 2. Left Morphing Logo Pill -> Floating Sidebar
    const leftBar = document.createElement('aside');
    leftBar.className = 'koto-left-bar';
    leftBar.dataset.open = 'false';
    leftBar.setAttribute('aria-label', 'Portfolio sidebar navigation');

    const topRow = document.createElement('div');
    topRow.className = 'koto-left-bar__top';
    topRow.appendChild(logoLink);

    const routeSpan = document.createElement('span');
    routeSpan.className = 'koto-left-bar__route';
    routeSpan.textContent = activeEntry.label;

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'koto-left-bar__toggle';
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.setAttribute('aria-label', 'Toggle navigation sidebar');
    toggleBtn.innerHTML = '<span class="koto-indicator"><span class="koto-indicator__dot"></span><span class="koto-indicator__dash"></span></span>';

    topRow.append(routeSpan, toggleBtn);

    const menuWrap = document.createElement('div');
    menuWrap.className = 'koto-left-bar__menu';
    menuWrap.innerHTML = `
      <div class="koto-left-bar__menu-inner">
        <div class="koto-left-bar__list">
          ${routes.map(r => `
            <a class="koto-nav-item" href="${r.href}" ${r.file === path ? 'aria-current="page"' : ''}>
              <span class="koto-nav-item__swap">
                <span class="koto-nav-item__primary">${r.label}</span>
                <span class="koto-nav-item__secondary">${r.sub}</span>
              </span>
              <span class="koto-nav-item__pip"></span>
            </a>
          `).join('')}
        </div>
      </div>
    `;

    leftBar.append(topRow, menuWrap);

    // 3. Right Glassmorphic Featured Work Sidebar
    const projects = {
      barapez: {
        title: 'Barapez',
        cat: '01 · Brand identity',
        href: './barapez.html',
        img: './assets/barapez/barapez_showcase_jpg.webp'
      },
      letter: {
        title: 'The Juliet Letters',
        cat: '02 · Record packaging',
        href: './letter.html',
        img: './assets/letter/letter_preview.webp'
      },
      verve: {
        title: 'Verve',
        cat: '03 · Brand identity',
        href: './verve.html',
        img: './assets/verve/verve_11.webp'
      },
      stamps: {
        title: 'Stamps',
        cat: '04 · Illustration & print',
        href: './stamps.html',
        img: './assets/stamps/stamp_showcase_rino.webp'
      }
    };

    const projToggle = document.createElement('button');
    projToggle.type = 'button';
    projToggle.className = 'koto-projects-toggle';
    projToggle.setAttribute('aria-expanded', 'false');
    projToggle.innerHTML = '<span class="koto-projects-toggle__dot"></span><span>Projects</span>';

    const projSidebar = document.createElement('aside');
    projSidebar.className = 'koto-projects-sidebar';
    projSidebar.dataset.open = 'false';
    projSidebar.setAttribute('aria-label', 'Featured projects sidebar');
    projSidebar.innerHTML = `
      <div class="koto-tabs" role="tablist" aria-label="Featured projects">
        <button class="koto-tab" role="tab" aria-selected="true" data-proj="barapez">Barapez</button>
        <button class="koto-tab" role="tab" aria-selected="false" data-proj="letter">Juliet</button>
        <button class="koto-tab" role="tab" aria-selected="false" data-proj="verve">Verve</button>
        <button class="koto-tab" role="tab" aria-selected="false" data-proj="stamps">Stamps</button>
      </div>
      <div class="koto-project-card">
        <img id="kotoProjImg" src="${projects.barapez.img}" alt="Barapez preview">
        <div class="koto-project-card__scrim"></div>
        <div class="koto-project-card__meta">
          <div>
            <div class="koto-project-card__title" id="kotoProjTitle">${projects.barapez.title}</div>
            <div class="koto-project-card__cat" id="kotoProjCat">${projects.barapez.cat}</div>
          </div>
          <a class="koto-project-card__link" id="kotoProjLink" href="${projects.barapez.href}">Open →</a>
        </div>
      </div>
      <div class="koto-hello-card">
        <div class="koto-hello-card__label">
          Anshum Lal
          <span class="koto-hello-card__sub">Designer &amp; Visual Storyteller</span>
        </div>
        <a class="koto-hello-card__btn" href="./about.html">About →</a>
      </div>
    `;

    // Replace old static nav cleanly while preserving curious-logo SVG
    if (existingNav) existingNav.style.display = 'none';
    document.body.append(inlineLinks, leftBar, projToggle, projSidebar);

    // Interactions: 3 states (1: top inline, 2: scrolled compact pill, 3: hover/click full sidebar)
    let pinnedOpen = false;
    function setLeftOpen(open) {
      leftBar.dataset.open = String(open);
      toggleBtn.setAttribute('aria-expanded', String(open));
    }

    toggleBtn.addEventListener('click', () => {
      pinnedOpen = !pinnedOpen;
      setLeftOpen(pinnedOpen);
    });

    leftBar.addEventListener('mouseenter', () => {
      if (document.body.dataset.kotoScrolled === 'true') setLeftOpen(true);
    });

    leftBar.addEventListener('mouseleave', () => {
      if (!pinnedOpen) setLeftOpen(false);
    });

    function onScroll() {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const scrolled = y > 140;
      document.body.dataset.kotoScrolled = String(scrolled);
      if (!scrolled) {
        pinnedOpen = false;
        setLeftOpen(false);
      } else if (!pinnedOpen && !leftBar.matches(':hover')) {
        setLeftOpen(false);
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('koto:route', e => {
      const file = e.detail?.page || 'index.html';
      const entry = routes.find(r => r.file === file) || routes[0];
      routeSpan.textContent = entry.label;
      pinnedOpen = false;
      setLeftOpen(false);
      onScroll();
    });
    onScroll();

    projToggle.addEventListener('click', () => {
      const next = projSidebar.dataset.open !== 'true';
      projSidebar.dataset.open = String(next);
      projToggle.setAttribute('aria-expanded', String(next));
    });

    projSidebar.querySelectorAll('.koto-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        projSidebar.querySelectorAll('.koto-tab').forEach(t => t.setAttribute('aria-selected', 'false'));
        tab.setAttribute('aria-selected', 'true');
        const p = projects[tab.dataset.proj];
        if (!p) return;
        document.getElementById('kotoProjImg').src = p.img;
        document.getElementById('kotoProjImg').alt = p.title + ' preview';
        document.getElementById('kotoProjTitle').textContent = p.title;
        document.getElementById('kotoProjCat').textContent = p.cat;
        document.getElementById('kotoProjLink').href = p.href;
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initKotoSidebar, { once: true });
  else initKotoSidebar();
})();
