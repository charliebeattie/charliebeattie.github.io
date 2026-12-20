// Silvana Pincolini Website JavaScript
document.addEventListener('DOMContentLoaded', () => {
  initLangToggle();
  initMobileMenu();
  initHeaderScroll();
  initSlideshow();
  initLightbox();
  initContactForm();
  highlightActiveNav();
});

// Multilingual Toggle (default: italiano)
function getSiteLang() {
  const attr = document.documentElement.getAttribute('data-site-lang');
  if (attr === 'en' || attr === 'it') return attr;
  try {
    return localStorage.getItem('site-lang') === 'en' ? 'en' : 'it';
  } catch {
    return 'it';
  }
}

function applySiteLang(lang) {
  const next = lang === 'en' ? 'en' : 'it';
  document.documentElement.setAttribute('data-site-lang', next);
  document.documentElement.setAttribute('lang', next);
  try {
    localStorage.setItem('site-lang', next);
  } catch {
    // ignore storage errors
  }

  document.querySelectorAll('.lang-btn[data-set-lang]').forEach((btn) => {
    const active = btn.getAttribute('data-set-lang') === next;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });

  const titleEl = document.querySelector('title[data-title-en]');
  if (titleEl) {
    if (!titleEl.dataset.titleIt) {
      titleEl.dataset.titleIt = titleEl.textContent;
    }
    titleEl.textContent = next === 'en' ? titleEl.dataset.titleEn : titleEl.dataset.titleIt;
  }

  document.dispatchEvent(new CustomEvent('sitelangchange', { detail: { lang: next } }));
}

function initLangToggle() {
  document.querySelectorAll('.lang-btn[data-set-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applySiteLang(btn.getAttribute('data-set-lang'));
    });
  });
  applySiteLang(getSiteLang());
}

// Mobile Navigation Toggle
function initMobileMenu() {
  const toggle = document.querySelector('.mobile-toggle');
  const nav = document.querySelector('.main-nav');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', isOpen);
    toggle.innerHTML = isOpen ? '✕' : '☰';
  });

  // Close menu when clicking outside or on a link
  document.addEventListener('click', (e) => {
    if (!toggle.contains(e.target) && !nav.contains(e.target) && nav.classList.contains('open')) {
      nav.classList.remove('open');
      toggle.innerHTML = '☰';
      toggle.setAttribute('aria-expanded', 'false');
    }
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.innerHTML = '☰';
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// Header background change on scroll
function initHeaderScroll() {
  const header = document.querySelector('.site-header');
  if (!header) return;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });
}

// Hero Slideshow
function initSlideshow() {
  const container = document.querySelector('.hero-slideshow');
  if (!container) return;

  const slides = container.querySelectorAll('.slide');
  const indicators = container.querySelectorAll('.indicator');
  const prevBtn = container.querySelector('.slide-arrow.prev');
  const nextBtn = container.querySelector('.slide-arrow.next');

  if (slides.length <= 1) return;

  let currentIndex = 0;
  let timer = null;
  const interval = 6000;

  function showSlide(index) {
    slides.forEach((s) => s.classList.remove('active'));
    indicators.forEach((ind) => ind.classList.remove('active'));

    currentIndex = (index + slides.length) % slides.length;
    slides[currentIndex].classList.add('active');
    if (indicators[currentIndex]) {
      indicators[currentIndex].classList.add('active');
    }
  }

  function nextSlide() {
    showSlide(currentIndex + 1);
  }

  function prevSlide() {
    showSlide(currentIndex - 1);
  }

  function startAutoPlay() {
    stopAutoPlay();
    timer = setInterval(nextSlide, interval);
  }

  function stopAutoPlay() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      nextSlide();
      startAutoPlay();
    });
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      prevSlide();
      startAutoPlay();
    });
  }

  indicators.forEach((indicator, idx) => {
    indicator.addEventListener('click', (e) => {
      e.stopPropagation();
      showSlide(idx);
      startAutoPlay();
    });
  });

  container.addEventListener('mouseenter', stopAutoPlay);
  container.addEventListener('mouseleave', startAutoPlay);

  // Keyboard navigation for slideshow when focused
  document.addEventListener('keydown', (e) => {
    const lightbox = document.querySelector('.lightbox-modal');
    if (lightbox && lightbox.classList.contains('active')) return;

    if (e.key === 'ArrowRight') {
      nextSlide();
    } else if (e.key === 'ArrowLeft') {
      prevSlide();
    }
  });

  startAutoPlay();
}

// Lightbox Modal
function initLightbox() {
  let lightbox = document.querySelector('.lightbox-modal');
  if (!lightbox) {
    lightbox = document.createElement('div');
    lightbox.className = 'lightbox-modal';
    lightbox.innerHTML = `
      <button class="lightbox-close" aria-label="Close">&times;</button>
      <button class="lightbox-nav prev" aria-label="Previous">&#10094;</button>
      <button class="lightbox-nav next" aria-label="Next">&#10095;</button>
      <div class="lightbox-dialog">
        <img src="" alt="" id="lightbox-img">
        <div class="lightbox-caption-bar">
          <div id="lightbox-caption"></div>
          <div class="lightbox-counter" id="lightbox-counter"></div>
        </div>
      </div>
    `;
    document.body.appendChild(lightbox);
  }

  const imgEl = lightbox.querySelector('#lightbox-img');
  const captionEl = lightbox.querySelector('#lightbox-caption');
  const counterEl = lightbox.querySelector('#lightbox-counter');
  const closeBtn = lightbox.querySelector('.lightbox-close');
  const prevBtn = lightbox.querySelector('.lightbox-nav.prev');
  const nextBtn = lightbox.querySelector('.lightbox-nav.next');

  let currentGallery = [];
  let currentIndex = 0;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  function resetZoom() {
    lightbox.classList.remove('zoomed');
    imgEl.classList.remove('is-zoomed', 'is-zoomable');
    imgEl.style.width = '';
    imgEl.style.height = '';
  }

  function updateZoomCapability() {
    if (!finePointer.matches) {
      imgEl.classList.remove('is-zoomable');
      return;
    }
    if (imgEl.classList.contains('is-zoomed')) return;
    if (!imgEl.naturalWidth || !imgEl.clientWidth) return;
    const canZoom =
      imgEl.naturalWidth > imgEl.clientWidth + 20 ||
      imgEl.naturalHeight > imgEl.clientHeight + 20;
    imgEl.classList.toggle('is-zoomable', canZoom);
  }

  imgEl.addEventListener('load', updateZoomCapability);
  window.addEventListener('resize', () => {
    if (lightbox.classList.contains('active')) updateZoomCapability();
  });

  imgEl.addEventListener('click', (e) => {
    e.stopPropagation();
    // On touch devices, leave zoom to natural pinch-to-zoom
    if (!finePointer.matches) return;
    if (!imgEl.classList.contains('is-zoomable') && !imgEl.classList.contains('is-zoomed')) {
      return;
    }
    const willZoom = !imgEl.classList.contains('is-zoomed');
    if (willZoom) {
      const targetW = Math.min(imgEl.naturalWidth, Math.round(imgEl.clientWidth * 2));
      imgEl.style.width = `${targetW}px`;
      imgEl.style.height = 'auto';
    } else {
      imgEl.style.width = '';
      imgEl.style.height = '';
    }
    imgEl.classList.toggle('is-zoomed', willZoom);
    lightbox.classList.toggle('zoomed', willZoom);
    if (!willZoom) {
      updateZoomCapability();
    }
  });

  function updateLightbox() {
    if (!currentGallery.length) return;
    resetZoom();
    const item = currentGallery[currentIndex];
    const lang = getSiteLang();
    const caption = (lang === 'en' && item.captionEn) ? item.captionEn : item.caption;
    const sub = (lang === 'en' && item.subEn) ? item.subEn : item.sub;
    imgEl.src = item.full;
    imgEl.alt = caption || 'Silvana Pincolini Sculpture';
    captionEl.innerHTML = caption ? `<h3>${caption}</h3>${sub ? `<p>${sub}</p>` : ''}` : '';
    counterEl.textContent = `${currentIndex + 1} / ${currentGallery.length}`;
    lightbox.classList.toggle('single-item', currentGallery.length <= 1);
    if (imgEl.complete) {
      updateZoomCapability();
    }
  }

  document.addEventListener('sitelangchange', () => {
    if (lightbox.classList.contains('active')) {
      const item = currentGallery[currentIndex];
      if (!item) return;
      const lang = getSiteLang();
      const caption = (lang === 'en' && item.captionEn) ? item.captionEn : item.caption;
      const sub = (lang === 'en' && item.subEn) ? item.subEn : item.sub;
      captionEl.innerHTML = caption ? `<h3>${caption}</h3>${sub ? `<p>${sub}</p>` : ''}` : '';
    }
  });

  function openLightbox(gallery, index) {
    currentGallery = gallery;
    currentIndex = index;
    updateLightbox();
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
    if (imgEl.complete) {
      requestAnimationFrame(updateZoomCapability);
    }
  }

  function closeLightbox() {
    resetZoom();
    lightbox.classList.remove('active');
    document.body.style.overflow = '';
  }

  function nextItem() {
    if (currentGallery.length <= 1) return;
    currentIndex = (currentIndex + 1) % currentGallery.length;
    updateLightbox();
  }

  function prevItem() {
    if (currentGallery.length <= 1) return;
    currentIndex = (currentIndex - 1 + currentGallery.length) % currentGallery.length;
    updateLightbox();
  }

  closeBtn.addEventListener('click', closeLightbox);
  nextBtn.addEventListener('click', nextItem);
  prevBtn.addEventListener('click', prevItem);

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox || e.target.classList.contains('lightbox-dialog')) {
      closeLightbox();
    }
  });

  // Keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') nextItem();
    if (e.key === 'ArrowLeft') prevItem();
  });

  // Touch swipe support (disabled during pinch-zoom / while zoomed)
  let touchStartX = 0;
  let touchEndX = 0;
  let wasMultiTouch = false;
  lightbox.addEventListener('touchstart', (e) => {
    if (e.touches.length > 1) {
      wasMultiTouch = true;
      return;
    }
    wasMultiTouch = false;
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });

  lightbox.addEventListener('touchmove', (e) => {
    if (e.touches.length > 1) wasMultiTouch = true;
  }, { passive: true });

  lightbox.addEventListener('touchend', (e) => {
    if (wasMultiTouch || e.touches.length > 0) return;
    if (lightbox.classList.contains('zoomed')) return;
    if (window.visualViewport && window.visualViewport.scale > 1.05) return;
    touchEndX = e.changedTouches[0].screenX;
    if (touchEndX < touchStartX - 60) nextItem();
    if (touchEndX > touchStartX + 60) prevItem();
  }, { passive: true });

  // Attach click listener to gallery items (deduplicated by full image URL)
  document.querySelectorAll('[data-gallery]').forEach((container) => {
    const items = container.querySelectorAll('[data-full]');
    const galleryData = [];
    const indexByFull = new Map();

    items.forEach((el) => {
      const full = el.getAttribute('data-full');
      let idx = indexByFull.get(full);
      if (idx === undefined) {
        idx = galleryData.length;
        indexByFull.set(full, idx);
        galleryData.push({
          full,
          caption: el.getAttribute('data-caption') || el.querySelector('.gallery-title')?.textContent || el.querySelector('img')?.alt || '',
          captionEn: el.getAttribute('data-caption-en') || '',
          sub: el.getAttribute('data-sub') || el.querySelector('.gallery-sub')?.textContent || '',
          subEn: el.getAttribute('data-sub-en') || ''
        });
      }
      el.addEventListener('click', (e) => {
        e.preventDefault();
        openLightbox(galleryData, idx);
      });
    });
  });

  // Standalone zoomable items
  document.querySelectorAll('.zoomable:not([data-gallery] *)').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const full = el.getAttribute('data-full') || el.src;
      const caption = el.getAttribute('data-caption') || el.alt || '';
      openLightbox([{ full, caption, sub: '' }], 0);
    });
  });
}

// Highlight Active Navigation Link
function highlightActiveNav() {
  const links = document.querySelectorAll('.main-nav a');
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';

  links.forEach((link) => {
    const linkPath = link.getAttribute('href').split('/').pop() || 'index.html';
    if (
      linkPath === currentPath ||
      (currentPath === '' && linkPath === 'index.html') ||
      (currentPath === 'courses.html' && linkPath === 'courses.html') ||
      (currentPath === 'modellaggio.html' && linkPath === 'courses.html')
    ) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
}

// Contact Form Handler
function initContactForm() {
  const form = document.querySelector('.contact-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const btn = form.querySelector('.btn-submit');
    const feedback = form.querySelector('.form-feedback');

    btn.textContent = 'Invio in corso...';
    btn.disabled = true;

    setTimeout(() => {
      btn.textContent = 'Messaggio Inviato';
      if (feedback) {
        feedback.textContent = 'Grazie per il tuo messaggio! Silvana Pincolini ti risponderà al più presto.';
        feedback.className = 'form-feedback success';
      }
      form.reset();
      setTimeout(() => {
        btn.textContent = 'Invia Messaggio';
        btn.disabled = false;
      }, 5000);
    }, 800);
  });
}
