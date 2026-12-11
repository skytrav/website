/* =========================================================================
   Skytrav — Packages page script (packages.html only)
   ---------------------------------------------------------------------
   script.js (loaded first) handles the shared header/menu/anchors. This
   file adds the page's own interactive parts:
     1. Variant tabs        -> switch between "4N/5D" / "5N/6D" itineraries
     2. Season tabs         -> switch between seasonal price tables
     3. Accordion           -> expand/collapse each itinerary day
     4. Enquiry buttons     -> quote link + WhatsApp message naming the package
     5. Destination finder  -> region filter chips
     6. Quick-nav scroll-spy (keeps the active pill in view on phones)
   ========================================================================= */
document.addEventListener('DOMContentLoaded', () => {
  const WHATSAPP = 'https://wa.me/916235741030';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let uid = 0;
  const ensureId = (el, prefix) => el.id || (el.id = `${prefix}-${++uid}`);

  /* ---------- 1/2. Tabs (variant + season) with proper tab semantics ---------- */
  function setupTabs(group, btnSel, panelSel, scopeEl, onChange) {
    const buttons = Array.from(group.querySelectorAll(btnSel));
    group.setAttribute('role', 'tablist');
    buttons.forEach((btn) => {
      const panel = scopeEl.querySelector('#' + btn.dataset.target);
      if (!panel) return;
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-controls', panel.id);
      ensureId(btn, 'tab');
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', btn.id);
      const active = btn.classList.contains('is-active');
      btn.setAttribute('aria-selected', String(active));
      btn.tabIndex = active ? 0 : -1;
    });
    const activate = (btn, focus) => {
      const panel = scopeEl.querySelector('#' + btn.dataset.target);
      if (!panel) return;
      buttons.forEach((b) => {
        b.classList.remove('is-active');
        b.setAttribute('aria-selected', 'false');
        b.tabIndex = -1;
      });
      scopeEl.querySelectorAll(panelSel).forEach((p) => {
        // only touch panels that belong to this tab group
        if (buttons.some((b) => b.dataset.target === p.id)) p.classList.remove('is-active');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');
      btn.tabIndex = 0;
      panel.classList.add('is-active');
      if (focus) btn.focus();
      btn.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
      onChange && onChange(btn, panel);
    };
    buttons.forEach((btn, i) => {
      btn.addEventListener('click', () => activate(btn));
      btn.addEventListener('keydown', (e) => {
        let next = null;
        if (e.key === 'ArrowRight') next = buttons[(i + 1) % buttons.length];
        if (e.key === 'ArrowLeft') next = buttons[(i - 1 + buttons.length) % buttons.length];
        if (e.key === 'Home') next = buttons[0];
        if (e.key === 'End') next = buttons[buttons.length - 1];
        if (next) { e.preventDefault(); activate(next, true); }
      });
    });
  }

  document.querySelectorAll('.pkg-variant-tabs').forEach((group) => {
    const destination = group.closest('.pkg-destination');
    setupTabs(group, '.pkg-tab-btn', '.pkg-variant-panel', destination, (btn, panel) => {
      openFirstDay(panel);
    });
  });
  document.querySelectorAll('.pkg-season-tabs').forEach((group) => {
    setupTabs(group, '.pkg-season-btn', '.pkg-season-panel', group.parentElement);
  });

  /* ---------- 3. Day-by-day itinerary accordion ---------- */
  function setOpen(item, open) {
    const header = item.querySelector('.accordion-header');
    const body = item.querySelector('.accordion-body');
    const inner = body.querySelector('.accordion-body-inner');
    item.classList.toggle('is-open', open);
    header.setAttribute('aria-expanded', String(open));
    body.style.maxHeight = open ? inner.scrollHeight + 'px' : null;
  }
  document.querySelectorAll('.accordion-item').forEach((item) => {
    const header = item.querySelector('.accordion-header');
    const body = item.querySelector('.accordion-body');
    header.type = 'button';
    ensureId(header, 'day');
    header.setAttribute('aria-controls', ensureId(body, 'day-body'));
    header.setAttribute('aria-expanded', 'false');
    body.setAttribute('role', 'region');
    body.setAttribute('aria-labelledby', header.id);
    const icon = header.querySelector('.accordion-icon');
    icon && icon.setAttribute('aria-hidden', 'true');

    header.addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');
      item.closest('.accordion').querySelectorAll('.accordion-item.is-open').forEach((other) => {
        if (other !== item) setOpen(other, false);
      });
      setOpen(item, willOpen);
    });
  });
  // keep open panels sized correctly when text reflows (rotation, resize)
  window.addEventListener('resize', () => {
    document.querySelectorAll('.accordion-item.is-open').forEach((item) => setOpen(item, true));
  }, { passive: true });

  // Day 1 of each visible itinerary starts open so the page never looks empty.
  function openFirstDay(scope) {
    scope.querySelectorAll('.accordion').forEach((acc) => {
      if (acc.querySelector('.accordion-item.is-open')) {
        acc.querySelectorAll('.accordion-item.is-open').forEach((i) => setOpen(i, true)); // re-measure
        return;
      }
      const first = acc.querySelector('.accordion-item');
      first && setOpen(first, true);
    });
  }
  document.querySelectorAll('.pkg-variant-panel.is-active').forEach(openFirstDay);
  // destinations without variant tabs (single itinerary)
  document.querySelectorAll('.pkg-destination').forEach((d) => {
    if (!d.querySelector('.pkg-variant-panel')) openFirstDay(d);
  });

  /* ---------- 4. Enquiry buttons ----------
     Each quote card gets the package name, a "Get a Custom Quote" link that
     carries the package to the contact form, and a WhatsApp button with a
     pre-filled message. Both follow the currently selected itinerary tab. */
  const clean = (s) => s.replace(/\s+/g, ' ').trim();
  document.querySelectorAll('.pkg-cta-card').forEach((card) => {
    const destination = card.closest('.pkg-destination');
    if (!destination) return;
    const title = clean(destination.querySelector('.pkg-dest-head .section-title').textContent);
    const panel = card.closest('.pkg-variant-panel');
    const tab = panel ? destination.querySelector(`.pkg-tab-btn[data-target="${panel.id}"]`) : null;
    const pkgName = tab ? `${title} (${clean(tab.textContent)})` : title;

    const quote = card.querySelector('a.btn');
    if (!quote) return;
    quote.href = `contact.html?package=${encodeURIComponent(pkgName)}#enquiryForm`;

    const label = document.createElement('span');
    label.className = 'pkg-cta-for';
    label.textContent = tab ? clean(tab.textContent) : title;
    card.insertBefore(label, card.firstChild);

    const wa = document.createElement('a');
    wa.className = 'btn btn-whatsapp';
    wa.target = '_blank';
    wa.rel = 'noopener noreferrer';
    wa.href = `${WHATSAPP}?text=${encodeURIComponent(`Hi Skytrav! I'm interested in the ${pkgName} package. Could you share availability and a quote?`)}`;
    wa.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2c-5.5 0-9.96 4.46-9.96 9.96 0 1.76.46 3.48 1.34 5L2 22l5.2-1.36a9.94 9.94 0 0 0 4.84 1.23h.01c5.5 0 9.96-4.46 9.96-9.96S17.54 2 12.04 2zm0 18.2h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.22 8.22 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.83 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.55-3.7 8.23-8.24 8.23z"/></svg> Enquire on WhatsApp';

    const actions = document.createElement('div');
    actions.className = 'pkg-cta-actions';
    quote.replaceWith(actions);
    actions.append(quote, wa);
  });

  /* ---------- 5. Destination finder: region chips ---------- */
  const chips = document.querySelectorAll('.finder-chip');
  const finderCards = document.querySelectorAll('.finder-card');
  const status = document.getElementById('finderStatus');
  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const f = chip.dataset.filter;
      chips.forEach((c) => {
        c.classList.toggle('is-active', c === chip);
        c.setAttribute('aria-pressed', String(c === chip));
      });
      let shown = 0;
      finderCards.forEach((card) => {
        const match = f === 'all' || card.dataset.region === f;
        card.hidden = !match;
        if (match) {
          shown++;
          if (!reduceMotion) {
            card.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
          }
        }
      });
      if (status) status.textContent = `${shown} destination${shown === 1 ? '' : 's'} shown`;
    });
  });

  /* ---------- 6. Quick-nav scroll-spy ---------- */
  const quicknavLinks = document.querySelectorAll('.pkg-quicknav-link');
  const sections = Array.from(document.querySelectorAll('.pkg-destination[id]'));
  let lastId = null;
  function spy() {
    const quicknav = document.querySelector('.pkg-quicknav');
    const header = document.getElementById('siteHeader');
    const pos = window.scrollY + (header ? header.offsetHeight : 80) + (quicknav ? quicknav.offsetHeight : 60) + 40;
    let current = null;
    sections.forEach((s) => { if (pos >= s.offsetTop) current = s.id; });
    if (current === lastId) return;
    lastId = current;
    quicknavLinks.forEach((link) => {
      const on = link.getAttribute('href') === `#${current}`;
      link.classList.toggle('is-active', on);
      if (on) {
        link.setAttribute('aria-current', 'true');
        // keep the active pill visible in the horizontal strip without moving the page
        const list = link.parentElement;
        const left = link.offsetLeft - list.clientWidth / 2 + link.clientWidth / 2;
        list.scrollTo({ left, behavior: reduceMotion ? 'auto' : 'smooth' });
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { spy(); ticking = false; });
  }, { passive: true });
  spy();
});
