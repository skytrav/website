/* =========================================================================
   Skytrav — Services / About / Contact page script
   ---------------------------------------------------------------------
   Loaded after script.js on services.html, about.html and contact.html.
     1. Quick-nav scroll-spy (services.html)
     2. Enquiry form (contact.html): validation -> pre-filled WhatsApp message
        - "?package=…" in the URL (from a package's "Get a Custom Quote"
          button) pre-selects Holiday Package and fills in the message.
   ========================================================================= */
document.addEventListener('DOMContentLoaded', () => {
  const WHATSAPP = 'https://wa.me/916235741030';

  /* ---------- 1. Quick-nav scroll-spy (services.html) ---------- */
  const quicknavLinks = document.querySelectorAll('.pkg-quicknav-link');
  const svcSections = Array.from(document.querySelectorAll('.svc-block[id]'));
  if (quicknavLinks.length && svcSections.length) {
    let ticking = false;
    const spy = () => {
      const header = document.getElementById('siteHeader');
      const quicknav = document.querySelector('.pkg-quicknav');
      const pos = window.scrollY + (header ? header.offsetHeight : 80) + (quicknav ? quicknav.offsetHeight : 60) + 40;
      let current = svcSections[0].id;
      svcSections.forEach((s) => { if (pos >= s.offsetTop) current = s.id; });
      quicknavLinks.forEach((link) => link.classList.toggle('is-active', link.getAttribute('href') === `#${current}`));
    };
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { spy(); ticking = false; });
    }, { passive: true });
    spy();
  }

  /* ---------- 2. Enquiry form -> WhatsApp (contact.html) ----------
     No backend on this static site, so instead of a silently-failing
     <form action="..."> post, the form checks the fields, builds a friendly
     pre-filled message and opens it in WhatsApp — the visitor hits send. */
  const form = document.getElementById('enquiryForm');
  if (!form) return;

  const alertBox = document.getElementById('formAlert');
  const success = document.getElementById('formSuccess');
  const successLink = document.getElementById('formSuccessLink');

  // pre-fill from a package page link: contact.html?package=Kashmir%20(4N%20%2F%205D)
  const pkg = new URLSearchParams(location.search).get('package');
  if (pkg && pkg.length < 160) {
    const select = form.destination;
    const holiday = Array.from(select.options).find((o) => o.text === 'Holiday Package');
    if (holiday) select.value = holiday.value || holiday.text;
    if (!form.message.value) form.message.value = `I'm interested in the ${pkg} package.`;
  }

  const rules = {
    name: (v) => (v.trim().length >= 2 ? '' : 'Please enter your name.'),
    phone: (v) => {
      const digits = v.replace(/\D/g, '');
      if (!digits) return 'Please enter your phone number so we can reach you.';
      if (digits.length < 10 || digits.length > 15) return 'Please enter a valid phone number (10–15 digits).';
      if (!/^[+\d\s()-]+$/.test(v.trim())) return 'Phone numbers can only contain digits, spaces, +, ( ) and -.';
      return '';
    },
    travellers: (v) => (!v || (Number(v) >= 1 && Number(v) <= 200 && Number.isInteger(Number(v))) ? '' : 'Enter a number of travellers between 1 and 200.'),
  };

  function check(field) {
    const rule = rules[field.name];
    if (!rule) return true;
    const msg = rule(field.value);
    const err = document.getElementById(`${field.id}-error`);
    field.setAttribute('aria-invalid', msg ? 'true' : 'false');
    field.closest('.form-field').classList.toggle('has-error', !!msg);
    if (err) err.textContent = msg;
    return !msg;
  }

  Object.keys(rules).forEach((name) => {
    const field = form.elements[name];
    if (!field) return;
    // validate when leaving a field, and re-check while typing once it has shown an error
    field.addEventListener('blur', () => { if (field.value) check(field); });
    field.addEventListener('input', () => {
      if (field.getAttribute('aria-invalid') === 'true') check(field);
      if (alertBox) alertBox.hidden = true;
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fields = Object.keys(rules).map((n) => form.elements[n]).filter(Boolean);
    const invalid = fields.filter((f) => !check(f));
    if (invalid.length) {
      if (alertBox) {
        alertBox.textContent = invalid.length === 1
          ? 'Please fix the highlighted field and try again.'
          : `Please fix the ${invalid.length} highlighted fields and try again.`;
        alertBox.hidden = false;
      }
      if (success) success.hidden = true;
      invalid[0].focus();
      return;
    }
    if (alertBox) alertBox.hidden = true;

    const val = (n) => (form.elements[n] ? form.elements[n].value.trim() : '');
    const lines = [
      `Hi Skytrav! I'd like to enquire about a trip.`,
      `Name: ${val('name')}`,
      `Phone: ${val('phone')}`,
      val('destination') ? `Destination: ${val('destination')}` : '',
      val('dates') ? `Travel dates: ${val('dates')}` : '',
      val('travellers') ? `Travellers: ${val('travellers')}` : '',
      val('message') ? `Message: ${val('message')}` : '',
    ].filter(Boolean);

    const url = `${WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener');

    // confirmation + fallback link (in case a pop-up blocker stopped the new tab)
    if (successLink) successLink.href = url;
    if (success) {
      success.hidden = false;
      success.focus({ preventScroll: true });
      success.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  });
});
