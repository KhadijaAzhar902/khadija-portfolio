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
      element.addEventListener('transitionend', () => { element.style.transitionDelay = ''; }, { once: true });
      observer.observe(element);
    });
  }

  /* Typewriter */
  const typeTarget = doc.querySelector('[data-typewriter]');
  const phrases = ['evaluation tests', 'automated verifiers', 'backend services', 'AI-assisted workflows'];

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

  /* Selected Work: hover preview on the showcase (desktop) */
  const peek = doc.querySelector('[data-peek]');
  if (peek && !coarsePointer && !reduceMotion) {
    const faces = [...peek.children];
    let px = 0, py = 0, tx = 0, ty = 0, running = false;
    const glide = () => {
      px += (tx - px) * .16;
      py += (ty - py) * .16;
      peek.style.transform = `translate3d(${px}px, ${py}px, 0) rotate(${((tx - px) * .02).toFixed(2)}deg)`;
      if (peek.classList.contains('is-on') || Math.abs(tx - px) > .5) requestAnimationFrame(glide); else running = false;
    };
    const place = (event) => {
      const w = peek.offsetWidth;
      const list = event.currentTarget.closest('.cat-list').getBoundingClientRect();
      tx = Math.min(Math.max(event.clientX + 36, list.left + list.width * .56), innerWidth - w - 24);
      ty = Math.max(90, event.clientY - peek.offsetHeight / 2);
    };
    doc.querySelectorAll('.proj-row').forEach((rowLink) => {
      const show = (event) => {
        faces.forEach((face) => face.classList.toggle('is-active', face.dataset.peekFor === rowLink.dataset.project));
        if (event.clientX) { place(event); if (!peek.classList.contains('is-on')) { px = tx; py = ty; } }
        peek.classList.add('is-on');
        if (!running) { running = true; requestAnimationFrame(glide); }
      };
      rowLink.addEventListener('pointerenter', show);
      rowLink.addEventListener('pointermove', place);
      rowLink.addEventListener('pointerleave', () => peek.classList.remove('is-on'));
    });
  }

  /* Selected Work: full-screen project views with their own links (#/work/name) */
  const caseView = doc.querySelector('[data-case]');
  if (caseView?.showModal) {
    const bodies = [...caseView.querySelectorAll('[data-case-body]')];
    const where = caseView.querySelector('[data-case-where]');
    const pageTitle = doc.title;
    let depth = 0;
    let closing = false;

    const find = (id) => bodies.find((item) => item.dataset.caseBody === id);
    const show = (id) => {
      const next = find(id);
      bodies.forEach((item) => {
        const on = item === next;
        item.hidden = !on;
        item.classList.toggle('is-live', on);
      });
      where.textContent = next.dataset.where.replace(/&amp;/g, '&');
      caseView.setAttribute('aria-label', `${next.querySelector('.work-name').textContent} — project`);
      doc.title = `${next.querySelector('.work-name').textContent} — Khadija Azhar`;
      caseView.scrollTop = 0;
      caseView.style.setProperty('--mx', 0);
      caseView.style.setProperty('--my', 0);
    };

    const open = (id, origin) => {
      closing = false;
      if (!caseView.open) {
        const rect = origin?.getBoundingClientRect();
        caseView.style.setProperty('--ox', `${rect ? rect.left + rect.width / 2 : innerWidth / 2}px`);
        caseView.style.setProperty('--oy', `${rect ? rect.top + rect.height / 2 : innerHeight / 2}px`);
        caseView.showModal();
        body.classList.add('case-open');
        requestAnimationFrame(() => requestAnimationFrame(() => caseView.classList.add('is-in')));
        caseView.querySelector('[data-case-back]').focus({ preventScroll: true });
      }
      show(id);
    };

    const shut = () => {
      if (!caseView.open || closing) return;
      closing = true;
      caseView.classList.remove('is-in');
      window.setTimeout(() => {
        caseView.close();
        body.classList.remove('case-open');
        body.classList.toggle('modal-open', !!doc.querySelector('dialog[open]'));
        doc.title = pageTitle;
        closing = false;
        const row = doc.querySelector('.proj-row.was-open');
        row?.classList.remove('was-open');
        row?.focus({ preventScroll: true });
      }, reduceMotion ? 0 : 650);
    };

    const route = () => {
      const match = location.hash.match(/^#\/work\/([\w-]+)$/);
      if (match && find(match[1])) open(match[1], doc.querySelector('.proj-row.was-open')); else shut();
    };

    const go = (id, origin) => {
      depth += 1;
      history.pushState({ depth }, '', `#/work/${id}`);
      if (origin) { doc.querySelectorAll('.was-open').forEach((e) => e.classList.remove('was-open')); origin.classList.add('was-open'); }
      route();
    };

    const leave = () => {
      if (depth > 0) { history.go(-depth); return; }
      history.replaceState(null, '', `${location.pathname}${location.search}#projects`);
      shut();
    };

    doc.querySelectorAll('.proj-row').forEach((rowLink) => {
      rowLink.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
        event.preventDefault();
        caseView.style.setProperty('--ox', `${event.clientX || innerWidth / 2}px`);
        caseView.style.setProperty('--oy', `${event.clientY || innerHeight / 2}px`);
        go(rowLink.dataset.project, rowLink);
      });
    });
    caseView.querySelectorAll('[data-next]').forEach((nextLink) => {
      nextLink.addEventListener('click', (event) => { event.preventDefault(); go(nextLink.dataset.next); });
    });
    caseView.querySelectorAll('[data-case-back]').forEach((button) => button.addEventListener('click', leave));
    caseView.addEventListener('cancel', (event) => { event.preventDefault(); leave(); });
    window.addEventListener('popstate', (event) => { depth = event.state?.depth || 0; route(); });

    if (!coarsePointer && !reduceMotion) {
      caseView.addEventListener('pointermove', rafThrottle((event) => {
        caseView.style.setProperty('--mx', ((event.clientX / innerWidth) * 2 - 1).toFixed(3));
        caseView.style.setProperty('--my', ((event.clientY / innerHeight) * 2 - 1).toFixed(3));
      }));
    }

    /* switch between a website's views */
    caseView.querySelectorAll('[data-gallery]').forEach((gallery) => {
      const views = [...gallery.querySelectorAll('.view')];
      const picks = [...gallery.querySelectorAll('[data-view]')];
      const choose = (index) => {
        views.forEach((view, i) => view.classList.toggle('is-active', i === index));
        picks.forEach((pick, i) => {
          pick.classList.toggle('is-active', i === index);
          pick.setAttribute('aria-pressed', String(i === index));
        });
      };
      picks.forEach((pick, i) => {
        ['click', 'focus'].forEach((type) => pick.addEventListener(type, () => choose(i)));
        if (!coarsePointer) pick.addEventListener('pointerenter', () => choose(i));
      });
    });

    /* enlarge a screenshot */
    const lightbox = caseView.querySelector('[data-lightbox]');
    const large = lightbox.querySelector('img');
    caseView.querySelectorAll('[data-zoom]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const source = trigger.querySelector('.is-active img') || trigger.querySelector('img');
        large.src = source.src;
        large.alt = source.alt;
        lightbox.showModal();
      });
    });
    lightbox.addEventListener('click', (event) => { if (event.target !== large) lightbox.close(); });

    /* browse with arrow keys or a swipe, and react to the command menu */
    const ids = [...doc.querySelectorAll('.proj-row')].map((rowLink) => rowLink.dataset.project);
    const step = (dir) => {
      if (!caseView.open || closing || [...doc.querySelectorAll('dialog[open]')].some((d) => d !== caseView)) return;
      const now = ids.indexOf(bodies.find((item) => !item.hidden).dataset.caseBody);
      go(ids[(now + dir + ids.length) % ids.length]);
    };
    doc.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === 'ArrowRight') step(1);
      if (event.key === 'ArrowLeft') step(-1);
    });
    let touchX = 0;
    let touchY = 0;
    caseView.addEventListener('touchstart', (event) => { touchX = event.touches[0].clientX; touchY = event.touches[0].clientY; }, { passive: true });
    caseView.addEventListener('touchend', (event) => {
      const dx = event.changedTouches[0].clientX - touchX;
      const dy = event.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 90 && Math.abs(dy) < 60) step(dx < 0 ? 1 : -1);
    }, { passive: true });
    window.addEventListener('work:open', (event) => {
      doc.querySelectorAll('.was-open').forEach((e) => e.classList.remove('was-open'));
      go(event.detail);
    });
    window.addEventListener('work:close', (event) => {
      depth = 0;
      history.replaceState(null, '', `${location.pathname}${location.search}#${event.detail || 'projects'}`);
      shut();
    });

    route();
  }

  /* Command menu (Ctrl/Cmd + K) */
  const palette = doc.querySelector('[data-palette]');
  const syncLock = () => body.classList.toggle('modal-open', !!doc.querySelector('dialog[open]'));
  const caseOpen = () => !!doc.querySelector('[data-case]')?.open;

  const jumpTo = (id) => {
    const wait = caseOpen() ? 720 : 0;
    window.dispatchEvent(new CustomEvent('work:close', { detail: id }));
    window.setTimeout(() => doc.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), wait);
  };

  if (palette?.showModal) {
    const input = palette.querySelector('[data-palette-input]');
    const list = palette.querySelector('[data-palette-list]');
    const text = (node) => node?.textContent.replace(/\s+/g, ' ').trim() || '';
    const contactLink = (needle) => [...doc.querySelectorAll('.contact-links a')].find((a) => a.href.includes(needle));
    const entries = [
      ...[...doc.querySelectorAll('.proj-row')].map((rowLink) => ({
        group: 'Project', label: text(rowLink.querySelector('.row-name')), hint: text(rowLink.querySelector('.row-meta')),
        run: () => window.dispatchEvent(new CustomEvent('work:open', { detail: rowLink.dataset.project })),
      })),
      ...[['projects', 'Selected Work'], ['profile', 'Profile'], ['experience', 'Experience'], ['stack', 'Toolkit'], ['education', 'Education'], ['contact', 'Contact']]
        .map(([id, label]) => ({ group: 'Go to', label, hint: 'Section', run: () => jumpTo(id) })),
      { group: 'Action', label: 'Download CV', hint: 'PDF', run: () => { const a = doc.createElement('a'); a.href = 'assets/documents/Khadija-Azhar-CV.pdf'; a.download = ''; a.click(); } },
      { group: 'Action', label: 'Send an email', hint: 'Opens your email app', run: () => { location.href = contactLink('mailto')?.href || 'mailto:khadijaceo90@gmail.com'; } },
      { group: 'Action', label: 'LinkedIn', hint: 'Opens in a new tab', run: () => window.open(contactLink('linkedin')?.href, '_blank', 'noopener') },
      { group: 'Action', label: 'GitHub', hint: 'Opens in a new tab', run: () => window.open(contactLink('github.com')?.href, '_blank', 'noopener') },
    ];

    let shown = [];
    let active = 0;

    const render = () => {
      const query = input.value.trim().toLowerCase();
      shown = entries.filter((entry) => {
        const hay = `${entry.label} ${entry.group} ${entry.hint}`.toLowerCase();
        return query.split(/\s+/).every((word) => hay.includes(word));
      });
      active = Math.min(active, Math.max(0, shown.length - 1));
      list.replaceChildren();
      if (!shown.length) {
        const empty = doc.createElement('li');
        empty.className = 'palette-empty';
        empty.textContent = 'Nothing matches that. Try "aura", "cv" or "email".';
        list.append(empty);
        return;
      }
      shown.forEach((entry, i) => {
        const item = doc.createElement('li');
        item.setAttribute('role', 'option');
        item.id = `palette-opt-${i}`;
        item.setAttribute('aria-selected', String(i === active));
        const name = doc.createElement('strong');
        name.textContent = entry.label;
        const hint = doc.createElement('small');
        hint.textContent = `${entry.group} · ${entry.hint}`;
        item.append(name, hint);
        item.addEventListener('pointermove', () => { if (active !== i) { active = i; mark(); } });
        item.addEventListener('click', () => run(i));
        list.append(item);
      });
      input.setAttribute('aria-activedescendant', `palette-opt-${active}`);
    };

    const mark = () => {
      [...list.children].forEach((item, i) => item.setAttribute('aria-selected', String(i === active)));
      input.setAttribute('aria-activedescendant', `palette-opt-${active}`);
      list.children[active]?.scrollIntoView({ block: 'nearest' });
    };

    const openPalette = () => {
      if (palette.open) return;
      input.value = '';
      active = 0;
      render();
      palette.showModal();
      syncLock();
      input.focus();
    };

    const closePalette = () => { palette.close(); syncLock(); };
    const run = (i) => { const entry = shown[i]; closePalette(); entry?.run(); };

    input.addEventListener('input', () => { active = 0; render(); });
    palette.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') { event.preventDefault(); active = (active + 1) % Math.max(1, shown.length); mark(); }
      if (event.key === 'ArrowUp') { event.preventDefault(); active = (active - 1 + shown.length) % Math.max(1, shown.length); mark(); }
      if (event.key === 'Enter') { event.preventDefault(); run(active); }
    });
    palette.addEventListener('click', (event) => { if (event.target === palette) closePalette(); });
    palette.addEventListener('close', syncLock);
    doc.querySelectorAll('[data-palette-open]').forEach((button) => button.addEventListener('click', openPalette));
    doc.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (palette.open) closePalette(); else openPalette();
      }
    });
    if (/Mac|iPhone|iPad/.test(navigator.platform)) doc.querySelectorAll('.cmd-chip kbd').forEach((k) => { k.textContent = '⌘ K'; });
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

  /* Toolkit: open and close skill boxes, linked to the orbit */
  const panels = [...doc.querySelectorAll('.skill-panel')];
  const orbit = doc.querySelector('[data-orbit]');
  const nodes = [...(orbit?.querySelectorAll('.orbit-node') || [])];
  const orbitName = orbit?.querySelector('[data-orbit-name]');
  let selected = null;

  const setPanel = (panel, open) => {
    panel.classList.toggle('is-closed', !open);
    panel.querySelector('.skill-panel-head').setAttribute('aria-expanded', String(open));
  };

  const select = (node) => {
    selected = node;
    nodes.forEach((item) => item.setAttribute('aria-pressed', String(item === node)));
    orbit?.classList.toggle('has-pick', !!node);
    if (orbitName) orbitName.textContent = node ? node.dataset.name : 'KA';
  };

  panels.forEach((panel, i) => {
    setPanel(panel, i === 0);
    panel.querySelector('.skill-panel-head').addEventListener('click', () => {
      const open = panel.classList.contains('is-closed');
      setPanel(panel, open);
      const node = nodes.find((item) => Number(item.dataset.panel) === i + 1);
      if (open) select(node || null); else if (selected === node) select(null);
    });
  });

  if (orbit && nodes.length) {
    const radius = {};
    let spin = 0;
    let last = 0;
    let frame = 0;
    let drag = null;
    let dragged = false;

    const place = () => {
      nodes.forEach((node) => {
        const ring = node.dataset.ring;
        /* the two rings turn in opposite directions */
        const angle = (Number(node.dataset.angle) + spin * (ring === '1' ? 1 : -.65)) * Math.PI / 180;
        node.style.translate = `${(Math.cos(angle) * radius[ring]).toFixed(1)}px ${(Math.sin(angle) * radius[ring]).toFixed(1)}px`;
      });
    };
    const measure = () => {
      radius[1] = orbit.querySelector('.orbit-one').offsetWidth / 2;
      radius[2] = orbit.querySelector('.orbit-two').offsetWidth / 2;
      place();
    };
    const turn = (time) => {
      if (!selected && !drag && !orbit.matches(':hover, :focus-within')) spin += Math.min(time - last, 50) * .012;
      last = time;
      place();
      frame = requestAnimationFrame(turn);
    };

    measure();
    window.addEventListener('resize', rafThrottle(measure));

    if (!reduceMotion && 'IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frame);
        if (entry.isIntersecting) { last = performance.now(); frame = requestAnimationFrame(turn); }
      }).observe(orbit);
    }

    const pointerAngle = (event) => {
      const box = orbit.getBoundingClientRect();
      return Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2) * 180 / Math.PI;
    };
    orbit.addEventListener('pointerdown', (event) => {
      drag = { id: event.pointerId, from: pointerAngle(event), x: event.clientX, y: event.clientY };
      dragged = false;
    });
    orbit.addEventListener('pointermove', (event) => {
      if (drag?.id !== event.pointerId) return;
      if (!dragged) {
        if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 8) return;
        dragged = true;
        orbit.setPointerCapture(event.pointerId);
      }
      const now = pointerAngle(event);
      spin += ((now - drag.from + 540) % 360) - 180;
      drag.from = now;
      place();
    });
    ['pointerup', 'pointercancel'].forEach((type) => window.addEventListener(type, () => { drag = null; }));

    nodes.forEach((node) => node.addEventListener('click', (event) => {
      if (dragged && event.detail) return;
      const picking = selected !== node;
      select(picking ? node : null);
      const target = panels[Number(node.dataset.panel) - 1];
      panels.forEach((panel) => setPanel(panel, picking && panel === target));
      /* on phones the box sits below the orbit, so bring it into view once it has opened */
      if (picking) window.setTimeout(() => target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' }), reduceMotion ? 0 : 450);
    }));
  }

  /* Contact form: sent through the site's own backend (netlify/functions/contact.mjs) */
  const contactForm = doc.querySelector('[data-contact-form]');
  const formState = doc.querySelector('[data-form-state]');
  const fallback = contactForm?.querySelector('[data-form-fallback]');

  contactForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;

    const data = Object.fromEntries(new FormData(contactForm));
    const button = contactForm.querySelector('[type="submit"]');
    button.disabled = true;
    fallback.hidden = true;
    formState.textContent = 'SENDING…';

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout?.(15000),
      });
      if (response.status === 429) { formState.textContent = 'TOO MANY TRIES — WAIT A MINUTE'; return; }
      if (!response.ok || !(await response.json()).ok) throw new Error('send failed');
      contactForm.reset();
      formState.textContent = 'MESSAGE SENT';
    } catch {
      formState.textContent = 'NOT SENT';
      const subject = encodeURIComponent(`Portfolio inquiry from ${data.name}`);
      const text = encodeURIComponent(`Hi Khadija,\n\n${data.message}\n\n— ${data.name}\n${data.email}`);
      fallback.querySelector('[data-form-mail]').href = `mailto:khadijaceo90@gmail.com?subject=${subject}&body=${text}`;
      fallback.hidden = false;
    } finally {
      button.disabled = false;
    }
  });

  /* Responsive housekeeping */
  const onResize = rafThrottle(() => {
    updateHeader();
    updateTimeline();
    if (innerWidth > 960 && mobileMenu?.classList.contains('is-open')) setMenu(false);
  });
  window.addEventListener('resize', onResize);
})();
