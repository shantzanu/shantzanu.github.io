(() => {
  const header = document.querySelector('.topbar');
  const menu = document.querySelector('.menu');
  const nav = document.getElementById('navigation');
  const links = Array.from(nav.querySelectorAll('a'));
  const sections = links.map(link => document.querySelector(link.hash));

  function showMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  menu.addEventListener('click', e => {
    const open = !nav.classList.contains('open');
    showMenu(open);
    if (open && e.detail === 0) links[0].focus();
  });
  document.addEventListener('click', e => {
    if (!header.contains(e.target) || e.target.closest('a')) showMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      showMenu(false);
      menu.focus();
    }
  });
  header.addEventListener('focusout', e => {
    if (e.relatedTarget && !header.contains(e.relatedTarget)) showMenu(false);
  });

  function updateNavigation() {
    const boundary = header.offsetHeight + window.innerHeight * .26;
    const active = sections.reduce((i, section, index) =>
      section.getBoundingClientRect().top <= boundary ? index : i, -1);
    links.forEach((link, index) => {
      if (index === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  let pending = false;
  window.addEventListener('scroll', () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      updateNavigation();
      moveType();
      syncPortrait();
    });
  }, {passive: true});
  window.addEventListener('resize', () => {
    if (window.matchMedia('(min-width: 51.01rem)').matches) showMenu(false);
    updateNavigation();
  });
  updateNavigation();

  document.querySelectorAll('[data-dialog]').forEach(button => {
    const dialog = document.getElementById(button.dataset.dialog);
    button.addEventListener('click', () => dialog.showModal());
    dialog.querySelector('.close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  });

  // Browser-only examples. They never send data or change production records.
  const roles = [...document.querySelectorAll('input[name="role"]')];
  const stage = document.getElementById('stage');
  const update = document.getElementById('close-deal');
  const result = document.getElementById('deal-result');
  function setDeal(state, message) {
    const won = state === 'success';
    stage.textContent = won ? 'Won' : 'Proposal';
    stage.classList.toggle('won', won);
    update.textContent = won ? 'Deal won' : 'Mark as won';
    update.disabled = won;
    result.dataset.state = state;
    result.textContent = message;
  }
  roles.forEach(radio => radio.addEventListener('change', () => {
    setDeal('ready', 'Try marking this proposal as won.');
  }));
  document.getElementById('reset-deal').addEventListener('click', () => {
    roles[0].checked = true;
    setDeal('ready', 'Choose a role and try the update.');
  });
  update.addEventListener('click', () => {
    if (roles.find(input => input.checked).value === 'manager') {
      setDeal('success', '200 OK · The manager closed the deal.');
    } else {
      setDeal('denied', '403 Forbidden · Viewers can read deals but can’t change them.');
    }
  });

  const periods = [...document.querySelectorAll('input[name="window"]')];
  const batches = [...document.querySelectorAll('.batches li')];
  const expiry = document.getElementById('expiry-result');
  function flagBatches() {
    const limit = Number(periods.find(input => input.checked).value);
    let count = 0;
    batches.forEach(row => {
      const flagged = Number(row.dataset.days) <= limit;
      if (flagged) count++;
      row.classList.toggle('alert', flagged);
      row.querySelector('em').textContent = flagged ? 'Alert' : 'OK';
    });
    expiry.textContent = count + ' of ' + batches.length + ' batches flagged.';
  }
  periods.forEach(input => input.addEventListener('change', flagBatches));
  flagBatches();

  const keys = [...document.querySelectorAll('[data-skill]')];
  keys.forEach(key => {
    key.addEventListener('click', () => {
      keys.forEach(item => {
        const active = item === key;
        item.setAttribute('aria-pressed', String(active));
        document.getElementById('note-' + item.dataset.skill).hidden = !active;
      });
    });
  });

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Scroll drives a small physical paper collage. These transforms are reversible.
  const scene = document.querySelector('.print-scene');
  const cover = scene.querySelector('.hero');
  const board = scene.querySelector('.print-board');
  const whole = scene.querySelector('.whole');
  const fragments = scene.querySelector('.fragments');
  const controls = scene.querySelector('.assembly-controls');
  const scrubber = scene.querySelector('.scrubber');
  const toggle = scene.querySelector('.print-action');
  const caption = scene.querySelector('.print-caption');
  const paper = [...scene.querySelectorAll('[data-flight]')].map(node => ({
    node, motion: node.dataset.flight.split(' ').map(Number)
  }));
  let start = 0, distance = 1, shown = -1, complete = null;
  const clamp01 = n => Math.min(1, Math.max(0, n));
  function smooth(t) {
    const x = clamp01(t);
    return x * x * (3 - 2 * x);
  }
  function position(t, motion) {
    const [x,y,angle,cx,cy,begin,finish] = motion;
    const gap = 1 - smooth((t - begin) / (finish - begin));
    return 'translate(' + (x * gap).toFixed(3) + ' ' + (y * gap).toFixed(3) +
      ') rotate(' + (angle * gap).toFixed(3) + ' ' + cx + ' ' + cy + ')';
  }
  function zoom(t) {
    const scale = .893 + .107 * smooth(t);
    return 'translate(310 310) scale(' + scale.toFixed(5) + ') translate(-310 -310)';
  }
  function drawPortrait(t) {
    if (t === shown) return;
    shown = t;
    const flat = t >= .94;
    // Show the original uncut print at rest to avoid antialiasing lines along joins.
    whole.setAttribute('display', flat ? 'inline' : 'none');
    fragments.setAttribute('display', flat ? 'none' : 'inline');
    board.setAttribute('transform', zoom(t));
    board.style.setProperty('--edge-opacity', (1 - smooth((t - .32) / .6)).toFixed(3));
    for (const sheet of paper) sheet.node.setAttribute('transform', position(t, sheet.motion));
    const count = Math.round(t * 100);
    scrubber.value = String(count);
    scrubber.style.setProperty('--amount', count + '%');
    scrubber.setAttribute('aria-valuetext', count === 100 ? 'Full portrait' :
      count === 0 ? 'Pieces apart' : count + '% assembled');
    if (complete !== (t >= .995)) {
      complete = t >= .995;
      caption.textContent = complete ? 'Take apart' : 'Scroll to assemble';
      toggle.setAttribute('aria-label', complete ? 'Separate the portrait pieces' : 'Assemble the portrait');
      toggle.classList.toggle('complete', complete);
    }
  }
  function syncPortrait() {
    drawPortrait(still.matches ? 1 : clamp01((window.scrollY - start) / distance));
  }
  function sizePortrait() {
    controls.hidden = still.matches;
    scene.classList.toggle('scroll-ready', !still.matches);
    const height = cover.offsetHeight;
    const head = header.offsetHeight;
    // On short screens let the top of the intro scroll away so the print stays visible.
    const top = Math.min(head, window.innerHeight - height - 6);
    scene.style.setProperty('--pin', top + 'px');
    start = Math.max(0, Math.round(scene.getBoundingClientRect().top + window.scrollY - top));
    distance = Math.max(1, Math.round((scene.offsetHeight - height) * .79));
    syncPortrait();
  }
  function toFrame(ratio, behavior) {
    if (still.matches) return;
    window.scrollTo({top: start + Math.round(distance * ratio), behavior});
  }
  toggle.addEventListener('click', () => toFrame(complete ? 0 : 1, 'smooth'));
  scrubber.addEventListener('input', () => toFrame(Number(scrubber.value) / 100, 'instant'));
  window.addEventListener('resize', sizePortrait);
  window.addEventListener('pageshow', sizePortrait);
  still.addEventListener('change', sizePortrait);
  if ('ResizeObserver' in window) new ResizeObserver(sizePortrait).observe(cover);
  sizePortrait();
  const track = document.querySelector('.ticker-track');
  const repeat = track.querySelector('.repeat');
  for (let i = 0; i < 4; i++) track.appendChild(repeat.cloneNode(true));
  function moveType() {
    const shift = still.matches ? 0 : -(window.scrollY * .24 % Math.max(repeat.offsetWidth, 1));
    track.style.setProperty('--shift', shift + 'px');
  }
  still.addEventListener('change', moveType);
  moveType();

  const copy = document.getElementById('copy-email');
  const email = document.querySelector('.email a');
  const notice = document.querySelector('.notice');
  let reset;
  copy.addEventListener('click', async () => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(email.textContent.trim());
      copied = true;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      try { copied = document.execCommand('copy'); } catch {}
      if (copied) selection.removeAllRanges();
    }
    notice.textContent = copied ? 'Email copied' : 'Email selected. Use your device’s Copy command.';
    copy.querySelector('use').setAttribute('href', copied ? '#check' : '#copy');
    clearTimeout(reset);
    reset = setTimeout(() => {
      notice.textContent = '';
      copy.querySelector('use').setAttribute('href', '#copy');
    }, 2600);
  });
})();
