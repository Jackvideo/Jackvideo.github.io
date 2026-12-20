(() => {
  const article = document.querySelector('#article-container');
  if (!article) return;

  const cover = document.querySelector('.entry-cover[data-fallback]');
  if (cover) {
    const fallback = () => { cover.src = cover.dataset.fallback; };
    if (cover.complete && !cover.naturalWidth) fallback();
    else cover.addEventListener('error', fallback, { once: true });
  }

  const viewer = document.querySelector('.photo');
  viewer.onclick = () => viewer.close();
  function enhanceContent() {
    for (const image of article.querySelectorAll('img:not(a img)')) {
      image.tabIndex = 0;
      image.setAttribute('role', 'button');
      image.setAttribute('aria-label', '放大查看' + (image.alt || '图片'));
      image.onclick = () => {
        const full = viewer.querySelector('img');
        full.src = image.currentSrc || image.src;
        full.alt = image.alt;
        viewer.showModal();
      };
      image.onkeydown = event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          image.click();
        }
      };
    }

    // Hexo renders line numbers in their own table cell. Copy only the source.
    for (const block of article.querySelectorAll('figure.highlight')) {
      const code = block.querySelector('.code pre');
      if (!code) continue;
      const bar = document.createElement('div');
      bar.className = 'entry-code-bar';
      bar.textContent = block.classList[1] || 'code';
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.textContent = '复制代码';
      copy.setAttribute('aria-live', 'polite');
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(code.innerText);
          copy.textContent = '已复制';
        } catch {
          const selection = window.getSelection();
          selection.selectAllChildren(code);
          copy.textContent = '已选中，请手动复制';
        }
        setTimeout(() => { copy.textContent = '复制代码'; }, 2000);
      });
      bar.append(copy);
      block.prepend(bar);
    }
  }
  enhanceContent();
  window.addEventListener("hexo-blog-decrypt", enhanceContent, { once: true });

  const bar = document.querySelector('.reading-progress');
  const outline = document.querySelector('.entry-outline');
  if (outline) {
    const compact = matchMedia('(max-width: 960px)');
    outline.open = !compact.matches;
    compact.addEventListener('change', event => { outline.open = !event.matches; });
  }
  const links = [...document.querySelectorAll('.entry-outline a[href^="#"]')];
  const headings = links.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1))));

  let current;
  function updateReading() {
    const end = article.getBoundingClientRect().bottom + scrollY - innerHeight;
    const progress = end > 0 ? Math.min(1, Math.max(0, scrollY / end)) : 1;
    bar.style.transform = 'scaleX(' + progress + ')';
    if (!outline?.open) return;
    const index = headings.findLastIndex(el => el && el.getBoundingClientRect().top <= 125);
    const active = links[progress === 1 ? links.length - 1 : index];
    if (active === current) return;
    current?.removeAttribute('aria-current');
    current = active;
    if (!active) return;
    active.setAttribute('aria-current', 'location');
    const nav = outline.querySelector('nav');
    const item = active.getBoundingClientRect();
    const bounds = nav.getBoundingClientRect();
    if (item.top < bounds.top || item.bottom > bounds.bottom) {
      nav.scrollTop += item.top - bounds.top - bounds.height / 2;
    }
  }
  window.addEventListener('scroll', updateReading, { passive: true });
  window.addEventListener('resize', updateReading);
  outline?.addEventListener('toggle', updateReading);
  new ResizeObserver(updateReading).observe(article);
  updateReading();
})();
