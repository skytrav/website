/* =========================================================================
   SkyTrav — Services / About / Contact Page Script
   ---------------------------------------------------------------------
   Loaded after script.js (shared header/menu/preloader/hero-slider/fares
   popup behaviour) on services.html, about.html and contact.html. Only
   handles the bits specific to those pages:
     1. Quick-nav scroll-spy (services.html)
     2. Enquiry form -> pre-filled WhatsApp message (contact.html)
   ========================================================================= */
document.addEventListener('DOMContentLoaded', () => {

  /* ---------- 1. Quick-nav scroll-spy (services.html) ---------- */
  const quicknavLinks = document.querySelectorAll('.pkg-quicknav-link');
  const svcSections = document.querySelectorAll('.svc-block[id]');
  if (quicknavLinks.length && svcSections.length) {
    function highlightSvcNav() {
      let currentId = svcSections[0]?.id;
      const scrollPos = window.scrollY + 220;
      svcSections.forEach((section) => {
        if (scrollPos >= section.offsetTop) currentId = section.id;
      });
      quicknavLinks.forEach((link) => {
        link.classList.toggle('is-active', link.getAttribute('href') === `#${currentId}`);
      });
    }
    window.addEventListener('scroll', highlightSvcNav, { passive: true });
    highlightSvcNav();
  }

  /* ---------- 2. Enquiry form -> WhatsApp (contact.html) ----------
     No backend on this static site, so instead of a silently-failing
     <form action="..."> post, the form builds a friendly pre-filled
     message and opens it in WhatsApp — the visitor just hits send. */
  const enquiryForm = document.getElementById('enquiryForm');
  if (enquiryForm) {
    enquiryForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = enquiryForm.name.value.trim();
      const phone = enquiryForm.phone.value.trim();
      const destination = enquiryForm.destination.value;
      const message = enquiryForm.message.value.trim();

      const lines = [
        `Hi SkyTrav! I'd like to enquire about a trip.`,
        `Name: ${name}`,
        phone ? `Phone: ${phone}` : '',
        destination ? `Destination: ${destination}` : '',
        message ? `Message: ${message}` : ''
      ].filter(Boolean);

      const text = encodeURIComponent(lines.join('\n'));
      window.open(`https://wa.me/message/W7XTDSZJF6I?text=${text}`, '_blank', 'noopener');
    });
  }

});
