const barapezImages = [
  './assets/barapez/barapez_1.webp',
  './assets/barapez/barapez_jpg.webp',
  './assets/barapez/barapez.webp',
  './assets/barapez/barapez_3.webp',
  './assets/barapez/barapez_bag.webp',
  './assets/barapez/barapez_beg_big.webp',
  './assets/barapez/barapez_showcase_jpg.webp',
  './assets/barapez/barapez_showcase.webp'
];
const stampImages = Array.from({ length: 10 }, (_, index) => `./assets/stamps/stamp${index}.webp`);
const galleryProjects = {
  barapez: { title: 'Barapez', images: barapezImages, create: createBarapez3D },
  stamps: { title: 'Stamps', images: stampImages, create: createStampsSlider }
};
let galleryImages = barapezImages;
let galleryName = 'Barapez';
let galleryPointerStart;
let galleryIndex = 0;
let galleryTouchStart;
let gallery3D;
let gallerySession = 0;

async function mountGallery(container) {
  const project = galleryProjects[container.dataset.page];
  if (!project) return;
  galleryImages = project.images;
  galleryName = project.title;
  const session = ++gallerySession;
  let view;
  galleryIndex = 0;
  renderGallery();
  try {
    await loadGalleryThree();
    if (!container.isConnected || session !== gallerySession) return;
    view = project.create(container.querySelector('.gallery-stage'), galleryImages, galleryIndex, selectGalleryImage);
    gallery3D = view;
    await view.ready;
    if (!container.isConnected || session !== gallerySession) return;
    view.reveal?.();
    container.classList.add('is-3d');
  } catch {
    view?.dispose();
    if (gallery3D === view) gallery3D = undefined;
    // Keep arrows and the current image usable if WebGL cannot initialize.
  }
}

function unmountGallery() {
  gallerySession++;
  gallery3D?.dispose(); gallery3D = undefined;
  galleryTouchStart = undefined;
  fallbackWheel = 0;
  galleryPointerStart = undefined;
}

function renderGallery(sync3D = true) {
  const gallery = document.querySelector('main.project-gallery');
  if (!gallery) return;
  const image = gallery.querySelector('.gallery-image');
  gallery.querySelector('.gallery-error').hidden = true;
  image.hidden = false;
  image.onerror = () => {
    image.hidden = true;
    gallery.querySelector('.gallery-error').hidden = false;
  };
  image.alt = `${galleryName} project — image ${galleryIndex + 1} of ${galleryImages.length}`;
  image.src = galleryImages[galleryIndex];
  if (sync3D) gallery3D?.select(galleryIndex);
  gallery.querySelector('.gallery-count').textContent = `${galleryIndex + 1} / ${galleryImages.length}`;
}

function selectGalleryImage(index) {
  galleryIndex = index;
  renderGallery();
}

function stepGallery(direction) {
  selectGalleryImage((galleryIndex + direction + galleryImages.length) % galleryImages.length);
}

document.addEventListener('click', (event) => {
  if (!event.target.closest('main.project-gallery')) return;
  if (event.target.closest('[data-gallery-prev]')) stepGallery(-1);
  if (event.target.closest('[data-gallery-next]')) stepGallery(1);
});

document.addEventListener('keydown', (event) => {
  if (!document.querySelector('main.project-gallery') || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    stepGallery(event.key === 'ArrowLeft' ? -1 : 1);
  }
  if (event.key === 'Escape') document.querySelector('.gallery-back').click();
});

function scrollGallery(delta, dragging = false) {
  if (!delta) return;
  if (gallery3D) {
    const index = gallery3D.scroll(delta, dragging);
    if (index !== galleryIndex) {
      galleryIndex = index;
      renderGallery(false);
    }
  } else {
    fallbackWheel += delta;
    if (Math.abs(fallbackWheel) >= 100) {
      stepGallery(fallbackWheel > 0 ? 1 : -1);
      fallbackWheel = 0;
    }
  }
}

document.addEventListener('touchstart', event => {
  if (event.target.closest('.gallery-stage') && event.touches.length === 1) {
    galleryTouchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }
}, { passive: true });
document.addEventListener('touchmove', event => {
  if (!galleryTouchStart || event.touches.length !== 1) {
    galleryTouchStart = undefined;
    return;
  }
  const touch = event.touches[0];
  const x = galleryTouchStart.x - touch.clientX;
  const y = galleryTouchStart.y - touch.clientY;
  event.preventDefault();
  scrollGallery(Math.abs(x) > Math.abs(y) ? x : y, true);
  galleryTouchStart = { x: touch.clientX, y: touch.clientY };
}, { passive: false });
document.addEventListener('touchend', () => { galleryTouchStart = undefined; }, { passive: true });
document.addEventListener('touchcancel', () => { galleryTouchStart = undefined; });

// Warm the 3D dependency before following the project link.
function preloadGallery(event) {
  if (event.target.closest('.project-preview')) loadGalleryThree().catch(() => {});
}
document.addEventListener('pointerover', preloadGallery, { passive: true });
document.addEventListener('focusin', preloadGallery);

// Consume scroll inside the gallery; each project controls its own infinite layout.
document.addEventListener('wheel', event => {
  if (!event.target.closest('main.project-gallery') || event.ctrlKey) return;
  event.preventDefault();
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
  const delta = (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * unit;
  scrollGallery(delta);
}, { passive: false });
let fallbackWheel = 0;

// Desktop dragging complements wheel, touch, and keyboard controls.
document.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse' || event.button !== 0 || !event.target.closest('.gallery-stage')) return;
  event.preventDefault();
  galleryPointerStart = event.clientX;
  event.target.setPointerCapture?.(event.pointerId);
});
document.addEventListener('pointermove', event => {
  if (galleryPointerStart === undefined) return;
  scrollGallery(galleryPointerStart - event.clientX, true);
  galleryPointerStart = event.clientX;
});
document.addEventListener('pointerup', () => { galleryPointerStart = undefined; });
document.addEventListener('pointercancel', () => { galleryPointerStart = undefined; });
