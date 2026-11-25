'use strict';

(() => {
  const byId = (id) => document.getElementById(id);
  let data;
  let activeCase;
  const scenarios = [
    ['arrival', '提前抵達', '查詢處理要求'],
    ['noise', '噪音投訴', '核對跟進時限'],
    ['refusal', '未載明的補償', '資料不足時拒答'],
  ];
  const normalize = (text) => text.replace(/\s+/g, ' ').trim();

  function renderPage(number, focus = false) {
    const source = data.sources.find((item) => item.pdf_page === number);
    const claim = activeCase.result.claims.find((item) => item.citation.pdf_page === number);
    byId('source-title').textContent = source.section;
    byId('source-code').textContent = `HARBOR-0${number}`;
    byId('source-page').textContent = `${number} / 3`;
    byId('open-pdf').href = `./assets/hotel-qa/harbor-demo-standard-v1.pdf#page=${number}`;
    const text = source.text;
    const paragraph = byId('source-text');
    paragraph.replaceChildren();
    if (claim) {
      const quote = claim.citation.quote;
      const offset = text.indexOf(quote);
      // Recordings are validated at build time; never fabricate a highlighted quote.
      if (offset >= 0) {
        const mark = document.createElement('mark');
        mark.textContent = quote;
        paragraph.append(document.createTextNode(text.slice(0, offset)), mark, document.createTextNode(text.slice(offset + quote.length)));
      } else { paragraph.textContent = text; }
    } else { paragraph.textContent = text; }
    byId('evidence-context').textContent = claim
      ? `這則回答引用第 ${number} 頁；黃色標記為模型選取的原文。`
      : activeCase.id === 'refusal'
        ? '此為檢索候選內容，供你核對資料邊界；拒答沒有答案引用。'
        : '正在瀏覽其他來源頁；這一頁未被目前回答引用。';
    byId('page-navigation').querySelectorAll('button').forEach((button) => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.page) === number));
    });
    if (focus) {
      byId('source-title').tabIndex = -1;
      byId('source-title').focus({preventScroll: true});
      byId('evidence-title').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'nearest'});
    }
  }

  function addMeta(label, value) {
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = label;
    dd.textContent = value;
    byId('record-meta').append(dt, dd);
  }

  function renderCase(id) {
    activeCase = data.cases.find((item) => item.id === id);
    byId('scenario-list').querySelectorAll('button').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.case === id));
    });
    byId('question-title').textContent = activeCase.question;
    const answered = activeCase.result.status === 'answered';
    byId('answer-status').textContent = answered ? '有據回答' : '資料不足 · 拒答';
    byId('answer-status').classList.toggle('refusal', !answered);
    byId('answer-content').replaceChildren();
    const answer = document.createElement('p');
    answer.textContent = answered ? activeCase.result.claims[0].text : '資料未載明，無法確認補償金額。';
    answer.classList.toggle('qa-refusal-title', !answered);
    byId('answer-content').append(answer);
    if (!answered) {
      const explanation = document.createElement('p');
      explanation.className = 'qa-small';
      explanation.textContent = '模型回傳 answerable: false，沒有生成補償數字。上方拒答文字是介面對該狀態的說明；原始輸出可在下方記錄中查看。';
      byId('answer-content').append(explanation);
    }
    byId('answer-citations').replaceChildren();
    activeCase.result.claims.forEach((claim) => {
      const button = document.createElement('button');
      button.className = 'qa-citation';
      button.textContent = `自建標準 · PDF 第 ${claim.citation.pdf_page} 頁`;
      button.addEventListener('click', () => renderPage(claim.citation.pdf_page, true));
      byId('answer-citations').append(button);
    });
    byId('answer-review').textContent = answered
      ? '原文匹配及頁碼已核對；答案是否充分受到引文支持，仍需人工審核。'
      : '沒有證據支持具體金額時保留空缺，交由人工查詢獲授權政策。此例不代表所有問題均能正確拒答。';
    byId('record-detail').open = false;
    byId('record-meta').replaceChildren();
    addMeta('生成模型', 'Qwen3.5-4B · Q4_K_M');
    addMeta('Embedding', 'Nomic Embed Text v1.5 · Q4_K_M');
    addMeta('錄製時間', new Intl.DateTimeFormat('zh-Hant', {timeZone: 'Asia/Shanghai', dateStyle: 'medium', timeStyle: 'short'}).format(new Date(data.recorded_at)) + '（北京時間）');
    addMeta('本次總耗時', `${activeCase.seconds.toFixed(2)} 秒`);
    addMeta('英文檢索問句', activeCase.retrieval_query);
    addMeta('程式狀態', activeCase.result.status);
    byId('raw-generation').textContent = JSON.stringify(JSON.parse(activeCase.raw_generation), null, 2);
    renderPage(activeCase.result.claims[0]?.citation.pdf_page ?? activeCase.evidence[0]?.pdf_page ?? 3);
  }

  async function init() {
    try {
      const response = await fetch('./assets/hotel-qa/recordings.json');
      if (!response.ok) throw new Error('Recordings unavailable');
      data = await response.json();
      if (data.mode !== 'prerecorded_local_model' || data.cases.length !== 3 || data.sources.length !== 3) throw new Error('Invalid recordings');
      // Fail visibly rather than presenting an unverified result as a valid recording.
      for (const record of data.cases) {
        if (!['answered', 'insufficient_evidence'].includes(record.result.status)) throw new Error('Unvalidated output');
        for (const claim of record.result.claims) {
          const source = data.sources.find((item) => item.source_id === claim.citation.source_id);
          if (!source || source.pdf_page !== claim.citation.pdf_page || !normalize(source.text).includes(normalize(claim.citation.quote))) throw new Error('Invalid citation');
        }
      }
      scenarios.forEach(([id, title, hint]) => {
        const button = document.createElement('button');
        button.className = 'qa-scenario';
        button.dataset.case = id;
        button.setAttribute('aria-pressed', 'false');
        const heading = document.createElement('strong');
        const caption = document.createElement('span');
        heading.textContent = title;
        caption.textContent = hint;
        button.append(heading, caption);
        button.addEventListener('click', () => renderCase(id));
        byId('scenario-list').append(button);
      });
      data.sources.forEach((source) => {
        const button = document.createElement('button');
        button.textContent = `第 ${source.pdf_page} 頁`;
        button.dataset.page = source.pdf_page;
        button.setAttribute('aria-pressed', 'false');
        button.addEventListener('click', () => renderPage(source.pdf_page));
        byId('page-navigation').append(button);
      });
      renderCase('arrival');
      byId('load-status').hidden = true;
      byId('demo-workspace').hidden = false;
    } catch (error) {
      byId('load-status').textContent = '預錄資料未能載入。請重新整理頁面，或使用下方連結下載標準及記錄。';
    }
  }
  init();
})();
