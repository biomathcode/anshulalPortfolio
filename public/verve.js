let verveCleanup;

function unmountVerve() {
  verveCleanup?.();
  verveCleanup = undefined;
}

function mountVerve(container) {
  if (!['verve', 'letter'].includes(container.dataset.page)) return;
  unmountVerve();
  const events = new AbortController();
  const chapters = [...container.querySelectorAll('.verve-chapter')];
  const pinned = new Map();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const listen = (target, type, fn, options = {}) => target.addEventListener(type, fn, { ...options, signal: events.signal });
  let media;
  let refreshFrame;
  let drag;

  function update(chapter, index, progress) {
    const slides = chapter.querySelectorAll('.verve-slide');
    index = Math.max(0, Math.min(slides.length - 1, index));
    chapter.dataset.activeSlide = index;
    const count = chapter.querySelector('.verve-chapter-count');
    const label = `${index + 1} / ${slides.length}`;
    if (count.textContent !== label) count.textContent = label;
    chapter.querySelector('[data-verve-step="-1"]').disabled = index === 0;
    chapter.querySelector('[data-verve-step="1"]').disabled = index === slides.length - 1;
    chapter.querySelector('.verve-progress-drawn').style.strokeDashoffset = 1 - progress;
  }

  function seek(chapter, index) {
    const slides = [...chapter.querySelectorAll('.verve-slide')];
    index = Math.max(0, Math.min(slides.length - 1, index));
    const controller = pinned.get(chapter);
    if (controller) {
      const ratio = index / Math.max(1, slides.length - 1);
      const y = controller.trigger.start + ratio * (controller.trigger.end - controller.trigger.start);
      if (lenis) lenis.scrollTo(y, { duration: 0.65, force: true });
      else window.scrollTo({ top: y, behavior: 'smooth' });
    } else {
      const viewport = chapter.querySelector('.verve-horizontal');
      const travel = Math.max(0, chapter.querySelector('.verve-track').scrollWidth - viewport.clientWidth);
      viewport.scrollTo({ left: index / Math.max(1, slides.length - 1) * travel, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    }
  }

  chapters.forEach(chapter => {
    const viewport = chapter.querySelector('.verve-horizontal');
    const slides = [...chapter.querySelectorAll('.verve-slide')];
    const track = chapter.querySelector('.verve-track');
    const updateNative = () => {
      if (pinned.has(chapter)) return;
      const travel = Math.max(0, track.scrollWidth - viewport.clientWidth);
      const progress = travel ? viewport.scrollLeft / travel : 0;
      update(chapter, Math.round(progress * (slides.length - 1)), progress);
      if (window.gsap && !reducedMotion.matches) {
        slides.forEach(slide => {
          const scene = slide.querySelector('[data-letter-reveal]');
          if (!scene) return;
          const amount = Math.max(0, Math.min(1, (viewport.scrollLeft + viewport.clientWidth - slide.offsetLeft) / (viewport.clientWidth * 0.9)));
          const insert = scene.querySelector('.letter-extract-insert');
          const disc = scene.querySelector('.letter-extract-disc');
          if (insert) gsap.set(insert, { x: 0, y: 0, xPercent: -35 * amount, yPercent: -160 * amount, rotation: -5 * amount });
          if (disc) gsap.set(disc, { x: 0, y: 0, xPercent: 90 * amount, yPercent: -6 * amount, rotation: 12 * amount });
        });
      }
    };
    listen(viewport, 'scroll', updateNative, { passive: true });
    listen(chapter, 'click', event => {
      const button = event.target.closest('[data-verve-step]');
      if (button) seek(chapter, Number(chapter.dataset.activeSlide || 0) + Number(button.dataset.verveStep));
    });
    listen(viewport, 'keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      seek(chapter, Number(chapter.dataset.activeSlide || 0) + (event.key === 'ArrowRight' ? 1 : -1));
    });
    // Horizontal trackpad input also works while the desktop chapter is pinned.
    listen(viewport, 'wheel', event => {
      if (!pinned.has(chapter) || event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientWidth : 1;
      const y = window.scrollY + event.deltaX * unit;
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
    }, { passive: false });
    listen(viewport, 'pointerdown', event => {
      if (!pinned.has(chapter) || event.pointerType !== 'mouse' || event.button !== 0) return;
      event.preventDefault();
      drag = { x: event.clientX, y: window.scrollY };
      viewport.setPointerCapture(event.pointerId);
    });
    listen(viewport, 'pointermove', event => {
      if (!drag) return;
      const y = drag.y + drag.x - event.clientX;
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
    });
    listen(viewport, 'pointerup', () => { drag = undefined; });
    listen(viewport, 'pointercancel', () => { drag = undefined; });
    updateNative();
  });

  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    media = gsap.matchMedia();
    media.add('(min-width: 800px) and (prefers-reduced-motion: no-preference)', () => {
      chapters.forEach(chapter => {
        const panel = chapter.querySelector('.verve-chapter-panel');
        const viewport = chapter.querySelector('.verve-horizontal');
        const track = chapter.querySelector('.verve-track');
        const slides = [...track.querySelectorAll('.verve-slide')];
        const travel = () => Math.max(1, track.scrollWidth - viewport.clientWidth);
        viewport.scrollLeft = 0;
        viewport.removeAttribute('data-lenis-prevent');
        chapter.classList.add('is-pinned');
        const movement = gsap.to(track, {
          x: () => -travel(), ease: 'none',
          scrollTrigger: {
            trigger: chapter, pin: panel, start: 'top top',
            end: () => `+=${travel()}`, scrub: 0.7, anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate(self) {
              update(chapter, Math.round(self.progress * (slides.length - 1)), self.progress);
            }
          }
        });
        pinned.set(chapter, { trigger: movement.scrollTrigger, travel });
        // Load this chapter's images as it approaches, including offscreen slides.
        ScrollTrigger.create({
          trigger: chapter, start: 'top bottom', once: true,
          onEnter() { slides.forEach(slide => slide.querySelectorAll('img').forEach(image => { image.loading = 'eager'; })); }
        });
        slides.forEach(slide => {
          const insert = slide.querySelector('.letter-extract-insert');
          const disc = slide.querySelector('.letter-extract-disc');
          const target = insert || disc;
          if (!target) return;
          gsap.fromTo(target, { x: 0, y: 0, xPercent: 0, yPercent: 0, rotation: 0 }, {
            xPercent: insert ? -35 : 90,
            yPercent: insert ? -160 : -6,
            rotation: insert ? -5 : 12,
            ease: 'none',
            scrollTrigger: {
              trigger: slide, containerAnimation: movement,
              start: 'left 90%', end: 'left 10%', scrub: 0.45
            }
          });
        });
      });
      refreshFrame = requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        lenis?.resize();
      });
      return () => {
        cancelAnimationFrame(refreshFrame);
        drag = undefined;
        chapters.forEach(chapter => {
          pinned.delete(chapter);
          chapter.classList.remove('is-pinned');
          chapter.querySelector('.verve-horizontal').setAttribute('data-lenis-prevent', '');
        });
      };
    });
  }
  verveCleanup = () => {
    cancelAnimationFrame(refreshFrame);
    events.abort();
    media?.revert();
    pinned.clear();
    drag = undefined;
  };
}
