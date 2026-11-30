/* =====================================================================
   HAL — site scripts. Uses Lenis (js/vendor/lenis.min.js) for smooth scrolling;
   everything else has no dependencies.
   0. Smooth scrolling (Lenis)
   1. Heading animation [data-split]
   2. Image Collage appear animation
   3. Cards track: arrows + Scroll Progress
   4. Gallery Carousel
   5. Testimonial: change quote by name
   6. Donation Form: choices and custom amount
   7. Marquee (Logo Carousel, Photo Strip): continuous movement
   8. Pinned horizontal scroll (Available Services)
   9. Illustration Card hover: running tags
   10. Tabs Showcase: switch panels
   11. FAQ: open / close answers (soft height animation)
   12. Card Stack: cards change while the page scrolls
   13. Stats: boxes grow and numbers count up
   14. Header navigation: dropdown (mega menu)
   15. Programs archive: category filter + Show more
   16. Background videos (Vimeo): load near the screen, fade in when playing
   17. Card reveal [data-reveal]: cards appear like heading lines
   18. Modals (pop-ups)
   19. Select (Dropdown listbox)
   20. Header on scroll
   ===================================================================== */

/* 0. Smooth scrolling (Lenis) — the page follows the mouse wheel / trackpad softly.
   Lenis moves the normal browser scroll, so scroll events, position: sticky and the
   pinned blocks keep working. Links to #anchors also scroll smoothly.
   Phones and tablets keep their own touch scrolling. Off when the visitor's system
   asks for reduced motion. lerp = how soft the movement is (lower = softer). */
(function () {
  if (!window.Lenis) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  window.lenis = new Lenis({
    autoRaf: true,
    lerp: 0.1,
    smoothWheel: true,
    anchors: true
  });
})();


/* 1. Heading animation [data-split]
   Text is split into words (span.sw); <br> and inner tags are kept.
   Each word gets its line number (--li), lines appear one after another.
   Starts when the top of the heading reaches 90% of the window height;
   resets when the heading goes below the window again, so it plays every time.
   Headings inside the Image Collage start together with the circle. */
(function () {
  const els = document.querySelectorAll('[data-split]');
  if (!els.length) return;

  function wrap(node) {
    Array.from(node.childNodes).forEach((child) => {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span');
          w.className = 'sw';
          w.textContent = part;
          frag.appendChild(w);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1 && child.tagName !== 'BR') {
        wrap(child);
      }
    });
  }

  function markLines(el) {
    let top = null, line = -1;
    el.querySelectorAll('.sw').forEach((w) => {
      const t = Math.round(w.offsetTop);
      if (top === null || Math.abs(t - top) > 4) { line++; top = t; }
      w.style.setProperty('--li', line);
    });
  }

  els.forEach((el) => { wrap(el); markLines(el); });
  window.addEventListener('resize', () => els.forEach(markLines));
  if (document.fonts) document.fonts.ready.then(() => els.forEach(markLines));

  const play = (el) => { el.classList.remove('no-anim'); el.classList.add('is-in'); };
  const reset = (el) => { el.classList.add('no-anim'); el.classList.remove('is-in'); };

  function check() {
    const vh = window.innerHeight;
    els.forEach((el) => {
      if (el.closest('[data-collage]')) return;
      const top = el.getBoundingClientRect().top;
      if (top <= vh * 0.9) { if (!el.classList.contains('is-in')) play(el); }
      else if (top > vh) { if (el.classList.contains('is-in')) reset(el); }
    });
  }
  window.addEventListener('scroll', check, { passive: true });
  window.addEventListener('resize', check);
  check();

  // Image Collage heading — together with the circle
  els.forEach((el) => {
    const collage = el.closest('[data-collage]');
    if (!collage) return;
    if (collage.classList.contains('is-visible')) { play(el); return; }
    const mo = new MutationObserver(() => {
      if (collage.classList.contains('is-visible')) { play(el); mo.disconnect(); }
    });
    mo.observe(collage, { attributes: true, attributeFilter: ['class'] });
  });
})();


/* 2. Image Collage — starts once, when the top of the section reaches 65% of the window height */
(function () {
  const section = document.querySelector('[data-collage]');
  if (!section) return;
  function check() {
    if (section.getBoundingClientRect().top <= window.innerHeight * 0.65) {
      section.classList.add('is-visible');
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    }
  }
  window.addEventListener('scroll', check, { passive: true });
  window.addEventListener('resize', check);
  check();
})();


/* 3. Cards track — arrows scroll by one card; Scroll Progress shows the visible part of the track */
(function () {
  document.querySelectorAll('.cards').forEach((section) => {
    const track = section.querySelector('[data-track]');
    if (!track) return;
    const prev = section.querySelector('[data-prev]');
    const next = section.querySelector('[data-next]');
    const fill = section.querySelector('[data-progress]');

    const step = () => {
      const card = track.firstElementChild;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return card ? card.getBoundingClientRect().width + gap : 300;
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      if (fill) {
        const visible = track.clientWidth / track.scrollWidth;
        const pos = max > 0 ? track.scrollLeft / max : 0;
        // fill = visible part, moves to the end while scrolling
        fill.style.width = (visible * 100) + '%';
        fill.style.transform = `translateX(${pos * (1 / visible - 1) * 100}%)`;
      }
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max - 2;
    };
    if (prev) prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    if (next) next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });
})();


/* 4. Gallery Carousel (from the previous version)
   Active photo 1046 × 600, side photos 796 × 480, 24 between them.
   Switching: arrows, click on a side photo, swipe / drag. Loops. Photos smoothly
   change size and move (transition in CSS). The caption shows the photo credit of the
   active slide (data-caption-text). No full screen view: photos are not enlarged. */
(function () {
  const gal = document.querySelector('[data-gallery]');
  if (!gal) return;
  const slides = Array.from(gal.querySelectorAll('.gallery__slide'));
  const current = gal.querySelector('[data-current]');
  const total = gal.querySelector('[data-total]');
  const caption = gal.querySelector('[data-caption]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const n = slides.length;
  let active = 0;
  const last = new Array(n).fill(null);
  if (total) total.textContent = n;

  const rel = (i) => { let p = (i - active + n) % n; if (p > n / 2) p -= n; return p; };
  const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);

  function render(first) {
    const r = rem();
    const W = 104.6 * r, H = 60 * r, GAP = 2.4 * r;   // active photo (same as --w / --h in CSS)
    const sw = 79.6 * r, sh = 48 * r;                   // side photos
    const step1 = W / 2 + GAP + sw / 2;   // centre of active → centre of first side photo
    const stepN = sw + GAP;               // between side photos
    slides.forEach((s, i) => {
      const p = rel(i);
      const a = Math.abs(p);
      const x = a === 0 ? 0 : Math.sign(p) * (step1 + (a - 1) * stepN);
      const jump = !first && last[i] !== null && Math.abs(p - last[i]) > 1;   // wraps around — no animation
      if (jump || first) s.classList.add('no-anim');
      s.style.width = (a === 0 ? W : sw) + 'px';
      s.style.height = (a === 0 ? H : sh) + 'px';
      s.style.transform = `translate(calc(-50% + ${x}px), -50%)`;
      s.style.zIndex = 10 - a;
      s.classList.toggle('is-active', p === 0);
      s.setAttribute('aria-hidden', p === 0 ? 'false' : 'true');
      last[i] = p;
      if (jump || first) { s.getBoundingClientRect(); s.classList.remove('no-anim'); }
    });
    if (current) current.textContent = active + 1;
    if (caption) {
      const t = slides[active].dataset.captionText || '';   // photo credit
      caption.textContent = t;
      caption.hidden = !t;
    }
  }
  // Control fades out while the photos move and fades back in when the new photo is in place
  const controls = gal.querySelector('.gallery__controls');
  let switchTimer = 0;
  const go = (d) => {
    active = (active + d + n) % n;
    if (controls && !reducedMotion) {
      controls.classList.add('is-switching');
      clearTimeout(switchTimer);
      switchTimer = setTimeout(() => controls.classList.remove('is-switching'), 650);   // slides move for .7s
    }
    render(false);
  };

  gal.querySelector('.gallery__arrow--prev').addEventListener('click', () => go(-1));
  gal.querySelector('.gallery__arrow--next').addEventListener('click', () => go(1));

  let x0 = null, dragged = false;
  slides.forEach((s, i) => s.addEventListener('click', () => { if (dragged) return; const p = rel(i); if (p) go(Math.sign(p)); }));
  gal.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; x0 = e.clientX; dragged = false; });
  window.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) { dragged = true; go(dx < 0 ? 1 : -1); setTimeout(() => (dragged = false), 50); }
  });

  window.addEventListener('resize', () => render(true));
  render(true);
})();


/* 5. Testimonial — change quote by name, line by line (from the previous version):
   lines of the current quote leave upwards with blur, lines of the new one rise from below.
   The quote mark and the author's name fade out with the old lines; the mark comes back with the
   new lines, the name after them. */
(function () {
  const root = document.querySelector('[data-testimonial]');
  if (!root) return;
  const quote = root.querySelector('[data-quote-text]');
  const author = root.querySelector('[data-quote-author]');   // name under the quote = the story's tab name
  const mark = root.querySelector('.testimonial__mark');      // quote mark: fades out and in with the quote
  const items = Array.from(root.querySelectorAll('.segmented__item'));
  const LEAVE = 750;
  let busy = false;

  function toLines(text) {
    quote.innerHTML = text.split(' ').map((w) => `<span>${w}</span>`).join(' ');
    const lines = [];
    let top = null;
    quote.querySelectorAll('span').forEach((s) => {
      if (s.offsetTop !== top) { lines.push([]); top = s.offsetTop; }
      lines[lines.length - 1].push(s.textContent);
    });
    quote.innerHTML = lines.map((l, i) => `<span class="line" style="--i:${i}">${l.join(' ')}</span>`).join('');
  }
  const activeText = () => (items.find((x) => x.classList.contains('is-active')) || items[0]).dataset.quote;

  toLines(activeText());
  if (document.fonts) document.fonts.ready.then(() => { if (!busy) toLines(activeText()); });
  window.addEventListener('resize', () => { if (!busy) toLines(activeText()); });

  items.forEach((item) => item.addEventListener('click', () => {
    if (busy || item.classList.contains('is-active')) return;
    busy = true;
    items.forEach((x) => { x.classList.toggle('is-active', x === item); x.setAttribute('aria-selected', x === item); });
    quote.classList.add('is-leave');
    if (author) author.classList.add('is-leave');
    if (mark) mark.classList.add('is-leave');
    setTimeout(() => {
      quote.classList.remove('is-leave');
      quote.classList.add('is-pre');
      toLines(item.dataset.quote);
      quote.getBoundingClientRect();
      requestAnimationFrame(() => { quote.classList.remove('is-pre'); setTimeout(() => (busy = false), 300); });
      if (mark) setTimeout(() => mark.classList.remove('is-leave'), 100);          // together with the first new line
      if (author) {
        author.textContent = item.textContent.trim();
        const lines = quote.querySelectorAll('.line').length;
        setTimeout(() => author.classList.remove('is-leave'), 300 + lines * 120);   // after the new lines
      }
    }, LEAVE);
  }));
})();


/* 6. Donation Form — one option per group; typing a custom amount clears the preset
   amount, choosing a preset amount clears the field. */
(function () {
  const groups = document.querySelectorAll('[data-choice]');
  const custom = document.querySelector('[data-custom]');
  const amounts = document.querySelector('[data-amounts]');
  groups.forEach((group) => {
    const btns = group.querySelectorAll('.choice__item');
    btns.forEach((b) => b.addEventListener('click', () => {
      btns.forEach((x) => { x.classList.toggle('is-active', x === b); x.setAttribute('aria-checked', x === b); });
      if (group === amounts && custom) custom.value = '';
    }));
  });
  if (custom && amounts) {
    custom.addEventListener('input', () => {
      custom.value = custom.value.replace(/[^0-9.,]/g, '');
      if (custom.value) amounts.querySelectorAll('.choice__item').forEach((x) => { x.classList.remove('is-active'); x.setAttribute('aria-checked', false); });
    });
  }
})();


/* 7. Marquee — Logo Carousel and Photo Strip move continuously and slowly from right to left.
   The set of items is copied until it is wider than two windows, then the track
   moves by the width of one set and starts again without a visible jump.
   Same speed for every marquee on the site. */
(function () {
  const SPEED = 40;   // px per second at 1440 (scales with rem)
  document.querySelectorAll('[data-marquee]').forEach((viewport) => {
    const track = viewport.firstElementChild;
    const originals = Array.from(track.children);

    function build() {
      track.classList.remove('is-running');
      track.querySelectorAll('[data-clone]').forEach((c) => c.remove());
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      const first = originals[0];
      const lastEl = originals[originals.length - 1];
      const setWidth = lastEl.offsetLeft + lastEl.offsetWidth - first.offsetLeft + gap;
      const copies = Math.ceil((viewport.clientWidth * 2) / setWidth);
      for (let c = 0; c < copies; c++) {
        originals.forEach((li) => {
          const clone = li.cloneNode(true);
          clone.setAttribute('data-clone', '');
          clone.setAttribute('aria-hidden', 'true');
          track.appendChild(clone);
        });
      }
      const r = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10;
      track.style.setProperty('--loop', setWidth + 'px');
      track.style.setProperty('--duration', (setWidth / (SPEED * r)) + 's');
      track.getBoundingClientRect();
      track.classList.add('is-running');
    }

    let t;
    window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(build, 150); });
    if (document.readyState === 'complete') build(); else window.addEventListener('load', build);
  });
})();


/* 8. Pinned horizontal scroll (Card Carousel: Available Services, What You'll Learn, Ways to Collaborate)
   The first card starts on column 3 (CSS padding-left: 304 at 1440). While the page scrolls down,
   the section is pinned and the cards move left 1:1 with the scroll. It ends when the right edge
   of the last card reaches column 3 from the right (the same 304 from the right edge);
   then the page scrolls down as usual. While pinned, the heading and cards are centred vertically in the window. */
(function () {
  document.querySelectorAll('[data-pin]').forEach((section) => {
    const pin = section.querySelector('.cards__pin');
    const track = section.querySelector('[data-pin-track]');
    const cards = track.children;
    let distance = 0, pinTop = 0;

    function measure() {
      track.style.transform = 'none';
      const last = cards[cards.length - 1];
      const vh = window.innerHeight;
      const inset = parseFloat(getComputedStyle(track).paddingLeft) || 0;   // 304 at 1440
      // measured against the track's own width (= the section width), not the window,
      // so a scrollbar or a resized pane cannot shift the end point
      distance = Math.max(0, last.offsetLeft + last.offsetWidth - (track.clientWidth - inset));
      const h = pin.offsetHeight;
      const pad = parseFloat(getComputedStyle(pin).paddingBottom) || 0;
      // content (heading + cards, without the section paddings) is centred in the window;
      // if it is taller than the window, the cards are aligned to the bottom of the window
      pinTop = h - 2 * pad <= vh ? (vh - h) / 2 : vh - h + pad;
      section.style.setProperty('--pin-top', pinTop + 'px');
      section.style.height = (h + distance) + 'px';
      update();
    }
    function update() {
      const scrolled = pinTop - section.getBoundingClientRect().top;
      const x = Math.min(distance, Math.max(0, scrolled));
      track.style.transform = `translate3d(${-x}px, 0, 0)`;
    }

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', measure);
    if (document.fonts) document.fonts.ready.then(measure);
    window.addEventListener('load', measure);
    // re-measure whenever the section width changes (window, pane, zoom), even without a resize event
    if ('ResizeObserver' in window) {
      let w = 0;
      new ResizeObserver(([entry]) => {
        const nw = Math.round(entry.contentRect.width);
        if (nw !== w) { w = nw; measure(); }
      }).observe(section);
    }
    measure();
  });
})();


/* 9. Illustration Card hover: running tags (from the previous version).
   On hover the tags run right to left without stopping: after the last tag comes the first one again.
   When the cursor leaves, the line smoothly returns to the start. */
(function () {
  const SPEED = 50;   // px per second at 1440 (scales with rem)
  document.querySelectorAll('[data-hover-card]').forEach((card) => {
    const track = card.querySelector('.tag-list__track');
    if (!track) return;
    // copy the tags once, with a marker between the sets, so the line is seamless
    // (when the list already starts with a marker, as in the Program Card, no extra marker is needed)
    const originals = Array.from(track.children);
    const startsWithMarker = originals[0].classList.contains('marker');
    let firstClone = null;
    if (!startsWithMarker) {
      const sep = document.createElement('li');
      sep.className = 'marker';
      sep.setAttribute('aria-hidden', 'true');
      track.appendChild(sep);
    }
    originals.forEach((li) => {
      const clone = li.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
      if (!firstClone) firstClone = clone;
    });
    let anim = null;

    card.addEventListener('mouseenter', () => {
      const loop = firstClone.offsetLeft - originals[0].offsetLeft;
      const r = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10;
      if (anim) anim.cancel();
      track.style.transition = 'none';
      track.style.transform = 'translateX(0)';
      anim = track.animate(
        [{ transform: 'translateX(0)' }, { transform: `translateX(${-loop}px)` }],
        { duration: (loop / (SPEED * r)) * 1000, iterations: Infinity, easing: 'linear' }
      );
    });
    card.addEventListener('mouseleave', () => {
      if (!anim) return;
      const current = getComputedStyle(track).transform;
      anim.cancel(); anim = null;
      track.style.transition = 'none';
      track.style.transform = current;
      track.getBoundingClientRect();
      track.style.transition = 'transform .5s ease';
      track.style.transform = 'translateX(0)';
    });
  });
})();


/* 10. Tabs Showcase — a click on a tab shows its panel (tabs and panels are linked by aria-controls / id).
   Soft switch: the active tab's background, line and caret change smoothly (CSS); the old panel
   fades out while the new one fades in (.is-active); then .is-in plays the panel's own appear:
   the photo first, then the chips in a loose order (CSS delays). The first panel plays the same
   appear when the block comes into view. Keyboard: ↑ ↓ move between tabs. */
(function () {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-tabs]').forEach((root) => {
    const tabs = Array.from(root.querySelectorAll('[role="tab"]'));
    const panelOf = (t) => document.getElementById(t.getAttribute('aria-controls'));
    let current = tabs.find((t) => t.classList.contains('is-active')) || tabs[0];
    let seen = false;   // the block has been in view at least once

    function show(panel) {
      panel.hidden = false;
      panel.classList.remove('is-in');
      void panel.offsetWidth;                  // start state before the fade-in
      panel.classList.add('is-active');
      if (seen) setTimeout(() => panel.classList.add('is-in'), reduced ? 0 : 150);
    }
    function hide(panel) {
      panel.classList.remove('is-active');
      const done = () => { if (!panel.classList.contains('is-active')) { panel.hidden = true; panel.classList.remove('is-in'); } };
      if (reduced) done(); else setTimeout(done, 450);   // after the fade-out
    }
    function select(tab) {
      if (tab === current) return;
      tabs.forEach((t) => {
        const on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      hide(panelOf(current));
      show(panelOf(tab));
      current = tab;
    }
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        const next = tabs[(i + (e.key === 'ArrowDown' ? 1 : -1) + tabs.length) % tabs.length];
        select(next); next.focus();
      });
    });

    // First appear: when 40% of the panel area is visible
    const box = root.querySelector('.tab-panels');
    const play = () => { seen = true; panelOf(current).classList.add('is-in'); };
    if (reduced || !('IntersectionObserver' in window)) { play(); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { play(); io.disconnect(); }
    }, { threshold: 0.4 });
    io.observe(box);
  });
})();


/* 11. FAQ — each question opens and closes its answer (aria-expanded + hidden).
   Soft open / close (reference: tastego.pl): the panel height animates from 0 to the
   height of the answer (and back) over .3s — the transition itself is in CSS. After opening
   the height is set back to auto, so the answer still fits when the window is resized. */
(function () {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.faq-item__header').forEach((btn) => {
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    let onEnd = null;
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (onEnd) { panel.removeEventListener('transitionend', onEnd); onEnd = null; }
      if (reduced) { panel.hidden = !open; panel.style.height = ''; return; }

      if (open) {
        const from = panel.hidden ? 0 : panel.getBoundingClientRect().height;  // may be mid-closing
        panel.hidden = false;
        panel.style.height = from + 'px';
        panel.offsetHeight;                               // apply the start height
        panel.style.height = panel.scrollHeight + 'px';
        onEnd = (e) => { if (e.target !== panel || e.propertyName !== 'height') return; panel.style.height = ''; panel.removeEventListener('transitionend', onEnd); onEnd = null; };
      } else {
        panel.style.height = panel.getBoundingClientRect().height + 'px';
        panel.offsetHeight;
        panel.style.height = '0px';
        onEnd = (e) => { if (e.target !== panel || e.propertyName !== 'height') return; panel.hidden = true; panel.style.height = ''; panel.removeEventListener('transitionend', onEnd); onEnd = null; };
      }
      panel.addEventListener('transitionend', onEnd);
    });
  });
})();


/* 12. Card Stack — the section is pinned while the page scrolls; the cards change one after another.
   At the start one card is shown. The next card comes up from below and lies on top of it;
   the cards underneath move back: each one 16 higher and 34 narrower (1260 → 1226 → 1192).
   Up to 2 cards are visible behind the top one. Each card shows its number in the counter (1 / 3).
   Scroll for one card = 80% of the window height. */
(function () {
  document.querySelectorAll('[data-stack]').forEach((section) => {
    const pin = section.querySelector('.card-stack__pin');
    const cards = Array.from(section.querySelectorAll('.split-card'));
    const n = cards.length;
    let step = 0, pinTop = 0;
    const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);

    function measure() {
      const vh = window.innerHeight;
      step = vh * 0.8;
      const h = pin.offsetHeight;
      const pad = parseFloat(getComputedStyle(pin).paddingBottom) || 0;
      pinTop = h - 2 * pad <= vh ? (vh - h) / 2 : vh - h + pad;
      section.style.setProperty('--pin-top', pinTop + 'px');
      section.style.height = (h + step * (n - 1)) + 'px';
      update();
    }
    function update() {
      const r = rem();
      const vh = window.innerHeight;
      const scrolled = pinTop - section.getBoundingClientRect().top;
      const p = Math.min(n - 1, Math.max(0, scrolled / step));
      cards.forEach((card, i) => {
        let y = 0, s = 1, o = 1;
        if (i <= p) {
          const d = Math.min(p - i, 2);                  // how deep the card is in the stack
          y = -1.6 * r * d;                              // 16 higher for each card on top of it
          s = (126 - 3.4 * d) / 126;                     // 1260 → 1226 → 1192
          o = p - i > 2 ? Math.max(0, 3 - (p - i)) : 1;  // deeper than 2 cards → fades out
        } else {
          y = Math.min(1, i - p) * vh;                   // still below; comes up from the bottom of the window
        }
        card.style.transform = `translate3d(0, ${y}px, 0) scale(${s})`;
        card.style.opacity = o;
        card.style.zIndex = i + 1;                       // later cards lie on top
        const top = Math.round(p) === i;
        card.toggleAttribute('inert', !top);
        card.setAttribute('aria-hidden', top ? 'false' : 'true');
      });
    }

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', measure);
    if (document.fonts) document.fonts.ready.then(measure);
    window.addEventListener('load', measure);
    // re-measure whenever the section width changes (window, pane, zoom), even without a resize event
    if ('ResizeObserver' in window) {
      let w = 0;
      new ResizeObserver(([entry]) => {
        const nw = Math.round(entry.contentRect.width);
        if (nw !== w) { w = nw; measure(); }
      }).observe(section);
    }
    measure();
  });
})();


/* 13. Stats — appear animation (as on realfood.gov). When a stat comes near the window
   (100 before it, 10% of it visible) it gets .is-in: the green box grows from the bottom (CSS)
   and the number counts up from 0 to its value with the same timing:
   2s, easing cubic-bezier(.16, 1, .3, 1), delay .15s × position. Plays once.
   The number keeps its own format: "99.9%" counts with one decimal, "250+" keeps the "+". */
(function () {
  const stats = document.querySelectorAll('.stat');
  if (!stats.length) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DURATION = 2000, STEP = 150;

  // cubic-bezier(.16, 1, .3, 1) — same curve as the CSS transition
  function bezier(x1, y1, x2, y2) {
    const a = (p1, p2) => 1 - 3 * p2 + 3 * p1, b = (p1, p2) => 3 * p2 - 6 * p1, c = (p1) => 3 * p1;
    const at = (t, p1, p2) => ((a(p1, p2) * t + b(p1, p2)) * t + c(p1)) * t;
    const slope = (t, p1, p2) => 3 * a(p1, p2) * t * t + 2 * b(p1, p2) * t + c(p1);
    return (x) => {
      let t = x;
      for (let i = 0; i < 8; i++) { const s = slope(t, x1, x2); if (!s) break; t -= (at(t, x1, x2) - x) / s; }
      return at(Math.min(1, Math.max(0, t)), y1, y2);
    };
  }
  const ease = bezier(.16, 1, .3, 1);

  function count(el, delay) {
    const text = el.textContent.trim();
    const m = text.match(/^([^\d]*)([\d.,]+)(.*)$/);
    if (!m) return;
    const target = parseFloat(m[2].replace(/,/g, ''));
    const decimals = (m[2].split('.')[1] || '').length;
    const show = (v) => { el.textContent = m[1] + v.toFixed(decimals) + m[3]; };
    show(0);
    setTimeout(() => {
      const t0 = performance.now();
      (function frame(now) {
        const p = Math.min(1, (now - t0) / DURATION);
        show(target * ease(p));
        if (p < 1) requestAnimationFrame(frame); else el.textContent = text;
      })(t0);
    }, delay);
  }

  if (reduced || !('IntersectionObserver' in window)) { stats.forEach((s) => s.classList.add('is-in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const stat = e.target;
      io.unobserve(stat);
      const i = parseFloat(getComputedStyle(stat).getPropertyValue('--i')) || 0;
      stat.classList.add('is-in');
      const num = stat.querySelector('[data-count]');
      if (num) count(num, i * STEP);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px 100px 0px' });
  stats.forEach((s) => io.observe(s));
})();

/* 14. Header navigation: dropdown (mega menu). Motion is in CSS (see "Nav dropdown").
   Top-level items are buttons (no link). Mouse: opens on hover, closes ~200ms after the
   pointer leaves the item and its dropdown. Touch / keyboard: click, Enter or Space toggles.
   Esc, a click outside (on the overlay) or scrolling the page closes it.
   State: .nav-item.is-open, button[aria-expanded], .site-header.is-menu-open (shows the overlay). */
(function () {
  const items = Array.from(document.querySelectorAll('[data-nav-item]'));
  if (!items.length) return;
  const header = items[0].closest('.site-header');
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  const CLOSE_DELAY = 200;
  let current = null;
  let timer = 0;

  function open(item) {
    clearTimeout(timer);
    if (current === item) return;
    if (current) {
      // switching items: the panel stays open — swap the panels without the unroll / roll-up,
      // only the links and the promo card of the new item animate in
      const prev = current;
      instant(prev); instant(item);
      setState(prev, false);
    }
    setState(item, true);
    current = item;
    header.classList.add('is-menu-open');
  }
  function instant(item) {
    const dd = item.querySelector('.nav-dropdown');
    dd.classList.add('is-instant');
    requestAnimationFrame(() => requestAnimationFrame(() => dd.classList.remove('is-instant')));
  }
  function close() {
    clearTimeout(timer);
    if (!current) return;
    setState(current, false);
    current = null;
    header.classList.remove('is-menu-open');
  }
  function setState(item, isOpen) {
    item.classList.toggle('is-open', isOpen);
    item.querySelector('.nav-link').setAttribute('aria-expanded', String(isOpen));
  }

  items.forEach((item) => {
    const btn = item.querySelector('.nav-link');
    item.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && canHover.matches) open(item); });
    item.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse' || !canHover.matches) return;
      clearTimeout(timer);
      timer = setTimeout(close, CLOSE_DELAY);
    });
    btn.addEventListener('click', () => {
      // a mouse hover has already opened it; the click must not close it again
      if (current === item && canHover.matches && item.matches(':hover')) return;
      if (current === item) close(); else open(item);
    });
    // keyboard: leaving the item with Tab closes it
    item.addEventListener('focusout', (e) => { if (current === item && !item.contains(e.relatedTarget)) close(); });
    // a link in the dropdown (e.g. "Contact us", which opens the form) closes the menu
    item.querySelectorAll('.nav-dropdown a').forEach((a) => a.addEventListener('click', close));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !current) return;
    const btn = current.querySelector('.nav-link');
    close();
    btn.focus();
  });
  document.addEventListener('click', (e) => { if (current && !current.contains(e.target)) close(); });
  window.addEventListener('scroll', () => { if (current) close(); }, { passive: true });
})();

/* 15. Programs archive: category filter + Show more.
   Filter chips ([data-filter]) show only the cards whose data-category contains that slug
   ("all" shows every card). The choice is kept in the URL (?category=slug), so a link such as
   programs.html?category=health opens the page already filtered.
   Show more: the first 9 matching cards are visible; each click reveals 9 more; the button
   hides when there is nothing left. An empty category shows the empty message.
   Motion when the filter changes (same feel as the header dropdown):
   1) the cards on screen fade out (.18s);
   2) the grid changes its height smoothly (.45s), so the page below does not jump;
   3) the new cards appear in the common card style: rise 3rem, fade in, lose a light blur
      (.9s, 120ms apart) — the same motion as [data-reveal] (Features on Image).
   On first load the cards appear the same way, just after the page title.
   Show more uses steps 2 and 3 for the added cards. Off with prefers-reduced-motion.
   WordPress: the same can be done server-side (category archive / AJAX "Load more");
   run the same appear animation on the cards that arrive. */
(function () {
  const grid = document.querySelector('[data-program-grid]');
  if (!grid) return;
  const PAGE = 9;
  const EASE = 'cubic-bezier(.33, 1, .68, 1)';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cards = Array.from(grid.querySelectorAll('.program-card'));
  const chips = Array.from(document.querySelectorAll('[data-filter-bar] [data-filter]'));
  const more = document.querySelector('[data-program-more]');
  const moreWrap = more && more.parentElement;
  const empty = document.querySelector('[data-program-empty]');
  let filter = 'all';
  let limit = PAGE;
  let run = 0;                       // id of the latest change; older animations stop

  const matches = (card) => filter === 'all' || (card.dataset.category || '').split(/\s+/).includes(filter);
  const shown = () => cards.filter((c) => !c.hidden);

  function render() {
    const list = cards.filter(matches);
    cards.forEach((c) => { c.hidden = true; });
    list.forEach((c, i) => { c.hidden = i >= limit; });
    if (moreWrap) moreWrap.hidden = list.length <= limit;
    if (empty) empty.hidden = list.length > 0;
    chips.forEach((chip) => chip.setAttribute('aria-pressed', String(chip.dataset.filter === filter)));
  }

  // cards appear in the common card style (same as [data-reveal] in Features on Image):
  // rise 3rem, fade in, lose a light blur; one after another, 120ms apart
  function appear(list, startDelay = 0) {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    list.forEach((card, i) => {
      const delay = startDelay + Math.min(i, 8) * 120;
      card.animate(
        [{ transform: `translateY(${3 * rem}px)` }, { transform: 'none' }],
        { duration: 900, delay, easing: EASE, fill: 'backwards' }
      );
      card.animate(
        [{ opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0)' }],
        { duration: 800, delay, easing: 'ease', fill: 'backwards' }
      );
    });
  }
  // the grid goes smoothly from its old height to the new one
  function resize(from) {
    const to = grid.offsetHeight;
    if (Math.abs(to - from) < 1) return;
    grid.style.overflow = 'clip';                   // cards below the moving edge stay hidden
    const anim = grid.animate([{ height: from + 'px' }, { height: to + 'px' }], { duration: 450, easing: 'cubic-bezier(.65, 0, .35, 1)' });
    const done = () => { grid.style.overflow = ''; };
    anim.onfinish = done; anim.oncancel = done;
  }

  async function update(change, animateOut) {
    const id = ++run;
    if (reduced) { change(); render(); return; }
    grid.getAnimations().forEach((a) => a.cancel());
    const before = new Set(shown());
    if (animateOut && before.size) {
      const outs = [...before].map((c) => {
        c.getAnimations().forEach((a) => a.cancel());
        return c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease', fill: 'forwards' });
      });
      await Promise.all(outs.map((a) => a.finished.catch(() => {})));
      if (id !== run) return;                       // another chip was clicked meanwhile
    }
    const from = grid.offsetHeight;
    change(); render();
    cards.forEach((c) => c.getAnimations().forEach((a) => a.cancel()));   // clear the fade-out
    resize(from);
    appear(animateOut ? shown() : shown().filter((c) => !before.has(c)));
  }

  function setFilter(value, updateUrl) {
    const next = chips.some((c) => c.dataset.filter === value) ? value : 'all';
    if (updateUrl && next === filter) return;
    update(() => { filter = next; limit = PAGE; }, updateUrl);
    if (updateUrl) {
      const url = new URL(window.location.href);
      if (next === 'all') url.searchParams.delete('category'); else url.searchParams.set('category', next);
      history.replaceState(null, '', url);
    }
  }

  chips.forEach((chip) => chip.addEventListener('click', () => setFilter(chip.dataset.filter, true)));
  if (more) more.addEventListener('click', () => update(() => { limit += PAGE; }, false));

  // first load: the right cards appear in the same style, just after the page title
  filter = new URLSearchParams(window.location.search).get('category') || 'all';
  if (!chips.some((c) => c.dataset.filter === filter)) filter = 'all';
  render();
  if (!reduced) appear(shown(), 200);
})();

/* 16. Background videos (Vimeo) — Home Hero and Testimonial.
   iframe[data-vimeo] gets its src (data-src) only when the block comes near the screen,
   so the page loads fast. The poster photo stays visible until the video really plays
   (Vimeo Player API: "play" / "timeupdate"), then the video fades in (.is-playing).
   Off screen the video pauses; back on screen it plays again.
   With prefers-reduced-motion the video is not loaded at all — only the photo is shown. */
(function () {
  const frames = Array.from(document.querySelectorAll('iframe[data-vimeo]'));
  if (!frames.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  frames.forEach((frame) => {
    let player = null;
    const show = () => frame.classList.add('is-playing');

    function start() {
      if (!frame.src) frame.src = frame.dataset.src;
      if (!window.Vimeo || !window.Vimeo.Player) { frame.addEventListener('load', show, { once: true }); return; }
      if (!player) {
        player = new window.Vimeo.Player(frame);
        player.on('play', show);
        player.on('timeupdate', show);
        player.ready().then(() => player.setVolume(0)).catch(() => {});
      }
      player.play().catch(() => {});
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) start();
        else if (player) player.pause().catch(() => {});
      });
    }, { rootMargin: '300px 0px' });
    io.observe(frame.parentElement);
  });
})();

/* 17. Card reveal [data-reveal] / [data-reveal-item] (Features on Image tiles, Image Highlights) — same trigger as the headings.
   [data-reveal-manual]: the group only gets its order (--i); another script adds .is-in.
   plays when the top of the card row reaches 90% of the window height, resets when the row
   goes below the window again, so it plays every time. Each card gets its order (--i). */
(function () {
  // [data-reveal] = a group (children appear one by one), [data-reveal-item] = a single element
  const groups = Array.from(document.querySelectorAll('[data-reveal], [data-reveal-item]'));
  if (!groups.length) return;
  // order: --i by position, or an own delay (data-reveal-delay, ms) for a looser order
  groups.forEach((g) => {
    if (!g.hasAttribute('data-reveal')) return;
    Array.from(g.children).forEach((card, i) => {
      if (card.dataset.revealDelay) { card.style.setProperty('--i', 0); card.style.setProperty('--reveal-delay', card.dataset.revealDelay + 'ms'); }
      else card.style.setProperty('--i', i);
    });
  });

  // [data-reveal-on-scroll] (Image Highlights chips): waits for the visitor to scroll down,
  // then plays once at least 60% of the block it sits on (its parent) is in the window
  let scrolled = false;
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const seen = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
    return r.height ? seen / r.height : 0;
  };

  function check() {
    const vh = window.innerHeight;
    if (window.scrollY > 10) scrolled = true;
    groups.forEach((g) => {
      if (g.hasAttribute('data-reveal-manual')) return;   // another script decides when it plays
      const onScroll = g.hasAttribute('data-reveal-on-scroll');
      const ref = onScroll ? g.parentElement : g;
      const top = ref.getBoundingClientRect().top;
      const ready = onScroll ? scrolled && visible(ref) >= 0.6 : top <= vh * 0.9;
      if (ready) { if (!g.classList.contains('is-in')) { g.classList.remove('no-anim'); g.classList.add('is-in'); } }
      else if (top > vh && g.classList.contains('is-in')) { g.classList.add('no-anim'); g.classList.remove('is-in'); }
    });
  }
  window.addEventListener('scroll', check, { passive: true });
  window.addEventListener('resize', check);
  check();
})();

/* 18. Modals (pop-ups): Contact us, Join the program.
   A trigger [data-modal-open="NAME"] opens #NAME-modal.
   Open: the page is dimmed (overlay, as for the nav dropdown), the white sheet rises
   from the bottom (CSS transform), then the items marked data-modal-item appear one by
   one (CSS transition-delay, --i = order).
   Close: button, Esc. Page scroll is locked while a modal is open; focus stays inside
   the modal and returns to the trigger on close. Submit is a prototype stub: it checks
   the required fields (empty ones turn red) and closes the modal. */
(function () {
  const modals = document.querySelectorAll('.modal');
  if (!modals.length) return;
  const root = document.documentElement;

  function lockScroll() {
    // Locking the scroll removes the page scrollbar; pad the page by its width so nothing jumps sideways
    const gap = window.innerWidth - root.clientWidth;
    if (gap > 0) root.style.paddingRight = gap + 'px';
    root.style.overflow = 'hidden';
    if (window.lenis) window.lenis.stop();
  }
  function unlockScroll() {
    root.style.overflow = '';
    root.style.paddingRight = '';
    if (window.lenis) window.lenis.start();
  }

  modals.forEach((modal) => {
    const name = modal.id.replace(/-modal$/, '');
    const sheet = modal.querySelector('.modal__sheet');
    const overlay = modal.querySelector('.modal__overlay');
    const form = modal.querySelector('form');
    let lastFocus = null;

    const isOpen = () => modal.classList.contains('is-open');
    const focusables = () => [...modal.querySelectorAll('button, input:not([type="hidden"]), textarea, select, a[href]')]
      .filter((el) => !el.disabled && el.offsetParent !== null);

    function open(e) {
      if (e) e.preventDefault();
      lastFocus = document.activeElement;
      lockScroll();
      modal.hidden = false;
      sheet.scrollTop = 0;
      void modal.offsetWidth;                     // apply the start state before animating
      modal.classList.add('is-open');
      modal.querySelector('.modal__close').focus({ preventScroll: true });
    }

    function close() {
      if (!isOpen()) return;
      modal.dispatchEvent(new CustomEvent('modal:close'));   // e.g. closes an open Select
      modal.classList.remove('is-open');
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    }

    // When the overlay has faded out: hide the modal and give the page its scroll back
    // (done at the very end, so the scrollbar does not reappear under the sliding sheet)
    overlay.addEventListener('transitionend', (e) => {
      if (e.target !== overlay || isOpen()) return;
      modal.hidden = true;
      unlockScroll();
    });

    document.querySelectorAll(`[data-modal-open="${name}"]`).forEach((el) => el.addEventListener('click', open));

    // A link to page.html#NAME opens this modal on arrival (handy for direct links and the dev handoff)
    if (location.hash === '#' + name) window.addEventListener('load', () => setTimeout(() => open(), 300));
    modal.querySelectorAll('[data-modal-close]').forEach((el) => el.addEventListener('click', close));

    document.addEventListener('keydown', (e) => {
      if (!isOpen()) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'Tab') {                       // keep focus inside the modal
        const list = focusables();
        const first = list[0], last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    if (!form) return;
    // Errors (red fields, design-system Error state) are shown only after the first submit attempt
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      form.classList.add('was-submitted');
      form.querySelectorAll('[data-select]').forEach((sel) => sel.dispatchEvent(new CustomEvent('select:validate')));
      const invalid = form.querySelector(':invalid, [data-select].is-error .select__button');
      if (invalid) { invalid.focus(); return; }
      // Prototype: no sending. WordPress: post to the form plugin / endpoint here.
      form.reset();
      form.classList.remove('was-submitted');
      close();
    });
  });
})();

/* 19. Select (design system: Dropdown) — a button + listbox instead of the native <select>,
   so the open list matches the design (Dropdown menu / Dropdown item).
   Mouse: click the field, click an option. Keyboard: Enter / Space / ↓ open; ↑ ↓ Home End move;
   Enter / Space choose; Esc closes (without closing the modal); Tab closes.
   The value is stored in the hidden input (name = the form field). [data-required] → Error
   state after a submit attempt if nothing is chosen. */
(function () {
  document.querySelectorAll('[data-select]').forEach((sel) => {
    const button = sel.querySelector('.select__button');
    const valueEl = sel.querySelector('.select__value');
    const input = sel.querySelector('input[type="hidden"]');
    const menu = sel.querySelector('.select__menu');
    const options = [...sel.querySelectorAll('.select__option')];
    const placeholder = valueEl.dataset.placeholder;
    let active = -1;

    const isOpen = () => sel.classList.contains('is-open');

    function setActive(i) {
      active = Math.max(0, Math.min(options.length - 1, i));
      options.forEach((o, k) => o.classList.toggle('is-active', k === active));
      menu.setAttribute('aria-activedescendant', options[active].id);
      options[active].scrollIntoView({ block: 'nearest' });
    }

    function open() {
      sel.classList.add('is-open');
      button.setAttribute('aria-expanded', 'true');
      const chosen = options.findIndex((o) => o.getAttribute('aria-selected') === 'true');
      setActive(chosen >= 0 ? chosen : 0);
      menu.focus({ preventScroll: true });
    }

    function close(focusButton) {
      if (!isOpen()) return;
      sel.classList.remove('is-open');
      button.setAttribute('aria-expanded', 'false');
      options.forEach((o) => o.classList.remove('is-active'));
      menu.removeAttribute('aria-activedescendant');
      if (focusButton) button.focus({ preventScroll: true });
    }

    function choose(i) {
      options.forEach((o, k) => o.setAttribute('aria-selected', String(k === i)));
      input.value = options[i].dataset.value;
      valueEl.textContent = options[i].textContent.trim();
      valueEl.classList.remove('is-placeholder');
      sel.classList.add('has-value');
      sel.classList.remove('is-error');
      close(true);
    }

    function reset() {
      options.forEach((o) => o.setAttribute('aria-selected', 'false'));
      input.value = '';
      valueEl.textContent = placeholder;
      valueEl.classList.add('is-placeholder');
      sel.classList.remove('has-value', 'is-error');
      close(false);
    }

    button.addEventListener('click', () => (isOpen() ? close(true) : open()));
    button.addEventListener('keydown', (e) => {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(); }
    });

    options.forEach((o, i) => {
      o.addEventListener('click', () => choose(i));
      o.addEventListener('mousemove', () => { if (active !== i) setActive(i); });
    });

    menu.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
      else if (e.key === 'End') { e.preventDefault(); setActive(options.length - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }   // only the list closes
      else if (e.key === 'Tab') { close(false); }
    });

    // Click outside closes the list
    document.addEventListener('pointerdown', (e) => { if (isOpen() && !sel.contains(e.target)) close(false); });

    const form = sel.closest('form');
    if (form) form.addEventListener('reset', () => setTimeout(reset));
    sel.addEventListener('select:validate', () => {
      sel.classList.toggle('is-error', sel.hasAttribute('data-required') && !input.value);
    });
    const modal = sel.closest('.modal');
    if (modal) modal.addEventListener('modal:close', () => close(false));
  });
})();

/* 20. Header on scroll (reference: hejlfoundation.org).
   · The header is fixed. Scrolling down hides it, scrolling up shows it again; near the top of the
     page it is always visible. It never hides while its dropdown is open.
   · Theme: when the header is over a section marked data-header-theme="dark" (Home Hero,
     Features on Image, Testimonial, Footer), .on-dark switches the logo and the search icon to white. */
(function () {
  const header = document.querySelector('[data-site-header]');
  if (!header) return;
  const darkSections = [...document.querySelectorAll('[data-header-theme="dark"]')];
  const SHOW_ZONE = 120;    // px from the top where the header is always shown
  const DELTA = 6;          // ignore tiny scroll jitter
  let lastY = window.scrollY;
  let ticking = false;

  function updateTheme() {
    // the line through the middle of the header decides the theme
    const r = header.getBoundingClientRect();
    const y = r.top + r.height / 2;
    const onDark = darkSections.some((s) => { const b = s.getBoundingClientRect(); return b.top <= y && b.bottom >= y; });
    header.classList.toggle('on-dark', onDark);
  }

  function update() {
    ticking = false;
    const y = window.scrollY;
    const diff = y - lastY;
    if (y <= SHOW_ZONE) header.classList.remove('is-hidden');
    else if (Math.abs(diff) > DELTA && !header.classList.contains('is-menu-open')) {
      header.classList.toggle('is-hidden', diff > 0);
    }
    if (Math.abs(diff) > DELTA || y <= SHOW_ZONE) lastY = y;
    updateTheme();
  }

  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', updateTheme);
  // keyboard users: show the header when something inside it gets focus
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
  updateTheme();
})();
