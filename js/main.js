(() => {
  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const profile = $('.profile');
  const menuButton = $('.menu-button');
  const nav = $('#navigation');
  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = $('.motion');
  const reduced = () => root.classList.contains('reduced');

  // A blocked Storage API shouldn't disable the controls.
  function preference(key, value) {
    try {
      if (value === undefined) return localStorage.getItem('afterglow:' + key);
      localStorage.setItem('afterglow:' + key, value);
    } catch { /* Session-only settings. */ }
  }

  function setMotion(limit) {
    root.classList.toggle('reduced', limit);
    root.classList.toggle('motion-ok', !limit);
    motion.setAttribute('aria-pressed', String(limit));
  }
  const savedMotion = preference('reduced');
  setMotion(savedMotion == null ? systemMotion.matches : savedMotion === 'true');
  systemMotion.addEventListener('change', e => setMotion(e.matches));
  motion.onclick = () => {
    setMotion(!reduced());
    preference('reduced', String(reduced()));
  };

  function setMenu(open) {
    menuButton.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('expanded', open);
  }
  menuButton.onclick = () => setMenu(!nav.classList.contains('expanded'));
  document.addEventListener('click', e => {
    if (!profile.contains(e.target)) profile.open = false;
    if (!menuButton.contains(e.target)) setMenu(false);
  });
  function onScroll() {
    document.body.classList.toggle('scrolled', scrollY > 24);
    document.body.classList.toggle('deep', scrollY > innerHeight * .7);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Search only the same public titles and dates shown in the archives.
  const finder = $('.finder');
  const query = $('.query input');
  const results = [...finder.querySelectorAll('.matches a')];
  function filter() {
    const term = query.value.trim().toLowerCase();
    let total = 0;
    for (const link of results) {
      link.hidden = !link.textContent.toLowerCase().includes(term);
      if (!link.hidden) total++;
    }
    $('.match-count').textContent = total ? total + ' 篇文章' : '没有匹配的文章';
    $('.matches').scrollTop = 0;
  }
  function search() {
    profile.open = false;
    setMenu(false);
    filter();
    finder.showModal();
    query.select();
  }
  $('.find-button').onclick = search;
  $('.query button').onclick = () => finder.close();
  finder.addEventListener('click', e => {
    if (e.target === finder || e.target.closest('a')) finder.close();
  });
  query.oninput = filter;
  query.onkeydown = e => {
    if (e.key === 'Enter' && !e.isComposing) results.find(a => !a.hidden)?.click();
  };
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      profile.open = false;
      setMenu(false);
    }
    if (finder.open || e.target.matches('input,textarea,[contenteditable]')) return;
    if (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key === 'k')) {
      e.preventDefault();
      search();
    }
  });

  const entries = $('.entries');
  if (entries) {
    const views = [...document.querySelectorAll('.views button')];
    function setView(view) {
      entries.dataset.layout = view;
      for (const button of views) {
        button.setAttribute('aria-pressed', String(button.dataset.view === view));
      }
    }
    if (preference('view') === 'list') setView('list');
    for (const button of views) {
      button.onclick = () => {
        const view = button.dataset.view;
        if (entries.dataset.layout === view) return;
        if (document.startViewTransition && !reduced()) {
          document.startViewTransition(() => setView(view));
        } else setView(view);
        preference('view', view);
      };
    }
  }

  if ('IntersectionObserver' in window) {
    const reveals = new IntersectionObserver(items => {
      let delay = 0;
      for (const item of items) {
        if (!item.isIntersecting) continue;
        item.target.style.animationDelay = delay + 'ms';
        item.target.classList.add('revealed');
        delay = Math.min(delay + 65, 260);
        reveals.unobserve(item.target);
      }
    });
    document.querySelectorAll('.entry, .timeline a, .taxonomy a').forEach(el => reveals.observe(el));
  }

  const hero = $('.hero');
  if (hero) {
    const clock = $('.timecode time');
    const format = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Shanghai', timeStyle: 'medium' });
    const tick = () => { clock.textContent = format.format(new Date()); };
    tick();
    setInterval(tick, 1000);

    const stars = $('.stars');
    const scene = $('.scene');
    for (let n = 0; n < 82; n++) {
      const star = document.createElement('i');
      star.style.left = (n % 3 ? 49 : 100) * Math.random() + '%';
      star.style.top = Math.random() * 100 + '%';
      star.style.color = ['#a0dcff', '#babaff', '#7b86ff', '#fff'][n % 4];
      star.style.scale = .35 + Math.random() * .85;
      star.style.animationDuration = (5 + Math.random() * 9) + 's';
      star.style.animationDelay = (-16 * Math.random()) + 's';
      stars.append(star);
    }
    const position = (x, y) => {
      if (reduced()) return;
      scene.style.setProperty('--dx', x * 9 + 'px');
      scene.style.setProperty('--dy', y * 7 + 'px');
      stars.style.transform = 'translate(' + -x * 16 + 'px,' + -y * 13 + 'px)';
    };
    hero.onpointermove = e => {
      if (e.pointerType === 'mouse') position(e.clientX / innerWidth - .5, e.pageY / hero.offsetHeight - .5);
    };
    hero.onpointerleave = () => position(0, 0);
  }

  // Quiet four-chord pad with delayed upper notes. Nothing loads or plays until requested.
  const sound = $('.sound');
  let audio;
  let timer;
  function play() {
    audio = new AudioContext();
    const gain = audio.createGain();
    gain.gain.value = .055;
    gain.connect(audio.destination);
    const chords = [[45, 52, 59, 60, 76], [41, 48, 55, 57, 72], [48, 55, 59, 64, 79], [43, 50, 57, 59, 74]];
    let beat = 0;
    const chord = () => {
      const start = audio.currentTime;
      chords[beat++ % chords.length].forEach((note, i) => {
        const osc = audio.createOscillator();
        const envelope = audio.createGain();
        const at = start + (i === 4 ? 1.6 : i * .09);
        osc.frequency.value = 440 * Math.pow(2, (note - 69) / 12);
        envelope.gain.setValueAtTime(0, at);
        envelope.gain.linearRampToValueAtTime(i === 4 ? .22 : .6, at + (i === 4 ? .1 : 1.6));
        envelope.gain.exponentialRampToValueAtTime(.001, at + 7.5);
        osc.connect(envelope).connect(gain);
        osc.start(at);
        osc.stop(at + 8);
      });
    };
    chord();
    timer = setInterval(chord, 4000);
  }
  function stop() {
    clearInterval(timer);
    audio?.close();
    audio = null;
    sound.title = '播放环境音乐';
    sound.setAttribute('aria-pressed', 'false');
  }
  sound.onclick = () => {
    if (audio) return stop();
    play();
    sound.title = '停止环境音乐';
    sound.setAttribute('aria-pressed', 'true');
  };
  window.addEventListener('pagehide', stop);
})();
