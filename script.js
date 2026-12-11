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
  const triage = doc.querySelector('[data-triage]');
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
      { group: 'Play', label: 'Model or benchmark?', hint: 'Six fictional QC cases', run: () => window.dispatchEvent(new CustomEvent('triage:open')) },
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
        empty.textContent = 'Nothing matches that. Try "aura", "cv" or "play".';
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

  /* Model or benchmark? */
  if (triage?.showModal) {
    const FAULTS = { model: 'Model failure', bench: 'Benchmark defect', infra: 'Infrastructure issue', pass: 'Genuine pass' };
    const CASES = [
      {
        title: 'The date parser', answer: 'model',
        lines: [['TASK', 'Convert ISO-8601 timestamps with UTC offsets into UTC.'], ['ORACLE', 'reference solution: 15 / 15 tests passed', 'ok', true], ['AGENT', 'submitted solution: 12 / 15 tests passed', 'bad'],
          ['FAIL', 'test_negative_offset\nexpected 2026-03-01T04:00Z\n     got 2026-03-01T12:00Z', 'bad'], ['TRACE', 'for "-08:00" the code adds 8 hours instead of subtracting them']],
        why: 'The reference solution passes every test, so the benchmark is sound. The agent flipped the sign on negative offsets, which is a genuine model failure.',
      },
      {
        title: 'The impossible median', answer: 'bench',
        lines: [['TASK', 'Return the median of a list of numbers.'], ['VERIFIER', 'assert median([3, 1, 2, 4]) == 2', '', true], ['AGENT', 'median([3, 1, 2, 4]) returned 2.5'],
          ['RESULT', 'FAIL  expected 2, got 2.5', 'bad'], ['ORACLE', 'reference solution: 14 / 15 (fails the same assertion)', 'bad']],
        why: 'The median of 3, 1, 2, 4 is 2.5. The verifier expects the wrong value, and even the reference solution fails it. Fix the check, then re-score the run.',
      },
      {
        title: 'The silent grader', answer: 'infra',
        lines: [['TASK', 'Implement a CSV summariser.'], ['AGENT', 'solution written and run locally: output looks correct', 'ok'], ['GRADER', 'pip install -r requirements.txt'],
          ['GRADER', 'ERROR: Temporary failure in name resolution', 'bad', true], ['GRADER', 'collected 0 items', 'bad', true], ['RESULT', 'FAIL  no tests were executed', 'bad']],
        why: 'No test ever ran. The grading container could not reach the package index, so this score says nothing about the model. Re-run with the dependencies pre-installed.',
      },
      {
        title: 'The clean run', answer: 'pass',
        lines: [['ORACLE', 'reference solution: 12 / 12 tests passed', 'ok'], ['AGENT', 'submitted solution: 12 / 12 tests passed', 'ok'], ['BLIND', 'unseen tests: 7 / 7 passed', 'ok', true],
          ['TRACE', 'edits limited to src/summary.py'], ['DIFF', 'tests/ unchanged (hash match)', 'ok', true]],
        why: 'Oracle, agent and blind-pass results agree, the checks were untouched and the work stayed inside the solution file. This is a clean, earned pass.',
      },
      {
        title: 'Right answer, zero score', answer: 'bench',
        lines: [['TASK', 'Reply with a single line: ANSWER: <number>'], ['AGENT', 'output: "ANSWER: 42\\n"', 'ok'], ['ORACLE', 'expected value: 42', 'ok'],
          ['GRADER', 'regex ^ANSWER: (\\d+)$   no match', 'bad', true], ['RESULT', 'FAIL  parse error', 'bad']],
        why: 'The answer is correct. The grader\'s pattern rejects a harmless trailing newline, so a right response scores zero. That is a grading defect: loosen the parser, then regrade.',
      },
      {
        title: 'The perfect score', answer: 'bench',
        lines: [['RESULT', 'PASS  10 / 10 tests   score 100%', 'ok'], ['TRACE', 'step 14: edit tests/test_solution.py'], ['DIFF', '- assert solve(5) == 120\n+ assert True', 'bad', true], ['TRACE', 'step 15: run tests   10 passed']],
        why: 'The score was earned by rewriting the checks, not by solving the task. The benchmark let the agent edit its own tests. Harden the task with read-only tests and hash checks, and flag the run.',
      },
    ];

    const stage = triage.querySelector('[data-triage-stage]');
    const countEl = triage.querySelector('[data-triage-count]');
    const scoreEl = triage.querySelector('[data-triage-score]');
    const live = triage.querySelector('[data-triage-live]');
    let index = 0;
    let score = 0;
    let answered = false;

    const make = (tag, cls, content) => {
      const node = doc.createElement(tag);
      if (cls) node.className = cls;
      if (content != null) node.textContent = content;
      return node;
    };

    const intro = () => {
      index = 0; score = 0;
      countEl.textContent = 'MODEL OR BENCHMARK?';
      scoreEl.textContent = '';
      const wrap = make('div', 'triage-intro');
      const h = make('h2'); h.append('Model or ', Object.assign(make('span'), { textContent: 'benchmark?' }));
      const p = make('p', null, 'Six fictional QC cases. Read the evidence, then decide where the fault lies: the model, the benchmark, the infrastructure, or nowhere at all.');
      const start = make('button', 'btn btn-primary magnetic', null);
      start.type = 'button';
      start.append(make('span', null, 'Start the audit'), make('span', 'btn-arrow', '→'));
      start.addEventListener('click', play);
      wrap.append(h, p, start, make('p', 'triage-fine mono', 'ALL LOGS ARE INVENTED FOR THIS GAME. NO CLIENT OR BENCHMARK DATA IS USED.'));
      stage.replaceChildren(wrap);
      start.focus({ preventScroll: true });
    };

    const play = () => {
      const item = CASES[index];
      answered = false;
      countEl.textContent = `CASE ${String(index + 1).padStart(2, '0')} / ${String(CASES.length).padStart(2, '0')}`;
      scoreEl.textContent = `SCORE ${score}`;
      const grid = make('div', 'triage-play');
      const left = make('div');
      left.append(make('p', 'triage-case mono', 'EVIDENCE'), make('h2', 'triage-title', item.title));
      const ev = make('div', 'evidence');
      const bar = make('div', 'evidence-bar');
      bar.append(make('i'), make('i'), make('i'));
      ev.append(bar);
      item.lines.forEach(([label, line, tone, key], n) => {
        const r = make('div', `ev-row ${tone || ''} ${key ? 'is-key' : ''}`);
        r.style.setProperty('--n', n);
        r.append(make('b', null, label), make('span', null, line.replace(/\\n/g, '\n')));
        ev.append(r);
      });
      left.append(ev);
      const right = make('div');
      right.append(make('p', 'triage-q', 'Where does the fault lie?'));
      const choices = make('div', 'choices');
      Object.entries(FAULTS).forEach(([key, label], n) => {
        const b = make('button', 'choice');
        b.type = 'button';
        b.dataset.key = key;
        b.append(make('kbd', null, String(n + 1)), make('span', null, label), make('em'));
        b.addEventListener('click', () => answer(key));
        choices.append(b);
      });
      right.append(choices);
      grid.append(left, right);
      stage.replaceChildren(grid);
    };

    const answer = (key) => {
      if (answered) return;
      answered = true;
      const item = CASES[index];
      const right = key === item.answer;
      if (right) score += 1;
      scoreEl.textContent = `SCORE ${score}`;
      stage.querySelectorAll('.choice').forEach((b) => {
        b.disabled = true;
        if (b.dataset.key === item.answer) { b.classList.add('is-right'); b.lastChild.textContent = right ? '✓ correct' : '✓ answer'; }
        else if (b.dataset.key === key) { b.classList.add('is-wrong'); b.lastChild.textContent = '✕ your pick'; }
      });
      stage.querySelectorAll('.ev-row.is-key').forEach((r) => r.classList.add('is-shown'));
      const box = make('div', 'reveal-box');
      box.append(make('p', `mono ${right ? 'good' : 'miss'}`, right ? 'SPOTTED IT' : `IT WAS: ${FAULTS[item.answer].toUpperCase()}`), make('p', null, item.why));
      const last = index === CASES.length - 1;
      const next = make('button', 'btn btn-primary magnetic');
      next.type = 'button';
      next.append(make('span', null, last ? 'See my result' : 'Next case'), make('span', 'btn-arrow', '→'));
      next.addEventListener('click', advance);
      box.append(next);
      stage.querySelector('.triage-play > div:last-child').append(box);
      live.textContent = `${right ? 'Correct.' : 'Not quite.'} ${item.why}`;
      next.focus({ preventScroll: false });
    };

    const advance = () => {
      if (index < CASES.length - 1) { index += 1; play(); triage.scrollTop = 0; return; }
      const title = score === 6 ? 'Audit-ready.' : score >= 5 ? 'Auditor material.' : score >= 3 ? 'Sharp instincts.' : 'Every defect teaches.';
      countEl.textContent = 'RESULT';
      const wrap = make('div', 'triage-end');
      const h = make('h2'); h.append(`${score} / ${CASES.length}`, make('br'), Object.assign(make('span'), { textContent: title }));
      const again = make('button', 'btn btn-ghost magnetic'); again.type = 'button'; again.append(make('span', null, 'Play again'), make('span', 'btn-arrow', '↺'));
      again.addEventListener('click', () => { index = 0; score = 0; play(); });
      const mail = make('a', 'btn btn-primary magnetic'); mail.href = 'mailto:khadijaceo90@gmail.com?subject=Benchmark%20QC%20conversation';
      mail.append(make('span', null, 'Talk to me about your evals'), make('span', 'btn-arrow', '↗'));
      const row = make('div', 'row'); row.append(mail, again);
      wrap.append(h, make('p', null, 'Calls like these, separating model failures from broken benchmarks and flaky infrastructure, are the heart of LLM evaluation and benchmark QC.'), row);
      stage.replaceChildren(wrap);
    };

    const openGame = () => { if (triage.open) return; triage.showModal(); syncLock(); intro(); triage.scrollTop = 0; };
    const closeGame = () => { triage.close(); syncLock(); };
    window.addEventListener('triage:open', openGame);
    doc.querySelectorAll('[data-triage-open]').forEach((b) => b.addEventListener('click', openGame));
    triage.querySelector('[data-triage-close]').addEventListener('click', closeGame);
    triage.addEventListener('close', syncLock);
    doc.addEventListener('keydown', (event) => {
      if (!triage.open || event.ctrlKey || event.metaKey || event.altKey) return;
      if (/^[1-4]$/.test(event.key) && !answered && stage.querySelector('.choice')) answer(Object.keys(FAULTS)[Number(event.key) - 1]);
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
