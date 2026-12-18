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
  const narrow = window.matchMedia('(max-width: 51rem)');
  const scene = document.querySelector('.print-scene');
  const cover = scene.querySelector('.hero');
  const controls = scene.querySelector('.assembly-controls');
  const scrubber = scene.querySelector('.scrubber');
  const toggle = scene.querySelector('.print-action');
  const caption = scene.querySelector('.print-caption');
  const track = document.querySelector('.ticker-track');
  const repeat = track.querySelector('.repeat');
  const ticker = track.closest('.ticker');

  // Keep one copy of the original artwork and its definitions. Each tear and
  // sticker gets a small, fixed SVG viewport in a movable HTML layer. The
  // paths, clipping masks and texture never change while scrolling.
  const source = scene.querySelector('.portrait');
  const frame = document.createElement('div');
  frame.className = 'portrait';
  const board = document.createElement('div');
  board.className = 'print-layers';
  const fragments = document.createElement('div');
  fragments.className = 'paper-pieces';
  fragments.setAttribute('aria-hidden','true');
  const size = source.viewBox.baseVal.width;
  const percent = (v, base = size) => (100 * v / base).toFixed(6) + '%';
  function windowFor(bounds, content) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox', bounds.join(' '));
    svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('aria-hidden','true');
    svg.append(content);
    return svg;
  }
  // Bounds include a bleed for the paper edges and rounded pen strokes.
  const bounds = [
    [-25,-25,236,316], [388,-25,257,295], [-25,249,234,195],
    [388,219,257,233], [-25,412,344,233], [273,417,372,228],
    [166,258,266,198], [182,-25,263,319],
    [29,95,137,111], [455,56,174,145], [0,375,248,238], [330,469,272,132]
  ];
  const pieces = [...source.querySelectorAll('[data-flight]')].map((art, i) => {
    const [x,y,angle,cx,cy,begin,end] = art.dataset.flight.split(' ').map(Number);
    const [left,top,width,height] = bounds[i];
    const tile = document.createElement('div');
    tile.className = 'print-tile';
    tile.setAttribute('aria-hidden','true');
    Object.assign(tile.style, {
      left:percent(left), top:percent(top), width:percent(width), height:percent(height),
      transformOrigin:percent(cx-left,width)+' '+percent(cy-top,height)
    });
    const edge = art.querySelector('.paper-lip');
    if (edge) edge.remove();
    tile.append(windowFor(bounds[i],art));
    let lip;
    if (edge) {
      lip = document.createElement('div');
      lip.className = 'tear-line';
      lip.append(windowFor(bounds[i],edge));
      tile.append(lip);
    }
    (edge ? fragments : board).append(tile);
    return {tile,lip,x:100*x/width,y:100*y/height,angle,begin,end,previous:-1};
  });
  source.querySelector('.fragments').remove();
  source.classList.replace('portrait','print-source');
  source.before(frame);
  board.prepend(source,fragments);
  frame.append(board);

  const viewport = document.createElement('div');
  viewport.className = 'screen-measure';
  viewport.setAttribute('aria-hidden','true');
  scene.append(viewport);
  const clamp = t => Math.min(1, Math.max(0,t));
  const ease = t => t*t*(3-2*t);
  let shown = -1, previousCount = -1, flat, complete, edgeOpacity;
  function draw(t) {
    if (t === shown) return;
    shown = t;
    // The uncut plate at rest hides antialiasing seams.
    if (flat !== (t >= .94)) {
      flat = t >= .94;
      source.style.opacity = flat ? '1' : '0';
      fragments.style.visibility = flat ? 'hidden' : 'visible';
    }
    board.style.transform = 'scale(' + (.893 + .107*ease(t)) + ')';
    const edge = 1-ease(clamp((t-.32)/.6));
    for (const part of pieces) {
      if (flat && part.lip) continue;
      const gap = 1-ease(clamp((t-part.begin)/(part.end-part.begin)));
      if (part.previous !== gap) {
        part.previous = gap;
        part.tile.style.transform = 'translate3d(' + part.x*gap + '%,'
          + part.y*gap + '%,0) rotate(' + part.angle*gap + 'deg)';
      }
      if (part.lip && edge !== edgeOpacity) part.lip.style.opacity = edge;
    }
    if (!flat) edgeOpacity = edge;
    const count = Math.round(t*100);
    if (count === previousCount) return;
    previousCount = count;
    scrubber.value = count;
    scrubber.style.setProperty('--amount', count+'%');
    scrubber.setAttribute('aria-valuetext',count===100?'Full portrait':count===0?'Pieces apart':count+'% assembled');
    if (complete !== (count===100)) {
      complete = count===100;
      caption.textContent = complete ? 'Take apart' : 'Scroll to assemble';
      toggle.setAttribute('aria-label',complete?'Separate the portrait pieces':'Assemble the portrait');
      toggle.classList.toggle('complete',complete);
    }
  }

  // Read layout when content changes, never between writes on each scroll.
  // 100svh stays fixed as mobile browser controls slide in and out.
  let start=0, distance=1, navStops=[], tickerStart=0, tickerEnd=0, stride=1;
  let active=-2, oldShift, pending=0, dirty=true, last=0, direct=false;
  function measure(y) {
    const h = cover.offsetHeight;
    const bar = header.offsetHeight;
    const screen = viewport.offsetHeight || window.innerHeight;
    const pin = Math.min(bar,screen-h-6);
    start = Math.max(0,Math.round(scene.getBoundingClientRect().top+y-pin));
    distance = Math.max(1,Math.round((scene.offsetHeight-h)*.79));
    navStops = sections.map(section => section.getBoundingClientRect().top+y-bar-screen*.26);
    const band = ticker.getBoundingClientRect();
    tickerStart = band.top+y-screen-220;
    tickerEnd = band.bottom+y+80;
    stride = Math.max(1,repeat.offsetWidth);
    const copies = Math.min(8,Math.ceil((ticker.clientWidth+80)/stride)+1);
    while (track.childElementCount < copies) track.append(repeat.cloneNode(true));
    while (track.childElementCount > copies) track.lastElementChild.remove();
    scene.style.setProperty('--pin',pin+'px');
    dirty = false;
  }
  function displayScroll(y) {
    let index = navStops.length-1;
    while (index>=0 && y<navStops[index]) index--;
    if (active!==index) {
      active=index;
      links.forEach((a,i)=>i===index?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
    }
    if (!still.matches && (y<tickerStart || y>tickerEnd)) return;
    const shift = still.matches ? 0 : -(y*.24 % stride);
    if (shift !== oldShift) {
      track.style.transform='translate3d('+shift+'px,0,0)';
      oldShift=shift;
    }
  }
  let scrolling=false;
  function requestUpdate() {
    if (!pending) pending=requestAnimationFrame(paint);
  }
  function paint(now) {
    pending=0;
    const y=window.scrollY;
    if (dirty) measure(y);
    if (scrolling || direct || !last) displayScroll(y);
    scrolling=false;
    const goal = still.matches ? 1 : clamp((y-start)/distance);
    let progress=goal;
    // A short time-based follow smooths irregular touch events on both 60
    // and 120 Hz displays. Direct scrubbing, anchors and reduced motion snap.
    if (!direct && !still.matches && shown>=0 && shown!==goal &&
        y>start-60 && y<start+distance+100) {
      const dt=last ? Math.min(64,now-last) : 16.67;
      progress = shown + (goal-shown)*(1-Math.exp(-dt/32));
      if (Math.abs(progress-goal)<.0015) progress=goal;
    }
    direct=false;
    draw(progress);
    last = progress!==goal ? now : 0;
    if (last) requestUpdate();
  }
  function refresh() {
    dirty=true;
    scrolling=true;
    requestUpdate();
  }
  function configure() {
    controls.hidden=still.matches;
    scene.classList.toggle('scroll-ready',!still.matches);
    direct=true;
    refresh();
  }
  function toFrame(ratio,behavior) {
    if (still.matches) return;
    if (dirty) measure(window.scrollY);
    direct = behavior === 'instant';
    window.scrollTo({top:start+Math.round(distance*ratio),behavior});
    requestUpdate();
  }
  toggle.addEventListener('click',()=>toFrame(complete?0:1,'smooth'));
  scrubber.addEventListener('input',()=>toFrame(Number(scrubber.value)/100,'instant'));
  window.addEventListener('scroll',()=>{scrolling=true;requestUpdate()}, {passive:true});
  window.addEventListener('pageshow',refresh);
  narrow.addEventListener('change',()=>showMenu(false));
  still.addEventListener('change',configure);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(refresh);
    for (const box of [cover,header,scene,viewport,ticker,repeat,...sections]) observer.observe(box);
  } else window.addEventListener('resize',refresh);
  configure();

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
