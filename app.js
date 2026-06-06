/* ============================================================
   BLACK & GREY HR — shared chrome + interactions
   Injects nav + footer, runs context toggle, mobile menu,
   sticky-nav theming, scroll reveal, carousels, accordions.
   ============================================================ */
(function () {
  const PAGES = [
    { key: 'home',       label: 'Home',           href: 'index.html' },
    { key: 'employers',  label: 'For Employers',  href: 'employers.html' },
    { key: 'candidates', label: 'For Candidates', href: 'candidates.html' },
    { key: 'procareer',  label: 'ProCareer',      href: 'candidates.html#procareer' },
    { key: 'about',      label: 'About Us',       href: 'about.html' },
    { key: 'contact',    label: 'Contact',        href: 'contact.html' },
  ];

  const CTX = {
    employer:  { label: 'Book a Consultation', href: 'employers.html#book' },
    candidate: { label: 'Browse Jobs',         href: 'candidates.html#jobs' },
  };

  const body = document.body;
  const page = body.dataset.page || 'home';
  const navDark = body.hasAttribute('data-nav-dark');

  /* ---------- NAV ---------- */
  function navLinks(extraClass) {
    return PAGES.map(p =>
      `<a href="${p.href}" class="${p.key === page ? 'active' : ''} ${extraClass || ''}">${p.label}</a>`
    ).join('');
  }

  const nav = document.createElement('header');
  nav.className = 'nav' + (navDark ? ' on-dark' : '');
  nav.innerHTML = `
    <div class="nav-inner">
      <a class="brand" href="index.html" aria-label="Black & Grey HR home">
        <img class="mark brand-logo" src="logo.jpg" alt="" width="30" height="30" />
        <span>Black &amp; Grey HR<small>Recruitment Sage · Dubai</small></span>
      </a>
      <nav class="nav-links" aria-label="Primary">${navLinks()}</nav>
      <div class="nav-right">
        <div class="ctx" role="tablist" aria-label="Choose your path">
          <button data-ctx-set="employer" role="tab">Employers</button>
          <button data-ctx-set="candidate" role="tab">Candidates</button>
        </div>
        <a class="btn btn-primary" data-cta href="#">Book a Consultation</a>
        <button class="nav-toggle" aria-label="Open menu" aria-expanded="false"><span></span></button>
      </div>
    </div>`;
  body.prepend(nav);

  const mobile = document.createElement('div');
  mobile.className = 'mobile-menu';
  mobile.innerHTML = `
    ${navLinks()}
    <div style="margin-top:1.5rem;display:flex;flex-direction:column;gap:.8rem">
      <a class="btn btn-primary btn-lg btn-block" data-cta href="#">Book a Consultation</a>
      <div class="ctx" role="tablist" style="align-self:flex-start;background:rgba(255,255,255,.08)">
        <button data-ctx-set="employer" role="tab">Employers</button>
        <button data-ctx-set="candidate" role="tab">Candidates</button>
      </div>
    </div>`;
  body.appendChild(mobile);

  /* ---------- CONTEXT TOGGLE ---------- */
  function getCtx() { return localStorage.getItem('bg-ctx') || (page === 'candidates' ? 'candidate' : 'employer'); }
  function applyCtx(ctx) {
    localStorage.setItem('bg-ctx', ctx);
    const conf = CTX[ctx];
    document.querySelectorAll('[data-cta]').forEach(a => {
      a.textContent = conf.label;
      a.setAttribute('href', conf.href);
    });
    document.querySelectorAll('[data-ctx-set]').forEach(b =>
      b.classList.toggle('active', b.dataset.ctxSet === ctx));
    document.querySelectorAll('[data-ctx-show]').forEach(el =>
      el.classList.toggle('hide', el.dataset.ctxShow !== ctx));
  }
  document.querySelectorAll('[data-ctx-set]').forEach(b =>
    b.addEventListener('click', () => applyCtx(b.dataset.ctxSet)));
  applyCtx(getCtx());

  /* ---------- MOBILE MENU ---------- */
  const toggle = nav.querySelector('.nav-toggle');
  toggle.addEventListener('click', () => {
    const open = mobile.classList.toggle('open');
    toggle.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  });
  mobile.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    mobile.classList.remove('open'); toggle.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false'); document.body.style.overflow = '';
  }));

  /* ---------- STICKY NAV THEME OVER DARK HERO ---------- */
  if (navDark) {
    const hero = document.querySelector('[data-hero]');
    const setTheme = () => {
      const limit = hero ? hero.offsetHeight - 80 : 200;
      nav.classList.toggle('on-dark', window.scrollY < limit);
    };
    setTheme();
    window.addEventListener('scroll', setTheme, { passive: true });
    window.addEventListener('resize', setTheme);
  }

  /* ---------- FOOTER ---------- */
  const footer = document.createElement('footer');
  footer.className = 'footer dot-field';
  footer.innerHTML = `
    <div class="wrap">
      <div class="footer-promise center">
        We never charge jobseekers a placement fee. Our professional fees are
        <span class="amber-word">paid by the company that hires you.</span>
      </div>
      <div class="footer-grid">
        <div>
          <div class="brand" style="font-size:1.3rem;margin-bottom:1rem;color:#fff">
            <img class="mark brand-logo" src="logo.jpg" alt="" width="38" height="38" style="width:38px;height:38px" />
            <span>Black &amp; Grey HR</span>
          </div>
          <p style="color:#9A9AA0;font-size:.92rem;max-width:30ch">
            A specialist talent acquisition &amp; executive search team across the UAE and the GCC.
            Wise through reflection and experience.
          </p>
        </div>
        <div>
          <h5>Company</h5>
          <a href="index.html">Home</a>
          <a href="about.html">About Us</a>
          <a href="employers.html">For Employers</a>
          <a href="candidates.html">For Candidates</a>
          <a href="candidates.html#procareer">ProCareer</a>
          <a href="contact.html">Contact</a>
        </div>
        <div>
          <h5>Services</h5>
          <a href="executive-search.html">Executive Search</a>
          <a href="volume-hiring.html">Volume Hiring</a>
          <a href="world-connect.html">Employer Branding</a>
          <a href="assessments.html">Assessments · DISC</a>
          <a href="salary-guide.html">UAE Salary Guide 2026</a>
        </div>
        <div>
          <h5>Get in touch</h5>
          <a href="tel:+97142878379">+971 4 287 8379</a>
          <a href="https://wa.me/97142878379" target="_blank" rel="noopener">WhatsApp us</a>
          <a href="mailto:hello@blackandgreyhr.com">hello@blackandgreyhr.com</a>
          <a href="#">Dubai, United Arab Emirates</a>
          <div class="row gap-sm" style="margin-top:.8rem">
            <a href="#" aria-label="LinkedIn" style="padding:0">in</a>
            <a href="#" aria-label="Instagram" style="padding:0">ig</a>
            <a href="#" aria-label="X" style="padding:0">x</a>
          </div>
        </div>
      </div>
      <div class="footer-base">
        <span>Black &amp; Grey HR FZE © ${new Date().getFullYear()}. All rights reserved.</span>
        <span class="row gap-sm">
          <a href="#" style="display:inline">Terms</a>
          <a href="#" style="display:inline">Privacy</a>
          <a href="#" style="display:inline">Fraud &amp; safety</a>
        </span>
      </div>
    </div>`;
  body.appendChild(footer);

  /* ---------- SCROLL REVEAL ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-reveal]').forEach(el => io.observe(el));

  /* ---------- TESTIMONIAL CAROUSEL (auto-advance + progress) ---------- */
  document.querySelectorAll('[data-tcarousel]').forEach(setupTCarousel);
  function setupTCarousel(root) {
    const track = root.querySelector('[data-ttrack]');
    const slides = Array.from(track.children);
    const prog = root.querySelector('[data-tprogress]');
    const DURATION = 6000;
    let i = 0, timer = null;

    slides.forEach((_, n) => {
      const tp = document.createElement('div');
      tp.className = 'tp';
      tp.innerHTML = '<span class="fill"></span>';
      tp.addEventListener('click', () => go(n, true));
      prog && prog.appendChild(tp);
    });
    const bars = prog ? Array.from(prog.children) : [];

    function paint() {
      track.style.transform = `translateX(-${i * 100}%)`;
      bars.forEach((b, k) => {
        b.classList.remove('active', 'done');
        const fill = b.querySelector('.fill');
        if (k < i) b.classList.add('done');
        else if (k === i) {
          fill.style.animationDuration = DURATION + 'ms';
          // restart animation
          fill.style.animation = 'none'; void fill.offsetWidth;
          fill.style.animation = '';
          b.classList.add('active');
        }
      });
    }
    function go(n, manual) {
      i = (n + slides.length) % slides.length;
      paint();
      if (manual) restart();
    }
    function next() { go(i + 1); }
    function restart() { clearInterval(timer); timer = setInterval(next, DURATION); }

    root.querySelectorAll('[data-tprev]').forEach(b => b.addEventListener('click', () => go(i - 1, true)));
    root.querySelectorAll('[data-tnext]').forEach(b => b.addEventListener('click', () => go(i + 1, true)));

    // pause on hover / when offscreen
    root.addEventListener('mouseenter', () => clearInterval(timer));
    root.addEventListener('mouseleave', restart);
    const vis = new IntersectionObserver((e) => {
      e.forEach(en => en.isIntersecting ? restart() : clearInterval(timer));
    }, { threshold: 0.4 });
    vis.observe(root);

    paint();
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) restart();
  }

  /* ---------- CAROUSEL (legacy dots) ---------- */
  document.querySelectorAll('[data-carousel]').forEach(setupCarousel);
  function setupCarousel(root) {
    const track = root.querySelector('[data-track]');
    const slides = Array.from(track.children);
    const dotsWrap = root.querySelector('[data-dots]');
    let i = 0;
    slides.forEach((_, n) => {
      const d = document.createElement('button');
      d.className = 'cdot'; d.setAttribute('aria-label', 'Go to testimonial ' + (n + 1));
      d.addEventListener('click', () => go(n));
      dotsWrap && dotsWrap.appendChild(d);
    });
    function go(n) {
      i = (n + slides.length) % slides.length;
      track.style.transform = `translateX(-${i * 100}%)`;
      dotsWrap && Array.from(dotsWrap.children).forEach((d, k) => d.classList.toggle('on', k === i));
    }
    root.querySelectorAll('[data-prev]').forEach(b => b.addEventListener('click', () => go(i - 1)));
    root.querySelectorAll('[data-next]').forEach(b => b.addEventListener('click', () => go(i + 1)));
    go(0);
  }

  /* ---------- ACCORDION ---------- */
  document.querySelectorAll('[data-accordion] [data-acc-head]').forEach(head => {
    head.addEventListener('click', () => {
      const item = head.closest('[data-acc-item]');
      const open = item.classList.toggle('open');
      head.setAttribute('aria-expanded', open);
    });
  });

  /* ---------- SMOOTH ANCHORS ---------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    if (!id) return;
    const el = document.getElementById(id);
    if (el) { e.preventDefault(); window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 76, behavior: 'smooth' }); }
  });

  /* ---------- CONTACT CONFIG ----------
     TODO(client): confirm the WhatsApp Business number below. The landline is a
     placeholder — WhatsApp requires a WhatsApp-enabled number to connect. */
  const CONTACT = {
    phone: '+97142878379',
    whatsapp: '97142878379',            // <-- replace with WhatsApp Business number
    waMsg: encodeURIComponent("Hi Black & Grey HR — I'd like to talk about a hiring need / a role."),
  };
  const BASE = 'https://black-grey.com'; // TODO(client): set to the final production domain
  const ICON_WA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.86 9.86 0 0 0 4.79 1.21c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 4.54 0 8.24 3.7 8.24 8.24 0 4.54-3.7 8.24-8.49 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.11-.22-.17-.47-.29z"/></svg>';
  const ICON_CALL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';

  /* ---------- FLOATING CONTACT (desktop) ---------- */
  const fab = document.createElement('div');
  fab.className = 'fab';
  fab.innerHTML =
    `<a class="fab-btn fab-wa" data-tip="Chat on WhatsApp" href="https://wa.me/${CONTACT.whatsapp}?text=${CONTACT.waMsg}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">${ICON_WA}</a>` +
    `<a class="fab-btn fab-call" data-tip="Call us" href="tel:${CONTACT.phone}" aria-label="Call Black & Grey HR">${ICON_CALL}</a>`;
  body.appendChild(fab);

  /* ---------- STICKY MOBILE CTA ---------- */
  const ctaConf = CTX[getCtx()] || CTX.employer;
  const mLabel = getCtx() === 'candidate' ? 'Browse jobs' : 'Book a call';
  const mcta = document.createElement('div');
  mcta.className = 'mobile-cta';
  mcta.innerHTML =
    `<a class="mc-icon" href="tel:${CONTACT.phone}" aria-label="Call Black & Grey HR">${ICON_CALL}</a>` +
    `<a class="mc-icon mc-wa-icon" href="https://wa.me/${CONTACT.whatsapp}?text=${CONTACT.waMsg}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">${ICON_WA}</a>` +
    `<a class="btn btn-primary" href="${ctaConf.href}">${mLabel}</a>`;
  body.appendChild(mcta);

  /* ---------- FAQ ACCORDION ---------- */
  document.querySelectorAll('.faq .faq-q').forEach(q => {
    q.addEventListener('click', () => {
      const item = q.closest('.faq-item');
      const open = item.classList.toggle('open');
      q.setAttribute('aria-expanded', open);
    });
  });

  /* ---------- STRUCTURED DATA (Organization + WebSite) ---------- */
  const ld = document.createElement('script');
  ld.type = 'application/ld+json';
  ld.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "ProfessionalService", "EmploymentAgency"],
        "@id": BASE + "/#org",
        "name": "Black & Grey HR",
        "alternateName": "Black and Grey HR",
        "url": BASE + "/",
        "logo": BASE + "/logo.jpg",
        "image": BASE + "/logo.jpg",
        "description": "Specialist talent acquisition and executive search across the UAE and the GCC. Fast. Precise. Confidential. Human.",
        "telephone": "+97142878379",
        "email": "hello@blackandgreyhr.com",
        "slogan": "Black to Grey. That's the craft.",
        "areaServed": ["United Arab Emirates", "Saudi Arabia", "Qatar", "Kuwait", "Bahrain", "Oman"],
        "knowsAbout": ["Executive Search", "Volume Hiring", "Employer Branding", "Overseas Recruitment", "DISC Assessments", "Zoho People"],
        "address": { "@type": "PostalAddress", "addressLocality": "Dubai", "addressCountry": "AE" }
      },
      {
        "@type": "WebSite",
        "@id": BASE + "/#website",
        "url": BASE + "/",
        "name": "Black & Grey HR",
        "publisher": { "@id": BASE + "/#org" }
      }
    ]
  });
  document.head.appendChild(ld);
})();
