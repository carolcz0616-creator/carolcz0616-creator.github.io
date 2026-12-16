'use strict';

(() => {
  const byId = (id) => document.getElementById(id);
  let data;
  let activeCase;
  const t = (en, zh) => document.documentElement.lang === 'zh-Hans' ? zh : en;
  let activePage;
  // Translations for the three saved recordings. Source quotes and JSON stay verbatim.
  const examples = {
    arrival: ['Early arrival', '提前抵达', 'Check the procedure', '查看办理流程',
      'A guest arrives before the room is ready. What should the front desk do?',
      'The front desk must offer luggage storage, record the guest’s contact number and contact them when the room is ready.'],
    noise: ['Corridor noise', '走廊噪音', 'Check the deadline', '核对跟进时限',
      'How soon must the team follow up on a corridor noise complaint?',
      'The duty team must follow up within 15 minutes of the complaint.'],
    refusal: ['Compensation', '赔偿金额', 'Missing evidence', '资料不足',
      'How much compensation in MOP must the hotel pay for a corridor noise complaint?']
  };
  function localizeControls() {
    byId('scenario-list').querySelectorAll('button').forEach(button => {
      const [en, zh, hint, tip] = examples[button.dataset.case];
      button.querySelector('strong').textContent = t(en, zh);
      button.querySelector('span').textContent = t(hint, tip);
    });
    byId('page-navigation').querySelectorAll('button').forEach(button => {
      const page = button.dataset.page;
      button.textContent = t('Page ' + page, '第 ' + page + ' 页');
    });
  }
  const normalize = (text) => text.replace(/\s+/g, ' ').trim();

  function renderPage(number, focus = false) {
    activePage = number;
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
      ? t(`This answer cites page ${number}. The highlight shows the original quotation.`, `回答引用第 ${number} 页。黄色标记为模型引用的原文。`)
      : activeCase.id === 'refusal'
        ? t('This passage was retrieved for review. The refusal has no supporting citation.', '这是检索到的候选内容，拒答没有答案引用。')
        : t('This page is available for comparison. The answer cites a different page.', '当前回答引用的是另一页。');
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
    byId('question-title').textContent = t(examples[id][4], activeCase.question);
    const answered = activeCase.result.status === 'answered';
    byId('answer-status').textContent = answered ? t('Cited', '有据回答') : t('No evidence', '资料不足 · 拒答');
    byId('answer-status').classList.toggle('refusal', !answered);
    byId('answer-content').replaceChildren();
    const answer = document.createElement('p');
    answer.textContent = answered ? t(examples[id][5], activeCase.result.claims[0].text) : t('The standard does not specify a compensation amount.', '资料未载明，无法确认赔偿金额。');
    answer.classList.toggle('qa-refusal-title', !answered);
    byId('answer-content').append(answer);
    if (!answered) {
      const explanation = document.createElement('p');
      explanation.className = 'qa-small';
      explanation.textContent = t('The model returned answerable: false. The message above explains that status. Open the run details for the raw output.', '模型返回 answerable: false，未生成赔偿数字。上方文字解释该状态，原始输出见运行记录。');
      byId('answer-content').append(explanation);
    }
    byId('answer-citations').replaceChildren();
    activeCase.result.claims.forEach((claim) => {
      const button = document.createElement('button');
      button.className = 'qa-citation';
      button.textContent = t(`Standard · PDF page ${claim.citation.pdf_page}`, `自建标准 · PDF 第 ${claim.citation.pdf_page} 页`);
      button.addEventListener('click', () => renderPage(claim.citation.pdf_page, true));
      byId('answer-citations').append(button);
    });
    byId('answer-review').textContent = answered
      ? t('Quote and page verified. A reviewer still needs to check whether the passage supports the answer.', '引文及页码已核对。答案是否得到原文充分支持，仍需人工审核。')
      : t('Refer the request to a manager who can check the authorised policy.', '金额留空，请负责人查阅获授权的政策。');
    byId('record-detail').open = false;
    byId('record-meta').replaceChildren();
    addMeta(t('Model', '生成模型'), 'Qwen3.5-4B · Q4_K_M');
    addMeta('Embedding', 'Nomic Embed Text v1.5 · Q4_K_M');
    addMeta(t('Recorded', '录制时间'), new Intl.DateTimeFormat(t('en-GB', 'zh-CN'), {timeZone: 'Asia/Shanghai', dateStyle: 'medium', timeStyle: 'short'}).format(new Date(data.recorded_at)) + t(' (Beijing time)', '（北京时间）'));
    addMeta(t('Elapsed', '本次耗时'), activeCase.seconds.toFixed(2) + t(' sec', ' 秒'));
    addMeta(t('Search query', '英文检索问句'), activeCase.retrieval_query);
    addMeta(t('Status', '运行状态'), activeCase.result.status);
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
      Object.keys(examples).forEach(id => {
        const button = document.createElement('button');
        button.className = 'qa-scenario';
        button.dataset.case = id;
        button.setAttribute('aria-pressed', 'false');
        const heading = document.createElement('strong');
        const caption = document.createElement('span');
        button.append(heading, caption);
        button.addEventListener('click', () => renderCase(id));
        byId('scenario-list').append(button);
      });
      data.sources.forEach((source) => {
        const button = document.createElement('button');
        button.dataset.page = source.pdf_page;
        button.setAttribute('aria-pressed', 'false');
        button.addEventListener('click', () => renderPage(source.pdf_page));
        byId('page-navigation').append(button);
      });
      localizeControls();
      renderCase('arrival');
      document.addEventListener('portfolio-language', () => {
        const open = byId('record-detail').open;
        const page = activePage;
        localizeControls();
        renderCase(activeCase.id);
        renderPage(page);
        byId('record-detail').open = open;
      });
      byId('load-status').hidden = true;
      byId('demo-workspace').hidden = false;
    } catch (error) {
      byId('load-status').textContent = t('Could not load the recordings. Reload or download the files below.', '预录资料未能加载。请刷新或从下方下载标准及记录。');
    }
  }
  init();
})();
