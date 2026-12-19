/* AutoRich 자가진단 체크리스트 — 실시간 점수 · 위험도 · 추천 액션 · localStorage 저장 */
(function () {
  'use strict';
  var AR = window.AR;
  var KEY = 'autorich_checklist_v1';
  var TABS = ['tax', 'seller', 'global'];
  var TAB_TITLES = {
    tax: '① 프리랜서·N잡러 세금·건보료 체크',
    seller: '② 위탁판매 셀러 세팅·마진 체크',
    global: '③ 글로벌 달러 수익·정산 체크'
  };

  var state = { checks: {}, tab: '' };
  var activeTab = 'tax';

  function $(id) { return document.getElementById(id); }

  function readState() {
    var s = { checks: {}, tab: '' };
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && typeof d === 'object') {
          s.checks = (d.checks && typeof d.checks === 'object') ? d.checks : {};
          s.tab = typeof d.tab === 'string' ? d.tab : '';
        }
      }
    } catch (e) {}
    return s;
  }

  function writeState() {
    try {
      state.updated = new Date().toISOString();
      window.localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) { return false; }
  }

  function panel(tab) { return $('panel-' + tab); }

  function inputs(tab) {
    var p = panel(tab);
    if (!p) return [];
    return [].slice.call(p.querySelectorAll('input[type="checkbox"][data-key]'));
  }

  function itemList(tab) {
    var p = panel(tab);
    if (!p) return [];
    return [].slice.call(p.querySelectorAll('.checklist li[data-key]'));
  }

  function counts(tab) {
    var ins = inputs(tab), on = 0;
    ins.forEach(function (el) { if (el.checked) on++; });
    var total = ins.length;
    var pct = total ? Math.round(on / total * 100) : 0;
    return { on: on, total: total, pct: pct };
  }

  function risk(c) {
    if (!c.total || c.on === 0) return { label: '미점검', risk: '—', badge: 'warn', hero: '' };
    if (c.pct >= 70) return { label: '양호', risk: '낮음', badge: 'ok', hero: '' };
    if (c.pct >= 40) return { label: '주의', risk: '보통', badge: 'warn', hero: 'warn' };
    return { label: '위험', risk: '높음', badge: 'bad', hero: 'bad' };
  }

  function update(tab) {
    var c = counts(tab), r = risk(c);

    var hero = $('hero-' + tab);
    if (hero) {
      hero.classList.remove('bad', 'warn');
      if (r.hero) hero.classList.add(r.hero);
    }
    AR.txt('badge-' + tab, r.label);
    AR.txt('score-' + tab, String(c.pct));
    AR.txt('count-' + tab, String(c.on));
    AR.txt('risk-' + tab, r.risk);
    AR.txt('row-count-' + tab, c.on + ' / ' + c.total);
    AR.txt('row-left-' + tab, String(c.total - c.on));
    AR.txt('row-risk-' + tab, r.label === '미점검' ? '— (미점검)' : r.risk + ' (' + r.label + ')');

    var meter = $('meter-' + tab);
    if (meter) meter.style.width = c.pct + '%';

    // 상단 영역 카드
    var sb = $('stat-badge-' + tab);
    if (sb) { sb.className = 'badge ' + r.badge; sb.textContent = r.label; }
    AR.txt('stat-score-' + tab, c.pct + '점');
    AR.txt('stat-n-' + tab, c.on + '/' + c.total);
    var sm = $('stat-meter-' + tab);
    if (sm) sm.style.width = c.pct + '%';
    var stat = $('stat-' + tab);
    if (stat) {
      stat.classList.toggle('on', tab === activeTab);
      stat.setAttribute('aria-pressed', tab === activeTab ? 'true' : 'false');
    }
  }

  function renderActions(tab) {
    var box = $('actions-' + tab);
    if (!box) return;
    while (box.firstChild) box.removeChild(box.firstChild);

    var items = itemList(tab);
    var left = 0;
    items.forEach(function (li) {
      var input = li.querySelector('input[type="checkbox"]');
      if (!input || input.checked) return;
      left++;

      var titleEl = li.querySelector('.check-text b');
      var title = titleEl ? titleEl.textContent : '';
      var action = li.getAttribute('data-action') || '';
      var linksAttr = li.getAttribute('data-links') || '';

      var card = document.createElement('li');
      var t = document.createElement('span');
      t.className = 'act-t';
      t.textContent = title;
      card.appendChild(t);

      var p = document.createElement('p');
      p.textContent = action;
      card.appendChild(p);

      var links = document.createElement('div');
      links.className = 'act-links';
      linksAttr.split(';').forEach(function (pair) {
        pair = pair.trim();
        if (!pair) return;
        var parts = pair.split('|');
        var href = (parts[0] || '').trim();
        var label = (parts[1] || href).trim();
        if (!href) return;
        var a = document.createElement('a');
        a.href = href;
        a.textContent = label;
        if (/^https?:/i.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
        links.appendChild(a);
      });
      if (links.childNodes.length) card.appendChild(links);
      box.appendChild(card);
    });

    if (left === 0 && items.length) {
      var done = document.createElement('div');
      done.className = 'all-good';
      done.textContent = '이 영역의 ' + items.length + '문항을 모두 체크했습니다. 방금 확인한 숫자를 아래 관련 계산기에 넣어 실제 금액까지 점검해 보세요.';
      box.appendChild(done);
    }
    AR.txt('actions-count-' + tab, left > 0 ? '남은 항목 ' + left + '개' : '모두 체크됨');
  }

  function updateOverall() {
    var totalOn = 0, totalAll = 0;
    TABS.forEach(function (tab) {
      var c = counts(tab);
      totalOn += c.on;
      totalAll += c.total;
      AR.txt('tabcnt-' + tab, '(' + c.on + '/' + c.total + ')');
    });
    var pct = totalAll ? Math.round(totalOn / totalAll * 100) : 0;
    AR.txt('overall-line', '전체 ' + totalAll + '문항 중 ' + totalOn + '문항 체크 · 평균 ' + pct + '%');
  }

  function switchTab(tab, opts) {
    if (TABS.indexOf(tab) < 0) tab = 'tax';
    activeTab = tab;
    TABS.forEach(function (t) {
      var on = t === tab;
      var b = $('tab-' + t), p = $('panel-' + t), s = $('stat-' + t);
      if (b) {
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
      }
      if (p) p.classList.toggle('on', on);
      if (s) {
        s.classList.toggle('on', on);
        s.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    });
    state.tab = tab;
    writeState();
    try {
      if (window.history && window.history.replaceState && /^https?:/.test(window.location.protocol)) {
        window.history.replaceState(null, '', '#' + tab);
      }
    } catch (e) {}
    if (opts && opts.scroll) {
      var tabs = document.querySelector('.tabs');
      if (tabs && tabs.scrollIntoView) {
        try { tabs.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        catch (e2) { tabs.scrollIntoView(); }
      }
    }
  }

  function buildCopy(tab) {
    var c = counts(tab), r = risk(c);
    var lines = [];
    lines.push('AutoRich 자가진단 체크리스트 — ' + (TAB_TITLES[tab] || tab));
    lines.push('점수: ' + c.pct + '점 (' + c.on + '/' + c.total + ') · 위험도: ' + r.risk + ' (' + r.label + ')');
    lines.push('');
    var pending = [];
    itemList(tab).forEach(function (li) {
      var input = li.querySelector('input[type="checkbox"]');
      var titleEl = li.querySelector('.check-text b');
      var title = titleEl ? titleEl.textContent : '';
      var checked = !!(input && input.checked);
      lines.push((checked ? '[v] ' : '[ ] ') + title);
      if (!checked) {
        pending.push('- ' + title + ' → ' + (li.getAttribute('data-action') || ''));
      }
    });
    if (pending.length) {
      lines.push('');
      lines.push('추천 액션 (' + pending.length + '개)');
      lines = lines.concat(pending);
    }
    lines.push('');
    lines.push('https://autorich.kr/checklist#' + tab);
    return lines.join('\n');
  }

  document.addEventListener('DOMContentLoaded', function () {
    state = readState();
    if (!state.checks) state.checks = {};

    TABS.forEach(function (tab) {
      inputs(tab).forEach(function (el) {
        var key = el.getAttribute('data-key');
        el.checked = !!(state.checks && state.checks[key]);
        el.addEventListener('change', function () {
          if (el.checked) state.checks[key] = true;
          else delete state.checks[key];
          writeState();
          update(tab);
          renderActions(tab);
          updateOverall();
        });
      });
      var b = $('tab-' + tab);
      if (b) b.addEventListener('click', function () { switchTab(tab); });
      var s = $('stat-' + tab);
      if (s) s.addEventListener('click', function () { switchTab(tab, { scroll: true }); });
    });

    // 탭 키보드 이동 (좌우 화살표)
    var tablist = document.querySelector('.tabs');
    if (tablist) {
      tablist.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var i = TABS.indexOf(activeTab);
        var next = e.key === 'ArrowRight' ? (i + 1) % TABS.length : (i + TABS.length - 1) % TABS.length;
        switchTab(TABS[next]);
        var nb = $('tab-' + TABS[next]);
        if (nb) nb.focus();
      });
    }

    [].forEach.call(document.querySelectorAll('[data-copy]'), function (btn) {
      btn.addEventListener('click', function () {
        var tab = btn.getAttribute('data-copy');
        if (TABS.indexOf(tab) < 0) tab = activeTab;
        AR.copy(buildCopy(tab), btn);
      });
    });

    [].forEach.call(document.querySelectorAll('[data-reset]'), function (btn) {
      btn.addEventListener('click', function () {
        if (!window.confirm('저장된 체크를 모두 지우고 처음부터 시작할까요?')) return;
        state.checks = {};
        TABS.forEach(function (tab) {
          inputs(tab).forEach(function (el) { el.checked = false; });
          update(tab);
          renderActions(tab);
        });
        writeState();
        updateOverall();
      });
    });

    var hash = (window.location.hash || '').replace('#', '');
    var initial = TABS.indexOf(hash) >= 0 ? hash : (TABS.indexOf(state.tab) >= 0 ? state.tab : 'tax');
    switchTab(initial);
    TABS.forEach(function (tab) { update(tab); renderActions(tab); });
    updateOverall();

    window.addEventListener('hashchange', function () {
      var h = (window.location.hash || '').replace('#', '');
      if (TABS.indexOf(h) >= 0 && h !== activeTab) switchTab(h);
    });
  });
})();
