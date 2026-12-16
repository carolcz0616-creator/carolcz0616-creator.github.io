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

  function apply(lang, selected) {
    root.lang = lang === 'zh' ? 'zh-Hans' : 'en';
    bindings.forEach(update => update(lang));
    choices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === lang)));
    if (selected) {
      try { localStorage.setItem(key, lang); } catch { /* Links also carry the preference. */ }
      const url = new URL(location.href);
      url.searchParams.set('lang', lang);
      try { history.replaceState(history.state, '', url); } catch { /* Local file previews. */ }
    }
    for (const a of document.querySelectorAll('a[href^="./"][href*=".html"], a[href="/"], a[href^="/?lang="]')) {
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
  apply(supported(query) ? query : supported(saved) ? saved : 'en', supported(query));
  choices.forEach(button => button.addEventListener('click', () => apply(button.dataset.lang, true)));
  selector.hidden = false;
})();
