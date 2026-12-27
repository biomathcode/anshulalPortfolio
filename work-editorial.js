(() => {
  let mediaIo = null;
  let slideTimer = null;

  const portfolioProjects = [
    {
      id: 'musashi',
      num: '01',
      name: 'Musashi',
      category: 'Packaging Design & Identity',
      summary: '[Placeholder: Add Musashi project narrative — packaging system, label architecture, and tactile print craft.]',
      href: './index.html#musashi',
      images: [
        { src: './assets/musashi/musashi_showcase_large.webp', title: 'Musashi Showcase', span: 'sa-span-4 sa-card--wide' },
        { src: './assets/musashi/musashi_showcase.webp', title: 'System Overview', span: 'sa-span-2' },
        { src: './assets/musashi/musashi_preview_large.webp', title: 'Packaging Study', span: 'sa-span-2' },
        { src: './assets/musashi/musashi_rolling.webp', title: 'Rolling Packaging', span: 'sa-span-2' },
        { src: './assets/musashi/musashi_rolling_1.webp', title: 'Tactile Detail', span: 'sa-span-2' },
        { src: './assets/musashi/musashi_11.webp', title: 'Label System 01', span: 'sa-span-1' },
        { src: './assets/musashi/musashi_12.webp', title: 'Label System 02', span: 'sa-span-1' },
        { src: './assets/musashi/musashi_13.webp', title: 'Label System 03', span: 'sa-span-1' },
        { src: './assets/musashi/musashi_14.webp', title: 'Label System 04', span: 'sa-span-1' },
        { src: './assets/musashi/musashi_9.webp', title: 'Print Finish', span: 'sa-span-2' },
        { src: './assets/musashi/musashi_instance.webp', title: 'In-situ Application', span: 'sa-span-2' }
      ]
    },
    {
      id: 'verve',
      num: '02',
      name: 'Verve',
      category: 'Brand Identity & Digital',
      summary: '[Placeholder: Add Verve project narrative — bold identity system, outdoor campaign, and web flagship.]',
      href: './verve.html',
      images: [
        { src: './assets/verve/verve_large_preview.webp', title: 'Verve Overview', span: 'sa-span-4 sa-card--wide' },
        { src: './assets/verve/verve_showcase_billpord.webp', title: 'Outdoor Billboard', span: 'sa-span-2' },
        { src: './assets/verve/verve_desktop_showcase.webp', title: 'Web Experience', span: 'sa-span-2' },
        { src: './assets/verve/verve_logo_showcase_large.webp', title: 'Wordmark & Grid', span: 'sa-span-2' },
        { src: './assets/verve/verve_pens_showcase.webp', title: 'Stationery System', span: 'sa-span-2' },
        { src: './assets/verve/verve_5.webp', title: 'Campaign 01', span: 'sa-span-1 sa-card--tall' },
        { src: './assets/verve/verve_6.webp', title: 'Campaign 02', span: 'sa-span-1 sa-card--tall' },
        { src: './assets/verve/verve_7.webp', title: 'Campaign 03', span: 'sa-span-1 sa-card--tall' },
        { src: './assets/verve/verve_8.webp', title: 'Campaign 04', span: 'sa-span-1 sa-card--tall' },
        { src: './assets/verve/verve_11.webp', title: 'Editorial 01', span: 'sa-span-2' },
        { src: './assets/verve/verve_12.webp', title: 'Editorial 02', span: 'sa-span-2' },
        { src: './assets/verve/verve_13.webp', title: 'Editorial 03', span: 'sa-span-2' },
        { src: './assets/verve/verve_14_jpg.webp', title: 'Editorial 04', span: 'sa-span-2' }
      ]
    },
    {
      id: 'stamps',
      num: '03',
      name: 'Stamps',
      category: 'Illustration & Print Series',
      summary: '[Placeholder: Add Stamps project narrative — illustrated postage series, apparel prints, and paper textures.]',
      href: './stamps.html',
      images: [
        { src: './assets/stamps/stamp_showcase_rino.webp', title: 'Rhino Stamp Showcase', span: 'sa-span-4 sa-card--wide' },
        { src: './assets/stamps/stamp_shirt_showcase.webp', title: 'Apparel Print', span: 'sa-span-2' },
        { src: './assets/stamps/stamp_showcase_1.webp', title: 'Series Sheet', span: 'sa-span-2' },
        { src: './assets/stamps/stamp_peacock.webp', title: 'Peacock Stamp', span: 'sa-span-1 sa-card--tall' },
        { src: './assets/stamps/stamp0.webp', title: 'Stamp 00', span: 'sa-span-1 sa-card--tall' },
        { src: './assets/stamps/stamp1.webp', title: 'Stamp 01', span: 'sa-span-1 sa-card--tall' },
        { src: './assets/stamps/stamp2.webp', title: 'Stamp 02', span: 'sa-span-1 sa-card--tall' },
        { src: './assets/stamps/stamp3.webp', title: 'Stamp 03', span: 'sa-span-1 sa-card--tall' },
        { src: './assets/stamps/stamp4.webp', title: 'Stamp 04', span: 'sa-span-1 sa-card--tall' },
        { src: './assets/stamps/stamp5.webp', title: 'Stamp 05', span: 'sa-span-1 sa-card--tall' },
        { src: './assets/stamps/stamp6.webp', title: 'Stamp 06', span: 'sa-span-1 sa-card--tall' },
        { src: './assets/stamps/stamp7.webp', title: 'Stamp 07', span: 'sa-span-2' },
        { src: './assets/stamps/stamp8.webp', title: 'Stamp 08', span: 'sa-span-2' }
      ]
    },
    {
      id: 'barapez',
      num: '04',
      name: 'Barapez',
      category: 'Brand Identity & Packaging',
      summary: '[Placeholder: Add Barapez project narrative — brand identity, custom packaging, and collateral.]',
      href: './barapez.html',
      images: [
        { src: './assets/barapez/barapez_showcase_jpg.webp', title: 'Barapez Showcase', span: 'sa-span-4 sa-card--wide' },
        { src: './assets/barapez/barapez_beg_big.webp', title: 'Packaging Bag', span: 'sa-span-2' },
        { src: './assets/barapez/barapez_bag.webp', title: 'Carry Tote', span: 'sa-span-2' },
        { src: './assets/barapez/barapez_1.webp', title: 'Identity Study 01', span: 'sa-span-2' },
        { src: './assets/barapez/barapez_3.webp', title: 'Identity Study 02', span: 'sa-span-2' },
        { src: './assets/barapez/barapez_jpg.webp', title: 'Brand Collateral', span: 'sa-span-4' }
      ]
    },
    {
      id: 'letter',
      num: '05',
      name: 'The Juliet Letters',
      category: 'Record Packaging & Editorial',
      summary: '[Placeholder: Add The Juliet Letters narrative — vinyl sleeve design, inner envelope, and print details.]',
      href: './letter.html',
      images: [
        { src: './assets/letter/letter_preview_large.webp', title: 'Sleeve Overview', span: 'sa-span-4 sa-card--wide' },
        { src: './assets/letter/letter_showcase_jpg.webp', title: 'Packaging Showcase', span: 'sa-span-2' },
        { src: './assets/letter/letter_disk.webp', title: 'Vinyl Disc', span: 'sa-span-2' },
        { src: './assets/letter/letter_disk_envelope.webp', title: 'Inner Envelope', span: 'sa-span-2' },
        { src: './assets/letter/letter_new.webp', title: 'Editorial Spread', span: 'sa-span-2' },
        { src: './assets/letter/letter1.webp', title: 'Detail 01', span: 'sa-span-1 sa-card--tall' },
        { src: './assets/letter/letter2.webp', title: 'Detail 02', span: 'sa-span-1 sa-card--tall' },
        { src: './assets/letter/letter3.webp', title: 'Detail 03', span: 'sa-span-1 sa-card--tall' },
        { src: './assets/letter/letter4.webp', title: 'Detail 04', span: 'sa-span-1 sa-card--tall' },
        { src: './assets/letter/letter5.webp', title: 'Detail 05', span: 'sa-span-2' },
        { src: './assets/letter/letter_14.webp', title: 'Print Layout', span: 'sa-span-2' }
      ]
    }
  ];

  function revealFrame(frame) {
    const img = frame.querySelector('img');
    if (!img) {
      frame.classList.add('is-revealed');
      return;
    }
    const finish = () => frame.classList.add('is-revealed');
    if (img.complete && img.naturalWidth > 0) {
      if (img.decode) img.decode().then(finish, finish);
      else finish();
    } else {
      img.addEventListener('load', () => {
        if (img.decode) img.decode().then(finish, finish);
        else finish();
      }, { once: true });
      img.addEventListener('error', finish, { once: true });
    }
  }

  window.unmountWorkEditorial = function unmountWorkEditorial() {
    if (mediaIo) {
      mediaIo.disconnect();
      mediaIo = null;
    }
    if (slideTimer) {
      clearInterval(slideTimer);
      slideTimer = null;
    }
  };

  window.mountWorkEditorial = function mountWorkEditorial(container) {
    window.unmountWorkEditorial();
    if (!container || container.dataset.page !== 'work') return;
    const mount = container.querySelector('#projectsMount');
    if (!mount) return;

    mount.innerHTML = portfolioProjects.map(proj => `
      <section class="sa-project-block" data-project-block="${proj.id}">
        <div class="sa-project-head">
          <div>
            <h3>${proj.num} · ${proj.name}</h3>
            <p style="margin:0.4rem 0 0;color:var(--sa-muted);max-width:58ch;font-size:0.9375rem;">${proj.summary}</p>
          </div>
          <div class="sa-project-head__meta">
            <span>${proj.category}</span>
            <a class="sa-project-head__link" href="${proj.href}">Open case study ↗</a>
          </div>
        </div>
        <div class="sa-grid-wrap">
          <div class="sa-grid">
            ${proj.images.map((img, idx) => `
              <div class="${img.span}">
                <a class="sa-card" data-project="${proj.id}" href="${proj.href}" aria-label="Open ${proj.name} case study — ${img.title}">
                  <div class="sa-media"><img src="${img.src}" alt="${proj.name} — ${img.title}" loading="${proj.id === 'musashi' && idx < 3 ? 'eager' : 'lazy'}" decoding="async" /></div>
                  <div class="sa-scrim"></div>
                  <div class="sa-card__header">
                    <span class="sa-card__title">${img.title}</span>
                    <span class="sa-card__tag">${proj.name}</span>
                  </div>
                  <div class="sa-card__plus" aria-hidden="true">↗</div>
                </a>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `).join('');

    requestAnimationFrame(() => window.lenis?.resize());

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mediaFrames = container.querySelectorAll('.sa-media');
    if (reduced) {
      mediaFrames.forEach(f => f.classList.add('is-revealed'));
    } else {
      mediaIo = new IntersectionObserver(entries => {
        for (const e of entries) {
          if (e.isIntersecting) {
            revealFrame(e.target);
            mediaIo.unobserve(e.target);
          }
        }
      }, { threshold: 0.05, rootMargin: '120px 0px 120px 0px' });
      mediaFrames.forEach(f => mediaIo.observe(f));
    }

    const slides = [...container.querySelectorAll('.sa-hero__slide')];
    const navBtns = [...container.querySelectorAll('.sa-navigator button')];
    const heroLabel = container.querySelector('#saHeroLabel');
    if (slides.length && navBtns.length && heroLabel) {
      let slideIdx = 0;
      const goSlide = i => {
        slideIdx = (i + slides.length) % slides.length;
        slides.forEach((s, idx) => s.classList.toggle('is-active', idx === slideIdx));
        navBtns.forEach((b, idx) => b.classList.toggle('is-active', idx === slideIdx));
        heroLabel.querySelector('.sa-hero__case-label').textContent = slides[slideIdx].dataset.label;
        heroLabel.querySelector('.sa-hero__case-item').textContent = slides[slideIdx].dataset.title;
      };
      navBtns.forEach(b => b.addEventListener('click', () => goSlide(Number(b.dataset.slide))));
      if (!reduced) slideTimer = setInterval(() => goSlide(slideIdx + 1), 4500);
    }

    container.querySelectorAll('[data-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        const f = btn.dataset.filter;
        container.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        container.querySelectorAll('[data-project-block]').forEach(sec => {
          sec.hidden = f !== 'all' && sec.dataset.projectBlock !== f;
        });
        window.lenis?.resize();
      });
    });
  };
})();
