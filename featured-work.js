const featuredProjects = {
  barapez: {
    title: 'Barapez', category: 'Brand identity', bg: '#dcaa62', ink: '#211f1b', href: './barapez.html',
    images: ['./assets/img1.webp', './assets/barapez/barapez_showcase_jpg.webp', './assets/barapez/barapez_bag.webp'],
    description: 'A look through the Barapez identity, from the main artwork to its packaging applications.'
  },
  letter: {
    title: 'The Juliet Letters', category: 'Record packaging', bg: '#ded0bd', ink: '#29231f', href: './letter.html',
    images: ['./assets/img2.webp', './assets/letter/letter_disk_envelop_1.webp', './assets/letter/letter_new.webp'],
    description: 'An envelope, a printed insert and a vinyl record. Follow the packaging reveal from the first postmark to the music inside.'
  },
  musashi: {
    title: 'Musashi', category: 'Packaging design', bg: '#2b3034', ink: '#f5f1e9', href: './work.html',
    images: ['./assets/img3.webp', './assets/musashi/musashi_showcase_large.webp', './assets/musashi/musashi_instance.webp'],
    description: 'Explore the Musashi identity and packaging through its artwork and product mockups.'
  },
  verve: {
    title: 'Verve', category: 'Brand identity', bg: '#727a32', ink: '#fcf7e9', href: './verve.html',
    images: ['./assets/img4.webp', './assets/verve/verve_8.webp', './assets/verve/verve_desktop_showcase.webp'],
    description: 'A green-and-gold identity carried through an unboxing, a booklet, packaging and digital touchpoints.'
  },
  stamps: {
    title: 'Stamps', category: 'Illustration & print', bg: '#bd593e', ink: '#fff6ee', href: './stamps.html',
    images: ['./assets/stamps/stamp0.webp', './assets/stamps/stamp4.webp', './assets/stamps/stamp9.webp'],
    description: 'A collection of ten illustrated stamps, presented in an interactive paper-inspired gallery.'
  }
};

let featuredCleanup;
function unmountFeaturedWork() {
  featuredCleanup?.();
  featuredCleanup = undefined;
}

function mountFeaturedWork(container) {
  const section = container.querySelector('.fw-section');
  if (!section) return;
  unmountFeaturedWork();
  const stage = section.querySelector('.fw-stage');
  const wrapper = section.querySelector('.fw-stage-wrapper');
  const toggle = section.querySelector('.fw-toggle');
  const toggleLabel = toggle.querySelector('[data-folder-toggle-label]');
  const cards = [...stage.querySelectorAll('.fw-folder')];
  const dialog = section.querySelector('.fw-dialog');
  const closeButton = dialog.querySelector('.fw-dialog-close');
  const events = new AbortController();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canFlip = !!(window.gsap && window.Flip);
  let stacked = canFlip && !reduced.matches;
  let desiredStacked = stacked;
  let busy = false;
  let disposed = false;
  let drags = [];
  let activeFlip;
  let focusTrigger;
  let scrollAnimation;
  let scrollMode = false;
  const tallViewport = window.matchMedia('(min-height: 560px)');
  let modalMotion;
  let modalClosing = false;
  let opener;
  let ignoreClickUntil = 0;
  let width = wrapper.clientWidth;
  const listen = (target, type, fn, options = {}) => target.addEventListener(type, fn, { ...options, signal: events.signal });

  if (canFlip) gsap.registerPlugin(Flip);
  if (window.gsap && window.Draggable) gsap.registerPlugin(Draggable);

  function refreshPage() {
    if (disposed) return;
    lenis?.resize();
    window.ScrollTrigger?.refresh();
  }

  function updateLayout() {
    stage.classList.toggle('is-stacked', stacked);
    stage.classList.toggle('is-grid', !stacked);
    section.dataset.layout = stacked ? 'stacked' : 'grid';
    toggle.hidden = !canFlip || reduced.matches;
    toggle.setAttribute('aria-expanded', String(!stacked));
    toggleLabel.textContent = stacked ? 'Scroll to expand' : 'Stack folders';
  }

  function destroyDrags() {
    drags.forEach(drag => drag.kill());
    drags = [];
  }

  function initializeDrags() {
    destroyDrags();
    if (scrollMode || !stacked || reduced.matches || !window.Draggable) return;
    cards.forEach(card => {
      let origin;
      drags.push(Draggable.create(card, {
        type: 'x,y', zIndexBoost: true, dragClickables: true,
        onPress() {
          if (busy) return;
          origin = { x: this.x, y: this.y };
          gsap.killTweensOf(card);
        },
        onDragStart() { lenis?.stop(); },
        onDrag() {
          if (busy || !origin) return;
          gsap.set(card, { rotation: Math.max(-8, Math.min(8, (this.x - origin.x) * 0.045)) });
        },
        onDragEnd() {
          lenis?.start();
          if (busy || !origin) return;
          ignoreClickUntil = performance.now() + 250;
          const distance = Math.hypot(this.x - origin.x, this.y - origin.y);
          if (distance >= 70) changeLayout(false);
          else gsap.to(card, { x: origin.x, y: origin.y, rotation: 0, duration: 0.5, ease: 'back.out(1.4)' });
        }
      })[0]);
    });
  }

  function changeLayout(nextStacked) {
    if (scrollMode) { seekScroll(nextStacked ? 0 : 1); return; }
    desiredStacked = nextStacked;
    if (busy || stacked === nextStacked || disposed) return;
    const state = canFlip ? Flip.getState(cards) : null;
    busy = true;
    destroyDrags();
    if (window.gsap) {
      gsap.killTweensOf(cards);
      gsap.set(cards, { clearProps: 'transform,zIndex' });
    }
    stacked = nextStacked;
    updateLayout();
    const complete = () => {
      activeFlip = undefined;
      busy = false;
      if (disposed) return;
      if (window.gsap) gsap.set(cards, { clearProps: 'transform,zIndex' });
      if (desiredStacked !== stacked) { changeLayout(desiredStacked); return; }
      initializeDrags();
      refreshPage();
    };
    if (canFlip && !reduced.matches) {
      activeFlip = Flip.from(state, { absolute: true, scale: true, duration: 0.85, ease: 'power3.inOut', stagger: 0.035, onComplete: complete });
    } else complete();
  }

  function initializeScrollFocus() {
    focusTrigger?.kill();
    focusTrigger = undefined;
    scrollAnimation?.revert();
    scrollAnimation = undefined;
    scrollMode = false;
    destroyDrags();
    section.classList.remove('is-scroll-driven');
    if (window.gsap) {
      gsap.set(cards, { clearProps: 'transform,zIndex' });
      gsap.set(cards.map(card => card.querySelector('.fw-caption')), { clearProps: 'opacity' });
    }
    stacked = canFlip && !reduced.matches;
    desiredStacked = stacked;
    busy = false;
    updateLayout();
    if (!canFlip || !window.ScrollTrigger || reduced.matches || !tallViewport.matches) {
      initializeDrags();
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    scrollMode = true;
    section.classList.add('is-scroll-driven');
    stage.classList.remove('is-stacked');
    stage.classList.add('is-grid');
    // Center the diagonal stack over the grid at progress zero.
    const middleCard = (cards.length - 1) / 2;
    scrollAnimation = gsap.timeline({ paused: true });
    scrollAnimation.fromTo(cards, {
      x: (index, card) => (stage.clientWidth - card.offsetWidth) / 2 - card.offsetLeft
        + (index - middleCard) * card.offsetWidth * 0.125,
      y: (index, card) => (stage.clientHeight - card.offsetHeight) / 2 - card.offsetTop
        + (index - middleCard) * card.offsetHeight * 0.112,
      scale: 1.12
    }, {
      x: 0, y: 0, scale: 1,
      duration: 0.85,
      stagger: { each: 0.24, from: 'end' },
      ease: 'power3.inOut'
    }, 0.12);
    scrollAnimation.fromTo(cards.map(card => card.querySelector('.fw-caption')),
      { opacity: 0 }, {
        opacity: 1, duration: 0.2,
        stagger: { each: 0.24, from: 'end' }, ease: 'none'
      }, 0.92);
    scrollAnimation.to({}, { duration: 0.35 });
    scrollAnimation.eventCallback('onUpdate', () => {
      const progress = scrollAnimation.progress();
      stacked = progress < 0.98;
      busy = progress > 0.005 && progress < 0.98;
      section.dataset.layout = stacked ? 'stacked' : 'grid';
      toggle.setAttribute('aria-expanded', String(!stacked));
      toggleLabel.textContent = stacked ? 'Scroll to expand' : 'Scroll up to restack';
    });
    focusTrigger = ScrollTrigger.create({
      trigger: section,
      animation: scrollAnimation,
      pin: section,
      start: 'top top',
      end: () => `+=${Math.max(1800, window.innerHeight * 2.6)}`,
      scrub: 0.8,
      anticipatePin: 1,
      invalidateOnRefresh: true
    });
  }

  function seekScroll(progress) {
    if (!focusTrigger) return;
    const y = focusTrigger.start + progress * (focusTrigger.end - focusTrigger.start);
    if (lenis) lenis.scrollTo(y, { duration: 1, force: true });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  }

  function restoreModal() {
    document.documentElement.classList.remove('fw-dialog-open');
    if (!disposed) lenis?.start();
    modalClosing = false;
    if (!disposed && opener?.isConnected) opener.focus({ preventScroll: true });
    opener = undefined;
  }

  function closeModal(immediate = false) {
    if (!dialog.open || modalClosing) return;
    modalClosing = true;
    modalMotion?.kill();
    if (immediate || reduced.matches || !window.gsap) {
      dialog.close();
      return;
    }
    modalMotion = gsap.to(dialog, { opacity: 0, duration: 0.22, onComplete: () => dialog.close() });
  }

  function openModal(card) {
    const project = featuredProjects[card.dataset.folder];
    if (!project || dialog.open) return;
    opener = card;
    const title = dialog.querySelector('.fw-title-tile');
    title.style.backgroundColor = project.bg;
    title.style.color = project.ink;
    dialog.querySelector('#featured-project-title').textContent = project.title;
    dialog.querySelector('.fw-project-category').textContent = project.category;
    dialog.querySelector('.fw-project-description').textContent = project.description;
    ['.fw-preview-hero', '.fw-preview-detail-a', '.fw-preview-detail-b'].forEach((selector, index) => {
      const image = dialog.querySelector(selector);
      image.src = project.images[index];
      image.alt = `${project.title} — ${index === 0 ? 'project artwork' : 'project detail'}`;
    });
    const link = dialog.querySelector('.fw-project-link');
    link.href = project.href;
    link.textContent = card.dataset.folder === 'musashi' ? 'View all work ↗' : 'Explore project ↗';
    dialog.style.opacity = '1';
    dialog.showModal();
    document.documentElement.classList.add('fw-dialog-open');
    lenis?.stop();
    closeButton.focus({ preventScroll: true });
    if (window.gsap && !reduced.matches) {
      modalMotion = gsap.timeline()
        .fromTo(dialog, { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0)
        .fromTo(dialog.querySelectorAll('.fw-tile'), { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.045, ease: 'power3.out', clearProps: 'transform,opacity' }, 0.05);
    }
  }

  listen(toggle, 'click', () => changeLayout(!stacked));
  cards.forEach(card => {
    listen(card, 'click', event => {
      if (busy || performance.now() < ignoreClickUntil) { event.preventDefault(); return; }
      if (stacked) { event.preventDefault(); changeLayout(false); }
      else if (card.dataset.folder !== 'all') { event.preventDefault(); openModal(card); }
    });
    listen(card, 'keydown', event => {
      if (event.key === ' ') { event.preventDefault(); card.click(); }
    });
    listen(card, 'pointerenter', event => {
      if (event.pointerType !== 'mouse' || busy || (scrollMode && stacked) || reduced.matches || !window.gsap) return;
      gsap.to(card.querySelector('.fw-shell'), { y: stacked ? -12 : -6, duration: 0.25, ease: 'power2.out', overwrite: true });
    });
    listen(card, 'pointerleave', () => {
      if (window.gsap) gsap.to(card.querySelector('.fw-shell'), { y: 0, duration: reduced.matches ? 0 : 0.25, overwrite: true });
    });
  });
  listen(closeButton, 'click', () => closeModal());
  listen(dialog, 'cancel', event => { event.preventDefault(); closeModal(); });
  listen(dialog, 'close', restoreModal);
  listen(dialog, 'click', event => {
    if (event.target === dialog) closeModal();
    if (event.target.closest('a')) closeModal(true);
  });
  listen(document, 'keydown', event => {
    if (event.key === 'Escape' && !dialog.open && !stacked && !busy && !reduced.matches && section.contains(document.activeElement)) changeLayout(true);
  });
  listen(reduced, 'change', () => {
    activeFlip?.progress(1);
    initializeScrollFocus();
    refreshPage();
  });
  listen(tallViewport, 'change', () => { initializeScrollFocus(); refreshPage(); });

  const resize = new ResizeObserver(() => {
    const nextWidth = wrapper.clientWidth;
    if (Math.abs(nextWidth - width) < 1) return;
    width = nextWidth;
    if (scrollMode) { refreshPage(); return; }
    activeFlip?.progress(1);
    destroyDrags();
    if (window.gsap) gsap.set(cards, { clearProps: 'transform,zIndex' });
    initializeDrags();
    refreshPage();
  });
  resize.observe(wrapper);
  updateLayout();
  initializeDrags();
  initializeScrollFocus();
  refreshPage();

  featuredCleanup = () => {
    disposed = true;
    destroyDrags();
    focusTrigger?.kill();
    scrollAnimation?.revert();
    activeFlip?.kill();
    modalMotion?.kill();
    resize.disconnect();
    if (window.gsap) gsap.killTweensOf(cards.map(card => card.querySelector('.fw-shell')));
    events.abort();
    if (dialog.open) dialog.close();
    document.documentElement.classList.remove('fw-dialog-open');
  };
}

function setStudioCanvasActive(section, active) {
  if (!section) return;
  section.classList.toggle('is-active', active);
  const activateBtn = section.querySelector('[data-canvas-activate]');
  const exitBtn = section.querySelector('[data-canvas-deactivate]');
  if (activateBtn) {
    activateBtn.hidden = active;
    activateBtn.setAttribute('aria-pressed', String(active));
  }
  if (exitBtn) exitBtn.hidden = !active;
}

document.addEventListener('click', event => {
  const activateBtn = event.target.closest?.('[data-canvas-activate]');
  if (activateBtn) {
    setStudioCanvasActive(activateBtn.closest('.studio-canvas-section'), true);
    return;
  }
  const exitBtn = event.target.closest?.('[data-canvas-deactivate]');
  if (exitBtn) {
    const section = exitBtn.closest('.studio-canvas-section');
    setStudioCanvasActive(section, false);
    section?.querySelector('[data-canvas-activate]')?.focus({ preventScroll: true });
  }
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const activeSection = document.querySelector('.studio-canvas-section.is-active');
  if (!activeSection) return;
  setStudioCanvasActive(activeSection, false);
  activeSection.querySelector('[data-canvas-activate]')?.focus({ preventScroll: true });
});
