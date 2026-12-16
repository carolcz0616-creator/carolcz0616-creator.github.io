// The text in the HTML is the English fallback. Only localized leaf nodes change.
(() => {
  const root = document.documentElement;
  const selector = document.querySelector('.languages');
  const choices = selector.querySelectorAll('button');
  const key = 'carol-portfolio-language';
  const supported = value => value === 'zh' || value === 'en';
  const bindings = [];
  for (const attr of ['textContent', 'aria-label', 'alt', 'content', 'src', 'href']) {
    const field = attr === 'textContent' ? 'data-zh' : 'data-zh-' + attr;
    for (const el of document.querySelectorAll('[' + field + ']')) {
      const isText = attr === 'textContent';
      const original = isText ? el.textContent : el.getAttribute(attr);
      bindings.push(lang => {
        const value = lang === 'zh' ? el.getAttribute(field) : original;
        if (isText) el.textContent = value;
        else if (el.getAttribute(attr) !== value) el.setAttribute(attr, value);
      });
    }
  }

  function apply(lang, selected, persist = true) {
    root.lang = lang === 'zh' ? 'zh-Hans' : 'en';
    bindings.forEach(update => update(lang));
    choices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === lang)));
    if (selected) {
      try { if (persist && localStorage.getItem(key) !== lang) localStorage.setItem(key, lang); } catch { /* Links also carry the preference. */ }
      const url = new URL(location.href);
      url.searchParams.set('lang', lang);
      try { history.replaceState(history.state, '', url); } catch { /* Local file previews. */ }
    }
    for (const a of document.querySelectorAll('a[href^="./"][href*=".html"], a[href="/"], a[href^="/?lang="], a[href^="https://carolcz0616-creator.github.io/macau-ir-bi-portfolio/"], a[data-portfolio-link]')) {
      const href = a.getAttribute('href');
      const [path, hash] = href.split('#');
      const [file, query] = path.split('?');
      const params = new URLSearchParams(query);
      params.set('lang', lang);
      a.setAttribute('href', file + '?' + params + (hash ? '#' + hash : ''));
    }
    document.dispatchEvent(new CustomEvent('portfolio-language', { detail: lang }));
  }
  const query = new URLSearchParams(location.search).get('lang');
  let saved;
  try { saved = localStorage.getItem(key); } catch { /* Optional storage. */ }
  // Back navigation should keep the language just chosen on the other page.
  const back = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
  const initial = back && supported(saved) ? saved : supported(query) ? query : supported(saved) ? saved : 'en';
  apply(initial, supported(query));
  function sync(value) {
    if (supported(value) && value !== root.lang.slice(0, 2)) apply(value, true, false);
  }
  window.addEventListener('storage', event => {
    if (event.key === key) sync(event.newValue);
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      try { sync(localStorage.getItem(key)); } catch { /* Storage is optional. */ }
    }
  });
  choices.forEach(button => button.addEventListener('click', () => apply(button.dataset.lang, true)));
  selector.hidden = false;
})();
