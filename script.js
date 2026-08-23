(() => {
  'use strict';

  const doc = document;
  const body = doc.body;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;

  const rafThrottle = (callback) => {
    let queued = false;
    return (...args) => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        callback(...args);
      });
    };
  };

  /* Page loader */
  const loader = doc.querySelector('.page-loader');
  const hideLoader = () => loader?.classList.add('is-hidden');
  window.addEventListener('load', () => window.setTimeout(hideLoader, reduceMotion ? 0 : 1050), { once: true });
  window.setTimeout(hideLoader, 3200);

  /* Header + accessible mobile navigation */
  const header = doc.querySelector('[data-header]');
  const menuToggle = doc.querySelector('[data-menu-toggle]');
  const mobileMenu = doc.querySelector('[data-mobile-menu]');
  const mobileLinks = [...(mobileMenu?.querySelectorAll('a') || [])];
  let lastFocused = null;

  const updateHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > 30);
  const onHeaderScroll = rafThrottle(updateHeader);
  updateHeader();
  window.addEventListener('scroll', onHeaderScroll, { passive: true });

  const setMenu = (open) => {
    if (!menuToggle || !mobileMenu) return;
    if (open) lastFocused = doc.activeElement;

    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mobileMenu.setAttribute('aria-hidden', String(!open));
    mobileMenu.classList.toggle('is-open', open);
    body.classList.toggle('menu-open', open);

    if (open) {
      requestAnimationFrame(() => mobileLinks[0]?.focus());
    } else if (lastFocused instanceof HTMLElement) {
      lastFocused.focus({ preventScroll: true });
    }
  };

  menuToggle?.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
  mobileLinks.forEach((link) => link.addEventListener('click', () => setMenu(false)));
  doc.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobileMenu?.classList.contains('is-open')) setMenu(false);
  });

  /* Reveal-on-scroll */
  const reveals = [...doc.querySelectorAll('.reveal-up, .reveal-text, .reveal-scale')];
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach((element) => element.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        currentObserver.unobserve(entry.target);
      });
    }, { threshold: 0.13, rootMargin: '0px 0px -7% 0px' });

    reveals.forEach((element, index) => {
      element.style.transitionDelay = `${Math.min((index % 3) * 55, 110)}ms`;
      observer.observe(element);
    });
  }

  /* Typewriter */
  const typeTarget = doc.querySelector('[data-typewriter]');
  const phrases = ['automation workflows', 'backend systems', 'reliable software', 'observable services'];

  if (typeTarget && !reduceMotion) {
    let phraseIndex = 0;
    let charIndex = phrases[0].length;
    let deleting = true;

    const type = () => {
      const phrase = phrases[phraseIndex];
      charIndex += deleting ? -1 : 1;
      typeTarget.textContent = phrase.slice(0, Math.max(0, charIndex));

      if (deleting && charIndex <= 0) {
        deleting = false;
        phraseIndex = (phraseIndex + 1) % phrases.length;
        charIndex = 0;
        window.setTimeout(type, 280);
        return;
      }

      if (!deleting && charIndex >= phrases[phraseIndex].length) {
        deleting = true;
        window.setTimeout(type, 1450);
        return;
      }

      window.setTimeout(type, deleting ? 38 : 68);
    };

    window.setTimeout(type, 2200);
  }

  /* Desktop cursor + magnetic links */
  const cursor = doc.querySelector('.custom-cursor');
  const cursorGlow = doc.querySelector('.cursor-glow');

  if (!coarsePointer && !reduceMotion && cursor && cursorGlow) {
    let targetX = innerWidth / 2;
    let targetY = innerHeight / 2;
    let currentX = targetX;
    let currentY = targetY;

    doc.addEventListener('pointermove', (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      cursor.style.opacity = '1';
      cursorGlow.style.opacity = '1';
      cursorGlow.style.transform = `translate3d(${targetX - 260}px, ${targetY - 260}px, 0)`;
    }, { passive: true });

    const renderCursor = () => {
      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;
      cursor.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      requestAnimationFrame(renderCursor);
    };
    requestAnimationFrame(renderCursor);

    doc.querySelectorAll('a, button, input, textarea, [data-boss-card], .skill-cloud span').forEach((element) => {
      element.addEventListener('pointerenter', () => cursor.classList.add('is-hovering'));
      element.addEventListener('pointerleave', () => cursor.classList.remove('is-hovering'));
    });

    doc.querySelectorAll('.magnetic').forEach((element) => {
      element.addEventListener('pointermove', (event) => {
        const rect = element.getBoundingClientRect();
        const x = event.clientX - rect.left - rect.width / 2;
        const y = event.clientY - rect.top - rect.height / 2;
        element.style.transform = `translate3d(${x * 0.12}px, ${y * 0.16}px, 0)`;
      });
      element.addEventListener('pointerleave', () => { element.style.transform = 'translate3d(0, 0, 0)'; });
    });
  }

  /* Boss Mode portrait */
  const bossCard = doc.querySelector('[data-boss-card]');
  const bossLabel = doc.querySelector('[data-boss-label]');

  if (bossCard && bossLabel) {
    const setBoss = (active) => {
      bossCard.classList.toggle('is-boss', active);
      bossCard.setAttribute('aria-pressed', String(active));
      bossLabel.textContent = active ? 'BOSS MODE: ACTIVE' : (coarsePointer ? 'TAP TO ACTIVATE' : 'HOVER TO ACTIVATE');
      if (!active) {
        bossCard.style.setProperty('--rx', '0deg');
        bossCard.style.setProperty('--ry', '0deg');
      }
    };

    const updateBossPosition = (clientX, clientY) => {
      const rect = bossCard.getBoundingClientRect();
      const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
      const y = Math.max(0, Math.min(clientY - rect.top, rect.height));
      bossCard.style.setProperty('--mx', `${(x / rect.width) * 100}%`);
      bossCard.style.setProperty('--my', `${(y / rect.height) * 100}%`);
      if (!coarsePointer && !reduceMotion) {
        bossCard.style.setProperty('--ry', `${((x / rect.width) - .5) * 5}deg`);
        bossCard.style.setProperty('--rx', `${((y / rect.height) - .5) * -5}deg`);
      }
    };

    if (coarsePointer) {
      bossLabel.textContent = 'TAP TO ACTIVATE';
      bossCard.addEventListener('click', () => setBoss(!bossCard.classList.contains('is-boss')));
    } else {
      bossCard.addEventListener('pointerenter', () => setBoss(true));
      bossCard.addEventListener('pointermove', (event) => updateBossPosition(event.clientX, event.clientY));
      bossCard.addEventListener('pointerleave', () => setBoss(false));
    }

    bossCard.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      setBoss(!bossCard.classList.contains('is-boss'));
    });
  }

  /* Project depth */
  if (!coarsePointer && !reduceMotion) {
    doc.querySelectorAll('[data-tilt]').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        card.style.setProperty('--card-x', `${x * 100}%`);
        card.style.setProperty('--card-y', `${y * 100}%`);
        card.style.setProperty('--tilt-y', `${(x - .5) * 1.2}deg`);
        card.style.setProperty('--tilt-x', `${(y - .5) * -1.2}deg`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--tilt-x', '0deg');
        card.style.setProperty('--tilt-y', '0deg');
      });
    });
  }

  /* Experience timeline */
  const timeline = doc.querySelector('[data-timeline]');
  const timelineProgress = doc.querySelector('[data-timeline-progress]');
  const updateTimeline = () => {
    if (!timeline || !timelineProgress) return;
    const rect = timeline.getBoundingClientRect();
    const travelled = innerHeight * .62 - rect.top;
    const progress = Math.max(0, Math.min(1, travelled / Math.max(1, rect.height)));
    timelineProgress.style.height = `${progress * 100}%`;
  };
  const onTimelineScroll = rafThrottle(updateTimeline);
  updateTimeline();
  window.addEventListener('scroll', onTimelineScroll, { passive: true });
  window.addEventListener('resize', onTimelineScroll);

  /* Mailto contact form */
  const contactForm = doc.querySelector('[data-contact-form]');
  const formState = doc.querySelector('[data-form-state]');

  contactForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;

    const data = new FormData(contactForm);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const message = String(data.get('message') || '').trim();

    if (formState) formState.textContent = 'DRAFTING…';
    const subject = encodeURIComponent(`Portfolio inquiry from ${name}`);
    const bodyText = encodeURIComponent(`Hi Khadija,\n\n${message}\n\n— ${name}\n${email}`);
    window.location.href = `mailto:khadijaceo90@gmail.com?subject=${subject}&body=${bodyText}`;
    window.setTimeout(() => { if (formState) formState.textContent = 'EMAIL APP OPENED'; }, 450);
  });

  /* Responsive housekeeping */
  const onResize = rafThrottle(() => {
    updateHeader();
    updateTimeline();
    if (innerWidth > 960 && mobileMenu?.classList.contains('is-open')) setMenu(false);
  });
  window.addEventListener('resize', onResize);
})();
