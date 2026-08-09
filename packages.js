/* =========================================================================
   SkyTrav — Packages Page Script
   ---------------------------------------------------------------------
   This file only runs on packages.html. script.js (loaded before this
   file) already handles the shared header/mobile-menu/back-to-top/
   cursor-glow behaviour, so this file focuses purely on the page's own
   interactive parts:
     1. Variant tabs      -> switch between "4N/5D" / "5N/6D" etc.
     2. Season tabs       -> switch between seasonal price tables
     3. Accordion          -> expand/collapse each day of an itinerary
     4. Quick-nav scroll-spy -> highlights the current destination pill
   ========================================================================= */
document.addEventListener('DOMContentLoaded', () => {

  /* ---------- 1. Variant tabs (per destination) ---------- */
  // Each destination section has its own set of .pkg-tab-btn buttons.
  // We scope the query to the closest .pkg-destination so clicking a tab
  // in "Rajasthan" never touches the panels inside "Kashmir".
  document.querySelectorAll('.pkg-variant-tabs').forEach((tabGroup) => {
    const destination = tabGroup.closest('.pkg-destination');
    const buttons = tabGroup.querySelectorAll('.pkg-tab-btn');

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target');
        const targetPanel = destination.querySelector('#' + targetId);
        if (!targetPanel) return;

        // deactivate every button + panel in this destination only
        buttons.forEach((b) => b.classList.remove('is-active'));
        destination.querySelectorAll('.pkg-variant-panel').forEach((p) => p.classList.remove('is-active'));

        // activate the clicked one
        btn.classList.add('is-active');
        targetPanel.classList.add('is-active');
      });
    });
  });

  /* ---------- 2. Seasonal price-table tabs ---------- */
  // Used where a package has different rates for "Seasonal" vs "Off Season"
  // (e.g. Manali/Kasol, Kashmir). Same scoped-click pattern as above.
  document.querySelectorAll('.pkg-season-tabs').forEach((tabGroup) => {
    const wrapper = tabGroup.parentElement;
    const buttons = tabGroup.querySelectorAll('.pkg-season-btn');

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target');
        const targetPanel = wrapper.querySelector('#' + targetId);
        if (!targetPanel) return;

        buttons.forEach((b) => b.classList.remove('is-active'));
        wrapper.querySelectorAll('.pkg-season-panel').forEach((p) => p.classList.remove('is-active'));

        btn.classList.add('is-active');
        targetPanel.classList.add('is-active');
      });
    });
  });

  /* ---------- 3. Day-by-day itinerary accordion ---------- */
  document.querySelectorAll('.accordion-item').forEach((item) => {
    const header = item.querySelector('.accordion-header');
    const body = item.querySelector('.accordion-body');
    const inner = body.querySelector('.accordion-body-inner');

    header.addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');

      // close every OTHER day within the same accordion (keeps the list tidy)
      const accordion = item.closest('.accordion');
      accordion.querySelectorAll('.accordion-item.is-open').forEach((openItem) => {
        if (openItem !== item) {
          openItem.classList.remove('is-open');
          openItem.querySelector('.accordion-body').style.maxHeight = null;
        }
      });

      // toggle the clicked day
      if (isOpen) {
        item.classList.remove('is-open');
        body.style.maxHeight = null;
      } else {
        item.classList.add('is-open');
        body.style.maxHeight = inner.scrollHeight + 'px';
      }
    });
  });

  // Day 1 of every itinerary starts open so the page doesn't look empty on load.
  document.querySelectorAll('.accordion').forEach((accordion) => {
    const firstItem = accordion.querySelector('.accordion-item');
    if (firstItem) {
      firstItem.classList.add('is-open');
      const body = firstItem.querySelector('.accordion-body');
      const inner = body.querySelector('.accordion-body-inner');
      body.style.maxHeight = inner.scrollHeight + 'px';
    }
  });

  /* ---------- 4. Quick-nav scroll-spy ---------- */
  const quicknavLinks = document.querySelectorAll('.pkg-quicknav-link');
  const destinationSections = document.querySelectorAll('.pkg-destination[id]');

  function highlightQuicknav() {
    let currentId = destinationSections[0]?.id;
    const scrollPos = window.scrollY + 220; // roughly header + quicknav + a little buffer

    destinationSections.forEach((section) => {
      if (scrollPos >= section.offsetTop) currentId = section.id;
    });

    quicknavLinks.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('href') === `#${currentId}`);
    });
  }
  window.addEventListener('scroll', highlightQuicknav, { passive: true });
  highlightQuicknav();

});
