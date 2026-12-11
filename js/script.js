/* =========================================================================
   Skytrav — shared site script (every page)
   ---------------------------------------------------------------------
   Plain JavaScript, no libraries. Loaded with `defer`.
     1. Mobile menu (focus-friendly, Escape to close)
     2. Header shadow, back-to-top, footer year   (one rAF-throttled scroll handler)
     3. Homepage scroll-spy for in-page nav links
     4. Destination carousel dots (mobile)
     5. Scroll reveal (IntersectionObserver, skipped for reduced motion)
     6. Smooth in-page anchors that clear the sticky header
     7. Hero slider (second slide loads only after the page has loaded)
     8. Homepage trip finder -> jumps to the chosen package
     9. Exclusive-fares popup (once per session, focus-trapped, Escape/overlay close)
   ========================================================================= */
(() => {
  const doc = document.documentElement;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Mobile menu ---------- */
  const hamburger  = document.getElementById('hamburgerBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  const overlay    = document.getElementById('menuOverlay');

  function setMenu(open) {
    if (!hamburger || !mobileMenu) return;
    hamburger.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mobileMenu.classList.toggle('open', open);
    overlay && overlay.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      const first = mobileMenu.querySelector('a');
      first && first.focus({ preventScroll: true });
    }
  }
  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', () => setMenu(!mobileMenu.classList.contains('open')));
    overlay && overlay.addEventListener('click', () => setMenu(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileMenu.classList.contains('open')) {
        setMenu(false);
        hamburger.focus();
      }
    });
    mobileMenu.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
    // close the panel if the window grows to desktop width while it is open
    window.matchMedia('(min-width: 901px)').addEventListener('change', (mq) => { if (mq.matches) setMenu(false); });
  }

  /* ---------- 2/3. One scroll handler for header, back-to-top and scroll-spy ---------- */
  const header = document.getElementById('siteHeader');
  const backToTop = document.getElementById('backToTop');
  const navLinks = document.querySelectorAll('.nav-link');
  const hasHashNav = document.querySelector('.nav-link[href^="#"]') !== null;
  const spySections = hasHashNav ? Array.from(document.querySelectorAll('main section[id]')) : [];

  function onScroll() {
    const y = window.scrollY;
    header && header.classList.toggle('is-scrolled', y > 8);
    backToTop && backToTop.classList.toggle('visible', y > 600);
    if (spySections.length) {
      let current = spySections[0].id;
      const pos = y + (header ? header.offsetHeight : 80) + 60;
      spySections.forEach((sec) => { if (pos >= sec.offsetTop) current = sec.id; });
      navLinks.forEach((link) => {
        const href = link.getAttribute('href');
        if (href.startsWith('#')) link.classList.toggle('active-link', href === `#${current}` || (href === '#home' && !document.querySelector(`.nav-link[href="#${current}"]`)));
      });
    }
  }
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { onScroll(); ticking = false; });
  }, { passive: true });
  onScroll();

  backToTop && backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });

  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- 4. Destination carousel dots (mobile) ---------- */
  const destGrid = document.getElementById('destGrid');
  const destDots = document.getElementById('destDots');
  if (destGrid && destDots) {
    const cards = destGrid.querySelectorAll('.dest-card');
    cards.forEach((_, i) => {
      const dot = document.createElement('span');
      if (i === 0) dot.classList.add('active');
      dot.addEventListener('click', () => {
        destGrid.scrollTo({ left: cards[i].offsetLeft - destGrid.offsetLeft - parseFloat(getComputedStyle(destGrid).paddingLeft), behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      });
      destDots.appendChild(dot);
    });
    const dots = destDots.querySelectorAll('span');
    let dotTick = false;
    destGrid.addEventListener('scroll', () => {
      if (dotTick) return;
      dotTick = true;
      requestAnimationFrame(() => {
        const step = cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : 1;
        const index = Math.min(cards.length - 1, Math.round(destGrid.scrollLeft / step));
        dots.forEach((d, i) => d.classList.toggle('active', i === index));
        dotTick = false;
      });
    }, { passive: true });
  }

  /* ---------- 5. Scroll reveal ----------
     Elements with data-reveal in the HTML, plus the card classes below,
     fade up once as they enter the viewport. Cards in the same grid get a
     small cascading delay. Nothing is hidden without JS or with reduced motion. */
  const autoReveal = document.querySelectorAll(
    '.dest-card, .service-card, .why-card, .feature-card, .finder-card, .about-media, .about-content, .offer-band, .contact-content, .contact-media, .quick-contact-card'
  );
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    autoReveal.forEach((el) => el.setAttribute('data-reveal', ''));
    document.querySelectorAll('.dest-grid, .svc-cards, .why-grid, .feature-grid, .finder-grid, .quick-contact').forEach((group) => {
      Array.from(group.children).forEach((child, i) => child.style.setProperty('--reveal-delay', `${Math.min(i * 70, 280)}ms`));
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
  } else {
    document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('in-view'));
  }

  /* ---------- 6. Smooth in-page anchors that clear the sticky header ----------
     On packages/services there is also a sticky quick-nav below the header. */
  function headerOffset() {
    const q = document.querySelector('.pkg-quicknav');
    return (header ? header.offsetHeight : 80) + 12 + (q ? q.offsetHeight : 0);
  }
  window.skytravScrollTo = (target) => {
    const top = target.getBoundingClientRect().top + window.scrollY - headerOffset();
    window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };
  document.addEventListener('click', (e) => {
    const anchor = e.target.closest('a[href^="#"]');
    if (!anchor) return;
    const id = anchor.getAttribute('href');
    if (id.length < 2) return;
    const target = document.getElementById(id.slice(1));
    if (!target) return;
    e.preventDefault();
    window.skytravScrollTo(target);
    history.replaceState(null, '', id);
  });
  // arriving from another page with a #hash: correct for the sticky header once layout settles
  if (location.hash.length > 1) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) window.addEventListener('load', () => window.skytravScrollTo(target), { once: true });
  }

  /* ---------- 7. Hero slider ----------
     The first slide is the LCP image (loaded eagerly). The second has its
     sources in data-srcset/data-src and only starts downloading after the
     page has finished loading, so it never competes with the first. */
  const slides = document.querySelectorAll('.hero-slide');
  const heroDotsWrap = document.getElementById('heroDots');
  if (slides.length > 1) {
    let index = 0;
    let timer = null;
    const dotEls = [];

    const loadSlide = (img) => {
      if (img.dataset.loaded) return;
      img.parentElement.querySelectorAll('source[data-srcset]').forEach((s) => { s.srcset = s.dataset.srcset; });
      if (img.dataset.srcset) img.srcset = img.dataset.srcset;
      if (img.dataset.src) img.src = img.dataset.src;
      img.dataset.loaded = '1';
    };
    const go = (i) => {
      loadSlide(slides[i]);
      slides[index].classList.remove('is-active');
      dotEls[index] && dotEls[index].classList.remove('is-active');
      dotEls[index] && dotEls[index].setAttribute('aria-current', 'false');
      index = i;
      slides[index].classList.add('is-active');
      dotEls[index] && dotEls[index].classList.add('is-active');
      dotEls[index] && dotEls[index].setAttribute('aria-current', 'true');
    };
    const start = () => {
      if (prefersReducedMotion) return;
      clearInterval(timer);
      timer = setInterval(() => go((index + 1) % slides.length), 6000);
    };

    if (heroDotsWrap) {
      slides.forEach((_, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.setAttribute('aria-label', `Show slide ${i + 1}`);
        dot.setAttribute('aria-current', i === 0 ? 'true' : 'false');
        if (i === 0) dot.classList.add('is-active');
        dot.addEventListener('click', () => { go(i); start(); });
        heroDotsWrap.appendChild(dot);
        dotEls.push(dot);
      });
    }
    window.addEventListener('load', () => {
      setTimeout(() => { slides.forEach(loadSlide); start(); }, 1500);
    }, { once: true });
    // pause while the tab is hidden (no work in background tabs)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearInterval(timer); else start();
    });
  }

  /* ---------- 8. Homepage trip finder ---------- */
  const finder = document.getElementById('tripFinder');
  if (finder) {
    finder.addEventListener('submit', (e) => {
      e.preventDefault();
      const dest = finder.querySelector('[name="where"]').value;
      window.location.href = dest ? `packages.html#${dest}` : 'packages.html';
    });
  }

  /* ---------- 9. Exclusive fares popup ---------- */
  const faresOverlay = document.getElementById('faresPopup');
  if (faresOverlay) {
    let lastFocus = null;
    const focusables = () => faresOverlay.querySelectorAll('a[href], button:not([disabled])');
    const open = () => {
      if (sessionStorage.getItem('skytravFaresPopupShown')) return;
      if (mobileMenu && mobileMenu.classList.contains('open')) return;
      lastFocus = document.activeElement;
      faresOverlay.classList.add('is-open');
      faresOverlay.setAttribute('aria-hidden', 'false');
      sessionStorage.setItem('skytravFaresPopupShown', '1');
      // wait until the overlay is visible, otherwise focus() is ignored
      setTimeout(() => {
        const f = focusables();
        f.length && f[0].focus({ preventScroll: true });
      }, 60);
    };
    const close = () => {
      if (!faresOverlay.classList.contains('is-open')) return;
      faresOverlay.classList.remove('is-open');
      faresOverlay.setAttribute('aria-hidden', 'true');
      lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
    };
    faresOverlay.querySelectorAll('[data-fares-close]').forEach((el) => el.addEventListener('click', close));
    faresOverlay.addEventListener('click', (e) => { if (e.target === faresOverlay) close(); });
    document.addEventListener('keydown', (e) => {
      if (!faresOverlay.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        const f = Array.from(focusables());
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    // shown after the visitor has had time to see the page, never on load
    setTimeout(open, 6000);
  }

  doc.classList.add('js-ready');
})();
