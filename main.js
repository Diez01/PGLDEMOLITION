(() => {
  'use strict';

  document.documentElement.classList.add('js-ready');

  /* ------------------------------------------------------------------------
     Sticky Header & Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  const header = document.getElementById('site-header');
  const navToggle = document.getElementById('nav-toggle');
  const navMenu = document.getElementById('nav-menu');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));

  const setMenuOpen = (isOpen) => {
    if (!navToggle || !navMenu) return;
    navToggle.setAttribute('aria-expanded', String(isOpen));
    navToggle.setAttribute(
      'aria-label',
      isOpen ? 'Close navigation menu' : 'Open navigation menu'
    );
    navMenu.classList.toggle('is-open', isOpen);
  };

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const next = navToggle.getAttribute('aria-expanded') !== 'true';
      setMenuOpen(next);
    });

    navMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && navMenu.classList.contains('is-open')) {
        setMenuOpen(false);
        navToggle.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (
        navMenu.classList.contains('is-open') &&
        !navMenu.contains(event.target) &&
        !navToggle.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    });
  }

  const updateHeaderScroll = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  updateHeaderScroll();
  window.addEventListener('scroll', updateHeaderScroll, { passive: true });

  /* Active Nav Highlight on Scroll */
  const trackedSections = navLinks
    .map((link) => {
      const targetId = link.getAttribute('href');
      if (!targetId || !targetId.startsWith('#')) return null;
      const el = document.querySelector(targetId);
      return el ? { link, el } : null;
    })
    .filter(Boolean);

  if ('IntersectionObserver' in window && trackedSections.length > 0) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((l) => l.classList.remove('is-active'));
          const match = trackedSections.find((item) => item.el === entry.target);
          if (match) match.link.classList.add('is-active');
        });
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
    );
    trackedSections.forEach(({ el }) => sectionObserver.observe(el));
  }

  /* ------------------------------------------------------------------------
     Project Showcase Carousel (Buttons, Thumbnails, Keyboard & Touch Swipe)
     ------------------------------------------------------------------------ */
  const carousel = document.getElementById('project-carousel');
  if (carousel) {
    const slides = Array.from(carousel.querySelectorAll('.carousel-slide'));
    const thumbs = Array.from(carousel.querySelectorAll('.carousel-thumb'));
    const prevBtn = document.getElementById('carousel-prev');
    const nextBtn = document.getElementById('carousel-next');
    const stage = carousel.querySelector('.carousel-stage');

    let activeIndex = 0;
    let autoplayTimer = null;
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const showSlide = (nextIndex) => {
      const total = slides.length;
      activeIndex = ((nextIndex % total) + total) % total;

      slides.forEach((slide, idx) => {
        slide.classList.toggle('is-active', idx === activeIndex);
      });

      thumbs.forEach((thumb, idx) => {
        const isCurrent = idx === activeIndex;
        thumb.classList.toggle('is-active', isCurrent);
        thumb.setAttribute('aria-selected', String(isCurrent));
      });
    };

    const startAutoplay = () => {
      if (prefersReducedMotion || autoplayTimer) return;
      autoplayTimer = window.setInterval(() => showSlide(activeIndex + 1), 6000);
    };

    const stopAutoplay = () => {
      if (!autoplayTimer) return;
      window.clearInterval(autoplayTimer);
      autoplayTimer = null;
    };

    const resetAutoplay = () => {
      stopAutoplay();
      startAutoplay();
    };

    prevBtn?.addEventListener('click', () => {
      showSlide(activeIndex - 1);
      resetAutoplay();
    });

    nextBtn?.addEventListener('click', () => {
      showSlide(activeIndex + 1);
      resetAutoplay();
    });

    thumbs.forEach((thumb) => {
      thumb.addEventListener('click', () => {
        const target = Number(thumb.dataset.target);
        if (!Number.isNaN(target)) {
          showSlide(target);
          resetAutoplay();
        }
      });
    });

    carousel.addEventListener('mouseenter', stopAutoplay);
    carousel.addEventListener('mouseleave', startAutoplay);
    carousel.addEventListener('focusin', stopAutoplay);
    carousel.addEventListener('focusout', startAutoplay);

    carousel.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        showSlide(activeIndex - 1);
        resetAutoplay();
      } else if (event.key === 'ArrowRight') {
        showSlide(activeIndex + 1);
        resetAutoplay();
      }
    });

    /* Touch swipe support for mobile */
    if (stage) {
      let touchStartX = 0;
      let touchDeltaX = 0;

      stage.addEventListener(
        'touchstart',
        (event) => {
          touchStartX = event.touches[0].clientX;
          touchDeltaX = 0;
          stopAutoplay();
        },
        { passive: true }
      );

      stage.addEventListener(
        'touchmove',
        (event) => {
          touchDeltaX = event.touches[0].clientX - touchStartX;
        },
        { passive: true }
      );

      stage.addEventListener('touchend', () => {
        if (Math.abs(touchDeltaX) > 45) {
          showSlide(activeIndex + (touchDeltaX < 0 ? 1 : -1));
        }
        startAutoplay();
      });
    }

    startAutoplay();
  }

  /* ------------------------------------------------------------------------
     Pre-select Service in Quote Form from Service Cards
     ------------------------------------------------------------------------ */
  const serviceSelect = document.getElementById('quote-service');
  document.querySelectorAll('[data-service-select]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const value = trigger.getAttribute('data-service-select');
      if (serviceSelect && value) {
        serviceSelect.value = value;
      }
    });
  });

  /* ------------------------------------------------------------------------
     Quote Form Validation & Submission (Netlify-compatible + Local Feedback)
     ------------------------------------------------------------------------ */
  const quoteForm = document.getElementById('quote-form');
  const quoteStatus = document.getElementById('quote-status');

  if (quoteForm && quoteStatus) {
    const showStatus = (type, message) => {
      quoteStatus.textContent = message;
      quoteStatus.className = `form-status is-visible is-${type}`;
    };

    quoteForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      const nameInput = quoteForm.elements.namedItem('name');
      const phoneInput = quoteForm.elements.namedItem('phone');
      const emailInput = quoteForm.elements.namedItem('email');
      const serviceInput = quoteForm.elements.namedItem('service');
      const detailsInput = quoteForm.elements.namedItem('details');

      const name = nameInput?.value.trim() || '';
      const phone = phoneInput?.value.trim() || '';
      const email = emailInput?.value.trim() || '';
      const service = serviceInput?.value.trim() || '';
      const details = detailsInput?.value.trim() || '';

      if (!name || !phone || !email || !service || !details) {
        showStatus('error', 'Please complete all required fields before sending your request.');
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showStatus('error', 'Please enter a valid email address.');
        emailInput?.focus();
        return;
      }

      const submitBtn = document.getElementById('quote-submit');
      if (submitBtn) submitBtn.disabled = true;

      const formData = new FormData(quoteForm);
      const isNetlifyHost =
        window.location.hostname.endsWith('netlify.app') ||
        (window.location.protocol.startsWith('http') &&
          window.location.hostname !== 'localhost' &&
          window.location.hostname !== '127.0.0.1');

      try {
        if (isNetlifyHost) {
          const response = await fetch('/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams(formData).toString(),
          });
          if (!response.ok) throw new Error('Submission failed');
        }

        quoteForm.reset();
        showStatus(
          'success',
          'Thank you! Your estimate request has been received. Our team will contact you shortly.'
        );
      } catch {
        showStatus(
          'error',
          'We could not submit the form right now. Please call us directly or try again.'
        );
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  /* ------------------------------------------------------------------------
     Subtle Scroll Reveal
     ------------------------------------------------------------------------ */
  const revealElements = Array.from(document.querySelectorAll('[data-reveal]'));
  if ('IntersectionObserver' in window && revealElements.length > 0) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
    revealElements.forEach((el) => revealObserver.observe(el));
  } else {
    revealElements.forEach((el) => el.classList.add('is-revealed'));
  }
})();
