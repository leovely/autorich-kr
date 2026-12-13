/* 100바이트 상품명 SEO 검사기 */
(function () {
  'use strict';
  var AR = window.AR;

  // EUC-KR(KS X 1001) 기준 바이트 수 추정: ASCII 1바이트, 그 외 2바이트.
  // 서로게이트 쌍(이모지 등)은 EUC-KR로 표현할 수 없어 3바이트로 계산하고 경고합니다.
  function eucKrBytes(str) {
    var bytes = 0, unencodable = 0;
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code < 0x80) {
        bytes += 1;
      } else if (code >= 0xd800 && code <= 0xdbff) {
        bytes += 3; unencodable++; i++;
      } else {
        bytes += 2;
      }
    }
    return { bytes: bytes, unencodable: unencodable };
  }

  function utf8Bytes(str) {
    if (window.TextEncoder) return new TextEncoder().encode(str).length;
    return encodeURIComponent(str).replace(/%[0-9A-F]{2}/g, 'x').length;
  }

  var MARKETS = {
    smartstore: { label: '스마트스토어', limit: 100, unit: 'byte', note: '상품명 100byte 기준' },
    coupang: { label: '쿠팡', limit: 100, unit: 'char', note: '상품명 100자 기준' },
    eleven: { label: '11번가', limit: 100, unit: 'byte', note: '상품명 100byte 기준' },
    gmarket: { label: '지마켓·옥션', limit: 100, unit: 'byte', note: '상품명 100byte 기준' },
    toss: { label: '토스쇼핑', limit: 100, unit: 'byte', note: '상품명 100byte 기준' }
  };

  function tokenize(text) {
    return text
      .toLowerCase()
      .replace(/[\[\]\(\)\{\}★☆♥♡!@#$%^&*_=+|\\\/:;"'`~<>,.?·…\-–—]/g, ' ')
      .split(/\s+/)
      .filter(function (w) { return w.length >= 2; });
  }

  function render() {
    var input = AR.el('nameInput');
    if (!input) return;
    var text = input.value;
    var market = MARKETS[(AR.el('market') || {}).value] || MARKETS.smartstore;
    var euc = eucKrBytes(text);
    var chars = Array.from(text).length;
    var charsNoSpace = Array.from(text.replace(/\s/g, '')).length;
    var measure = market.unit === 'char' ? chars : euc.bytes;
    var limit = market.limit;
    var remain = limit - measure;
    var ratio = Math.min(100, (measure / limit) * 100);

    AR.txt('sChars', AR.num(chars) + '자');
    AR.txt('sCharsNoSpace', AR.num(charsNoSpace) + '자');
    AR.txt('sEuc', AR.num(euc.bytes) + ' byte');
    AR.txt('sUtf', AR.num(utf8Bytes(text)) + ' byte');
    AR.txt('sLimitLabel', market.label + ' ' + limit + market.unit);
    AR.txt('sRemain', (remain >= 0 ? AR.num(remain) : '−' + AR.num(-remain)) + ' ' + market.unit);

    var meter = AR.el('sMeter');
    if (meter) {
      meter.classList.toggle('over', remain < 0);
      meter.firstElementChild.style.width = ratio + '%';
    }
    var hero = AR.el('sHero');
    if (hero) {
      hero.classList.remove('bad', 'warn');
      if (remain < 0) hero.classList.add('bad');
      else if (remain <= 10) hero.classList.add('warn');
    }
    var judge = AR.el('sJudge');
    if (judge) {
      judge.className = 'badge ' + (remain < 0 ? 'bad' : remain <= 10 ? 'warn' : 'ok');
      judge.textContent = remain < 0 ? '초과' : remain <= 10 ? '거의 꽉 참' : '여유 있음';
    }
    AR.txt('sMarketNote', market.note + ' · 실제 제한은 마켓 정책에 따라 달라질 수 있습니다.');

    // 중복 단어
    var tokens = tokenize(text);
    var counts = {};
    tokens.forEach(function (t) { counts[t] = (counts[t] || 0) + 1; });
    var dupes = Object.keys(counts).filter(function (k) { return counts[k] > 1; })
      .sort(function (a, b) { return counts[b] - counts[a]; });
    var dupBox = AR.el('sDupes');
    if (dupBox) {
      if (text.trim() === '') {
        dupBox.innerHTML = '<span class="muted small">상품명을 입력하면 중복 단어를 찾아 드립니다.</span>';
      } else if (!dupes.length) {
        dupBox.innerHTML = '<span class="badge ok">중복 단어 없음</span>';
      } else {
        dupBox.innerHTML = dupes.map(function (k) {
          return '<span class="badge warn">' + escapeHtml(k) + ' × ' + counts[k] + '</span>';
        }).join(' ');
      }
    }

    // 특수문자
    var specials = (text.match(/[\[\]\(\)\{\}★☆♥♡!@#$%^&*_=+|\\\/:;"'`~<>,.?·…]/g) || []);
    AR.txt('sSpecial', specials.length ? specials.length + '개 (' + specials.slice(0, 8).join(' ') + ')' : '없음');

    // 핵심 키워드
    var kw = (AR.el('keyword') || {}).value || '';
    kw = kw.trim();
    var kwBox = AR.el('sKeyword');
    if (kwBox) {
      if (!kw) {
        kwBox.innerHTML = '<span class="muted small">핵심 키워드를 넣으면 상품명 안에서의 위치와 포함 여부를 확인합니다.</span>';
      } else {
        var idx = text.toLowerCase().indexOf(kw.toLowerCase());
        if (idx < 0) {
          kwBox.innerHTML = '<span class="badge bad">미포함</span> <span class="small muted">상품명에 "' + escapeHtml(kw) + '"이(가) 없습니다.</span>';
        } else {
          var before = text.slice(0, idx);
          var bytePos = eucKrBytes(before).bytes;
          var ok = bytePos <= 15;
          kwBox.innerHTML = '<span class="badge ' + (ok ? 'ok' : 'warn') + '">' +
            bytePos + ' byte 위치</span> <span class="small muted">' +
            (ok ? '앞부분에 잘 배치됐습니다.' : '앞 15byte 안으로 옮기면 노출에 유리합니다.') + '</span>';
        }
      }
    }

    // 체크리스트
    var checks = [
      { ok: remain >= 0, text: limit + market.unit + ' 이내' },
      { ok: euc.unencodable === 0, text: 'EUC-KR로 저장 가능(이모지 없음)' },
      { ok: !dupes.length, text: '중복 단어 없음' },
      { ok: specials.length <= 3, text: '특수문자 3개 이하' },
      { ok: text.length > 0 && !/^\s+$/.test(text), text: '공백만으로 채우지 않음' }
    ];
    if (kw) {
      var i2 = text.toLowerCase().indexOf(kw.toLowerCase());
      checks.push({ ok: i2 >= 0 && eucKrBytes(text.slice(0, i2)).bytes <= 15, text: '핵심 키워드가 앞 15byte 안에' });
    }
    var list = AR.el('sChecks');
    if (list) {
      list.innerHTML = checks.map(function (c) {
        return '<li>' + (c.ok ? '✅' : '⚠️') + ' ' + c.text + '</li>';
      }).join('');
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    AR.bind(['nameInput', 'market', 'keyword'], render);
    var copyBtn = AR.el('copyResult');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var lines = [
          'AutoRich 상품명 검사 결과',
          '상품명: ' + (AR.el('nameInput') ? AR.el('nameInput').value : ''),
          '글자수(공백 포함): ' + (AR.el('sChars') ? AR.el('sChars').textContent : ''),
          '글자수(공백 제외): ' + (AR.el('sCharsNoSpace') ? AR.el('sCharsNoSpace').textContent : ''),
          'EUC-KR: ' + (AR.el('sEuc') ? AR.el('sEuc').textContent : ''),
          'UTF-8: ' + (AR.el('sUtf') ? AR.el('sUtf').textContent : ''),
          '남은 용량: ' + (AR.el('sRemain') ? AR.el('sRemain').textContent : '')
        ];
        AR.copy(lines.join('\n'), copyBtn);
      });
    }
    var presets = AR.el('nameExamples');
    if (presets) {
      presets.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        AR.el('nameInput').value = b.getAttribute('data-name');
        render();
      });
    }
    render();
  });
})();
