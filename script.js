document.addEventListener('DOMContentLoaded', () => {

  /* ---------- Mobile menu ---------- */
  const hamburger  = document.getElementById('hamburgerBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  const overlay    = document.getElementById('menuOverlay');

  function openMenu(){
    hamburger.classList.add('open');
    hamburger.setAttribute('aria-expanded', 'true');
    mobileMenu.classList.add('open');
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeMenu(){
    hamburger.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    mobileMenu.classList.remove('open');
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }
  hamburger.addEventListener('click', () => {
    mobileMenu.classList.contains('open') ? closeMenu() : openMenu();
  });
  overlay.addEventListener('click', closeMenu);
  document.querySelectorAll('.mobile-nav-link, .mobile-plan-btn').forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  /* ---------- Active nav link on scroll ----------
     This only makes sense on a page where the main nav links are plain
     "#section" in-page anchors (i.e. index.html). On packages.html the
     nav links point to "index.html#services" etc — not a hash by
     itself — and "Packages" is marked active-link directly in that
     page's HTML instead. So: only run this scroll-spy logic when at
     least one nav link is a bare "#..." anchor; otherwise leave
     whatever active-link the page already set alone. */
  const navLinks = document.querySelectorAll('.nav-link');
  const hashNavLinks = document.querySelectorAll('.nav-link[href^="#"]');

  if (hashNavLinks.length > 0) {
    const sections = document.querySelectorAll('main section[id]');
    function setActiveLink(){
      let current = sections[0]?.id;
      const scrollPos = window.scrollY + 140;
      sections.forEach(sec => {
        if (scrollPos >= sec.offsetTop) current = sec.id;
      });
      navLinks.forEach(link => {
        link.classList.toggle('active-link', link.getAttribute('href') === `#${current}`);
      });
    }
    window.addEventListener('scroll', setActiveLink, { passive: true });
    setActiveLink();
  }

  /* ---------- Back to top ---------- */
  const backToTop = document.getElementById('backToTop');
  window.addEventListener('scroll', () => {
    backToTop.classList.toggle('visible', window.scrollY > 500);
  }, { passive: true });
  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ---------- Sticky header shadow ---------- */
  const header = document.getElementById('siteHeader');
  window.addEventListener('scroll', () => {
    header.style.boxShadow = window.scrollY > 8 ? '0 6px 20px rgba(22,40,58,0.08)' : 'none';
  }, { passive: true });

  /* ---------- Footer year ---------- */
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Destination carousel dots (mobile) ---------- */
  const destGrid = document.getElementById('destGrid');
  const destDots = document.getElementById('destDots');
  if (destGrid && destDots) {
    const cards = destGrid.querySelectorAll('.dest-card');
    cards.forEach((_, i) => {
      const dot = document.createElement('span');
      if (i === 0) dot.classList.add('active');
      destDots.appendChild(dot);
    });
    const dots = destDots.querySelectorAll('span');

    destGrid.addEventListener('scroll', () => {
      const cardWidth = cards[0].getBoundingClientRect().width + 16; // gap
      const index = Math.round(destGrid.scrollLeft / cardWidth);
      dots.forEach((d, i) => d.classList.toggle('active', i === index));
    }, { passive: true });

    dots.forEach((dot, i) => {
      dot.addEventListener('click', () => {
        const cardWidth = cards[0].getBoundingClientRect().width + 16;
        destGrid.scrollTo({ left: cardWidth * i, behavior: 'smooth' });
      });
    });
  }

  /* ---------- Scroll reveal ----------
     Two ways an element gets the fade-up effect:
       1) It already has a data-reveal="" attribute written directly in the
          HTML (used on packages.html's big <section class="pkg-destination">
          blocks, so each destination fades in as you scroll to it).
       2) It matches one of the class names below, on any page — those get
          data-reveal added automatically so you never have to hand-edit
          markup just to make a new card animate in.
     Both groups are combined into one Set (removes duplicates) and
     observed by the same IntersectionObserver below. */
  const autoRevealTargets = document.querySelectorAll(
    '.dest-card, .service-card, .why-card, .about-media, .about-content, .contact-content, .contact-media'
  );
  autoRevealTargets.forEach(el => el.setAttribute('data-reveal', ''));
  const revealTargets = document.querySelectorAll('[data-reveal]');

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  revealTargets.forEach(el => io.observe(el));

  /* ---------- Smooth scroll offset for sticky header ----------
     Base offset clears the sticky site header. On packages.html there's
     ALSO a sticky quick-nav pill bar below the header, so we add its
     height too — otherwise a destination's heading would land hidden
     underneath the quick-nav when jumped to. */
  const quicknavEl = document.querySelector('.pkg-quicknav');
  const scrollOffset = 90 + (quicknavEl ? quicknavEl.offsetHeight : 0);

  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');
      if (targetId.length > 1) {
        const target = document.querySelector(targetId);
        if (target) {
          e.preventDefault();
          const top = target.getBoundingClientRect().top + window.scrollY - scrollOffset;
          window.scrollTo({ top, behavior: 'smooth' });
        }
      }
    });
  });

  /* =====================================================================
     INTERACTIVE / MOTION LAYER
     ---------------------------------------------------------------------
     Everything below is additive behaviour that powers the animation
     rules added at the bottom of style.css. Each numbered block is
     independent — comment one out (or delete it) and nothing else breaks.
     A quick "is this a touch device?" check is used so none of the
     mouse-only effects (cursor glow, magnetic buttons) run on phones.
     ===================================================================== */
  const isTouchDevice = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- 1. Cursor glow that follows the mouse -------------------------
     Two floating elements are injected once at the end of <body>:
       #cursorGlow -> big soft radial light
       #cursorDot  -> small dot glued to the pointer, grows over links/buttons
     Position is updated with requestAnimationFrame for smooth 60fps motion. */
  if (!isTouchDevice && !prefersReducedMotion) {
    const glow = document.createElement('div');
    glow.id = 'cursorGlow';
    const dot = document.createElement('div');
    dot.id = 'cursorDot';
    document.body.appendChild(glow);
    document.body.appendChild(dot);

    let mouseX = 0, mouseY = 0;
    let glowActivated = false;

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!glowActivated) {
        glow.classList.add('is-active');
        dot.classList.add('is-active');
        glowActivated = true;
      }
    }, { passive: true });

    window.addEventListener('mouseleave', () => {
      glow.classList.remove('is-active');
      dot.classList.remove('is-active');
      glowActivated = false;
    });

    function renderCursor() {
      // glow uses a little lag for a smoother, softer feel
      const currentLeft = parseFloat(glow.style.left) || mouseX;
      const currentTop = parseFloat(glow.style.top) || mouseY;
      const lerpX = currentLeft + (mouseX - currentLeft) * 0.12;
      const lerpY = currentTop + (mouseY - currentTop) * 0.12;
      glow.style.left = lerpX + 'px';
      glow.style.top = lerpY + 'px';
      // dot follows instantly, no lag
      dot.style.left = mouseX + 'px';
      dot.style.top = mouseY + 'px';
      requestAnimationFrame(renderCursor);
    }
    requestAnimationFrame(renderCursor);

    // grow the dot whenever hovering something clickable
    const hoverTargets = 'a, button, .dest-card, .service-card, .why-card, input, textarea, [role="button"]';
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(hoverTargets)) dot.classList.add('is-hovering');
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(hoverTargets)) dot.classList.remove('is-hovering');
    });
  }

  /* ---- 2. Magnetic buttons --------------------------------------------
     Primary buttons (.btn-primary) drift a few px toward the cursor
     while hovered, then snap back to center on mouse-leave. Subtle —
     capped at 8px of movement so it never feels like it's fighting you. */
  if (!isTouchDevice && !prefersReducedMotion) {
    document.querySelectorAll('.btn-primary').forEach((btn) => {
      const strength = 14; // max px of pull toward the cursor
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width - 0.5;
        const relY = (e.clientY - rect.top) / rect.height - 0.5;
        btn.style.transform = `translate(${relX * strength}px, ${relY * strength}px)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  /* ---- 3. Staggered scroll-reveal --------------------------------------
     Cards inside the same grid/row get a small increasing delay so they
     cascade in one after another instead of all fading in at once.
     Groups are re-declared here (rather than re-using the earlier
     revealTargets list) purely so we can index within each parent. */
  const staggerGroups = document.querySelectorAll('.dest-grid, .services-grid, .why-grid');
  staggerGroups.forEach((group) => {
    Array.from(group.children).forEach((child, i) => {
      child.style.setProperty('--reveal-delay', `${Math.min(i * 90, 360)}ms`);
    });
  });

  /* ---- 4. Hero parallax on scroll ---------------------------------------
     Moves the hero background a little slower than the page scroll for a
     subtle sense of depth. Targets the .hero-slides wrapper (which holds
     every crossfading slide) so it keeps working now that the hero has
     multiple stacked images instead of one. Capped and only runs near the
     top of the page so it never affects layout further down. */
  const heroSlides = document.querySelector('.hero-slides') || document.querySelector('.hero-media-img');
  if (heroSlides && !prefersReducedMotion) {
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      if (y < window.innerHeight) {
        heroSlides.style.transform = `translateY(${y * 0.18}px) scale(1.05)`;
      }
    }, { passive: true });
  }

  /* =====================================================================
     PRELOADER
     ---------------------------------------------------------------------
     #preloader (a full-screen flight-path animation, markup + styling in
     style.css) is faded out and removed once everything has finished
     loading. A safety timeout guarantees it never gets stuck on a slow
     connection or a stalled asset. */
  const preloader = document.getElementById('preloader');
  if (preloader) {
    let preloaderHidden = false;
    const hidePreloader = () => {
      if (preloaderHidden) return;
      preloaderHidden = true;
      preloader.classList.add('is-hidden');
      setTimeout(() => preloader.remove(), 600);
    };
    window.addEventListener('load', hidePreloader);
    setTimeout(hidePreloader, 2500); // safety net so it never hangs
  }

  /* =====================================================================
     HERO BACKGROUND SLIDER
     ---------------------------------------------------------------------
     Crossfades between the <img class="hero-slide"> elements stacked
     inside .hero-slides. Builds matching dot indicators and lets the
     visitor click a dot to jump straight to that slide; otherwise it
     auto-advances on a timer. */
  const heroSlideEls = document.querySelectorAll('.hero-slide');
  const heroDotsWrap = document.getElementById('heroDots');
  if (heroSlideEls.length > 1) {
    let heroIndex = 0;
    let heroTimer = null;

    if (heroDotsWrap) {
      heroSlideEls.forEach((_, i) => {
        const dot = document.createElement('button');
        dot.setAttribute('aria-label', `Show slide ${i + 1}`);
        if (i === 0) dot.classList.add('is-active');
        dot.addEventListener('click', () => goToHeroSlide(i));
        heroDotsWrap.appendChild(dot);
      });
    }
    const heroDotEls = heroDotsWrap ? heroDotsWrap.querySelectorAll('button') : [];

    function goToHeroSlide(i) {
      heroSlideEls[heroIndex].classList.remove('is-active');
      heroDotEls[heroIndex]?.classList.remove('is-active');
      heroIndex = i;
      heroSlideEls[heroIndex].classList.add('is-active');
      heroDotEls[heroIndex]?.classList.add('is-active');
    }
    function nextHeroSlide() {
      goToHeroSlide((heroIndex + 1) % heroSlideEls.length);
    }
    if (!prefersReducedMotion) {
      heroTimer = setInterval(nextHeroSlide, 5000);
    }
  }

  /* =====================================================================
     EXCLUSIVE FARES POPUP (Dubai / Qatar / Oman / Saudi / Bahrain)
     ---------------------------------------------------------------------
     Shown once per browser session, a couple of seconds after the
     homepage finishes loading, so it doesn't fight with the preloader or
     feel like it ambushes the visitor. Closeable via the X button,
     clicking the dark overlay, the "Maybe later" link, or Escape. */
  const faresOverlay = document.getElementById('faresPopup');
  if (faresOverlay) {
    const openFaresPopup = () => {
      if (sessionStorage.getItem('skytravFaresPopupShown')) return;
      faresOverlay.classList.add('is-open');
      faresOverlay.setAttribute('aria-hidden', 'false');
      sessionStorage.setItem('skytravFaresPopupShown', '1');
    };
    const closeFaresPopup = () => {
      faresOverlay.classList.remove('is-open');
      faresOverlay.setAttribute('aria-hidden', 'true');
    };
    document.querySelectorAll('[data-fares-close]').forEach(el => {
      el.addEventListener('click', closeFaresPopup);
    });
    faresOverlay.addEventListener('click', (e) => {
      if (e.target === faresOverlay) closeFaresPopup();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeFaresPopup();
    });
    setTimeout(openFaresPopup, 3300); // fires after the preloader's own 2.5s safety-net + fade have fully cleared
  }

});
