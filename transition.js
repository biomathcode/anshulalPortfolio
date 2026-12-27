let lenis;
let activeTransition;
let routeSession = 0;
let workScroll = 0;
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function initializeLenis() {
  if (!lenis && window.Lenis) {
    lenis = new Lenis({ autoRaf: true, smoothWheel: true });
    window.lenis = lenis;
  }
}

function initializeAnimations(container, initial = false) {
  if (!window.gsap) return;
  if (initial) gsap.to('.link a', { y: 0, duration: prefersReducedMotion() ? 0 : 0.6, stagger: 0.06, ease: 'power4.out' });
  if (prefersReducedMotion() || !window.SplitType) return;
  const heading = container.querySelector('.hero h1');
  if (heading) {
    const text = new SplitType(heading, { types: 'chars' });
    const initialOffset = Math.min(500, window.innerWidth / 1440 * 500);
    gsap.fromTo(text.chars, { x: 0, y: initialOffset }, { y: 0, duration: 1, stagger: 0.075, ease: 'power4.out', delay: initial ? 0.3 : 0 });
  }
  // Body copy stays readable while the route reveal plays.
}

function updateNavigation(container) {
  const current = container.dataset.page === 'home' ? 'index.html' : `${container.dataset.page}.html`;
  document.querySelectorAll('nav a, .koto-left-bar a, .koto-inline-links a').forEach(link => {
    const page = new URL(link.href, location.href).pathname.split('/').pop() || 'index.html';
    if (page === current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  window.dispatchEvent(new CustomEvent('koto:route', { detail: { page: current, name: container.dataset.page } }));
}

function restoreScroll(y) {
  window.scrollTo(0, y);
  lenis?.resize();
  lenis?.scrollTo(y, { immediate: true, force: true });
}

function ensurePageStyles(doc) {
  const existing = new Set([...document.head.querySelectorAll('link[rel="stylesheet"]')].map(l => new URL(l.href).pathname));
  const pending = [];
  doc.head.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
    const href = link.getAttribute('href');
    if (!href) return;
    const pathname = new URL(href, location.href).pathname;
    if (!existing.has(pathname)) {
      const clone = document.createElement('link');
      clone.rel = 'stylesheet';
      clone.href = href;
      pending.push(new Promise(res => {
        clone.addEventListener('load', res, { once: true });
        clone.addEventListener('error', res, { once: true });
        setTimeout(res, 1500);
      }));
      document.head.appendChild(clone);
      existing.add(pathname);
    }
  });
  return Promise.all(pending);
}

function preparePage(container, initial = false) {
  initializeAnimations(container, initial);
  updateNavigation(container);
  mountFeaturedWork(container);
  mountVerve(container);
  window.mountWorkEditorial?.(container);
  const res = mountGallery(container);
  requestAnimationFrame(() => lenis?.resize());
  return res;
}

document.addEventListener('DOMContentLoaded', () => {
  initializeLenis();
  preparePage(document.querySelector('main[data-page]'), true);
});

function playTransition(timeline, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => { timeline.kill(); reject(new DOMException('Navigation cancelled', 'AbortError')); };
    if (signal.aborted) return abort();
    signal.addEventListener('abort', abort, { once: true });
    timeline.eventCallback('onComplete', () => {
      signal.removeEventListener('abort', abort);
      resolve();
    });
    timeline.play();
  });
}

async function imageToGallery(source, commit, signal) {
  const rect = source.getBoundingClientRect();
  if (!rect.width || !rect.height) { await commit(); return; }
  const overlay = document.createElement('div');
  overlay.className = 'project-transition';
  overlay.setAttribute('aria-hidden', 'true');
  const backdrop = document.createElement('div');
  backdrop.className = 'project-transition-backdrop';
  const image = source.cloneNode();
  image.removeAttribute('style');
  image.className = 'project-transition-image';
  Object.assign(image.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
  overlay.append(backdrop, image);
  document.body.appendChild(overlay);
  source.style.visibility = 'hidden';
  try {
    // First give the clicked artwork the entire screen.
    const fullScale = Math.min(innerWidth / rect.width, innerHeight / rect.height);
    await playTransition(gsap.timeline({ paused: true })
      .to(backdrop, { opacity: 1, duration: 0.2 }, 0)
      .to(image, {
        x: innerWidth / 2 - (rect.left + rect.width / 2),
        y: innerHeight / 2 - (rect.top + rect.height / 2),
        scale: fullScale, duration: 0.65, ease: 'power3.inOut'
      }, 0), signal);
    if (signal.aborted) throw new DOMException('Navigation cancelled', 'AbortError');
    await commit();
    // Then fold the same image into the entry panel of the project gallery.
    const bounds = gallery3D?.entryBounds() || document.querySelector('.gallery-stage').getBoundingClientRect();
    const scale = Math.min(bounds.width / rect.width, bounds.height / rect.height);
    await playTransition(gsap.timeline({ paused: true })
      .to(backdrop, { opacity: 0, duration: 0.65, ease: 'power2.inOut' }, 0.12)
      .to(image, {
        x: bounds.left + bounds.width / 2 - (rect.left + rect.width / 2),
        y: bounds.top + bounds.height / 2 - (rect.top + rect.height / 2),
        scale, duration: 0.85, ease: 'power3.inOut'
      }, 0)
      .to(image, { rotationY: -18, duration: 0.35, ease: 'power2.inOut' }, 0)
      .to(image, { rotationY: 0, duration: 0.5, ease: 'power2.out' }, 0.35)
      .to(image, { opacity: 0, duration: 0.18 }, 0.72), signal);
  } finally {
    gsap.killTweensOf([image, backdrop]);
    overlay.remove();
    source.style.removeProperty('visibility');
  }
}

async function imageToProjectHeader(source, commit, signal) {
  const rect = source.getBoundingClientRect();
  if (!rect.width || !rect.height) { await commit(); return; }
  const overlay = document.createElement('div');
  overlay.className = 'project-transition';
  overlay.setAttribute('aria-hidden', 'true');
  const backdrop = document.createElement('div');
  backdrop.className = 'project-transition-backdrop';
  backdrop.style.opacity = '1';
  const image = source.cloneNode();
  image.removeAttribute('style');
  image.className = 'project-transition-image';
  Object.assign(image.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
  overlay.append(backdrop, image);
  document.body.appendChild(overlay);
  let header;
  try {
    await commit();
    if (signal.aborted) throw new DOMException('Navigation cancelled', 'AbortError');
    header = document.querySelector('.project-header-image');
    header.style.visibility = 'hidden';
    let bounds = header.getBoundingClientRect();
    if (getComputedStyle(header).objectFit === 'contain') {
      const width = header.naturalWidth || Number(header.getAttribute('width'));
      const height = header.naturalHeight || Number(header.getAttribute('height'));
      const fit = Math.min(bounds.width / width, bounds.height / height);
      const fittedWidth = width * fit;
      const fittedHeight = height * fit;
      bounds = {
        left: bounds.left + (bounds.width - fittedWidth) / 2,
        top: bounds.top + (bounds.height - fittedHeight) / 2,
        width: fittedWidth, height: fittedHeight
      };
    }
    await playTransition(gsap.timeline({ paused: true })
      .to(image, {
        x: bounds.left + bounds.width / 2 - (rect.left + rect.width / 2),
        y: bounds.top + bounds.height / 2 - (rect.top + rect.height / 2),
        scale: bounds.width / rect.width,
        duration: 0.85, ease: 'power3.inOut'
      }, 0)
      .to(backdrop, { opacity: 0, duration: 0.3 }, 0.55), signal);
  } finally {
    gsap.killTweensOf([image, backdrop]);
    header?.style.removeProperty('visibility');
    overlay.remove();
  }
}

async function imageToLetterHeader(source, commit, signal) {
  const rect = source.getBoundingClientRect();
  if (!rect.width || !rect.height) { await commit(); return; }
  const overlay = document.createElement('div');
  overlay.className = 'project-transition';
  overlay.setAttribute('aria-hidden', 'true');
  const backdrop = document.createElement('div');
  backdrop.className = 'project-transition-backdrop';
  backdrop.style.opacity = '1';
  const frame = document.createElement('div');
  frame.className = 'letter-header-zoom';
  Object.assign(frame.style, {
    left: `${rect.left}px`, top: `${rect.top}px`,
    width: `${rect.width}px`, height: `${rect.height}px`
  });
  const image = source.cloneNode();
  image.removeAttribute('style');
  frame.appendChild(image);
  overlay.append(backdrop, frame);
  document.body.appendChild(overlay);
  let header;
  try {
    await commit();
    if (signal.aborted) throw new DOMException('Navigation cancelled', 'AbortError');
    header = document.querySelector('.project-header-image');
    header.style.visibility = 'hidden';
    const bounds = header.getBoundingClientRect();
    await playTransition(gsap.timeline({ paused: true })
      .to(frame, {
        left: bounds.left, top: bounds.top,
        width: bounds.width, height: bounds.height,
        duration: 0.95, ease: 'power3.inOut'
      }, 0)
      .to(backdrop, { opacity: 0, duration: 0.25 }, 0.7), signal);
  } finally {
    gsap.killTweensOf([frame, backdrop]);
    header?.style.removeProperty('visibility');
    overlay.remove();
  }
}

if (window.navigation && document.startViewTransition) {
  navigation.addEventListener('navigate', event => {
    const url = new URL(event.destination.url);
    if (!event.canIntercept || event.hashChange || event.downloadRequest != null || event.formData ||
        event.navigationType === 'reload' || url.origin !== location.origin ||
        !(url.pathname.endsWith('.html') || url.pathname.endsWith('/'))) return;
    event.intercept({
      scroll: 'manual',
      focusReset: 'manual',
      async handler() {
        const session = ++routeSession;
        activeTransition?.skipTransition();
        const current = document.querySelector('main[data-page]');
        current.setAttribute('aria-busy', 'true');
        let swapped = false;
        try {
          const response = await fetch(url, { signal: event.signal });
          if (!response.ok) throw new Error('Page unavailable');
          const page = new DOMParser().parseFromString(await response.text(), 'text/html');
          const next = page.querySelector('main[data-page]');
          if (!next) throw new Error('Page content unavailable');
          await ensurePageStyles(page);
          if (event.signal.aborted) return;
          if (current.dataset.page === 'work') workScroll = window.scrollY;
          const opening = current.dataset.page === 'work' && ['barapez', 'stamps'].includes(next.dataset.page);
          const openingHeader = current.dataset.page === 'work' && ['verve', 'letter'].includes(next.dataset.page);
          const closing = ['barapez', 'stamps', 'verve', 'letter'].includes(current.dataset.page) && next.dataset.page === 'work';
          lenis?.stop();
          const commit = async () => {
            if (event.signal.aborted) throw new DOMException('Navigation cancelled', 'AbortError');
            unmountGallery();
            unmountFeaturedWork();
            unmountVerve();
            window.unmountWorkEditorial?.();
            current.replaceWith(next);
            swapped = true;
            document.title = page.title;
            restoreScroll(closing ? workScroll : 0);
            updateNavigation(next);
            mountFeaturedWork(next);
            mountVerve(next);
            window.mountWorkEditorial?.(next);
            const ready = mountGallery(next);
            if (opening) await Promise.race([ready, new Promise(resolve => setTimeout(resolve, 2000))]);
          };
          if (openingHeader && !prefersReducedMotion() && window.gsap) {
            const source = current.querySelector(`[data-project="${next.dataset.page}"] img`);
            if (next.dataset.page === 'letter') await imageToLetterHeader(source, commit, event.signal);
            else await imageToProjectHeader(source, commit, event.signal);
          } else if (opening && !prefersReducedMotion() && window.gsap) {
            const source = current.querySelector(`[data-project="${next.dataset.page}"] img`) || current.querySelector('.project-preview img');
            await imageToGallery(source, commit, event.signal);
          } else {
            activeTransition = document.startViewTransition(commit);
            await activeTransition.finished;
          }
          if (session !== routeSession) return;
          initializeAnimations(next);
          const focusTarget = closing ? (next.querySelector(`[data-project="${current.dataset.page}"]`) || next.querySelector('.project-preview')) : next;
          focusTarget?.focus({ preventScroll: true });
        } catch (error) {
          if (!event.signal.aborted && !swapped) location.assign(url.href);
        } finally {
          if (session === routeSession) {
            document.querySelector('main')?.removeAttribute('aria-busy');
            activeTransition = undefined;
            lenis?.start();
          }
        }
      }
    });
  });
}
