/* 오픈마켓 상품명 중복·금칙어 자동 검수기 */
(function () {
  'use strict';
  var AR = window.AR;

  // 금칙(ban): 상품명에서 쓰면 제재 위험이 큰 표현
  // 주의(warn): 사실관계·맥락에 따라 문제가 될 수 있는 표현
  var RULES = [
    { t: '무료배송', s: 'ban', c: '배송', why: '배송비는 배송비 항목에 표시할 정보입니다.' },
    { t: '배송무료', s: 'ban', c: '배송', why: '배송비 안내는 상품명이 아닌 배송비 항목에 씁니다.' },
    { t: '당일발송', s: 'ban', c: '배송', why: '출고 시간은 배송 정책으로 안내할 항목입니다.' },
    { t: '당일배송', s: 'ban', c: '배송', why: '도착 시간을 상품명으로 약속하면 지키지 못할 때 분쟁이 됩니다.' },
    { t: '즉시발송', s: 'ban', c: '배송', why: '출고 시간은 배송 정책으로 안내할 항목입니다.' },
    { t: '익일배송', s: 'ban', c: '배송', why: '도착 시간 약속은 배송 정책에서만 표시할 수 있습니다.' },
    { t: '새벽배송', s: 'warn', c: '배송', why: '가능 지역과 시간이 정해진 서비스입니다. 조건이 다르면 오인을 줍니다.' },
    { t: '무료반품', s: 'ban', c: '배송', why: '반품 비용은 반품 정책에 표시할 정보입니다.' },
    { t: '사은품', s: 'ban', c: '혜택', why: '증정 내용은 상세페이지에서 안내해야 합니다.' },
    { t: '증정품', s: 'ban', c: '혜택', why: '증정 내용은 상세페이지에서 안내해야 합니다.' },
    { t: '덤증정', s: 'ban', c: '혜택', why: '증정 조건이 붙으면 기만 표시가 될 수 있습니다.' },
    { t: '서비스품', s: 'ban', c: '혜택', why: '끼워 주는 상품을 상품명으로 약속하면 오인을 줍니다.' },
    { t: '증정', s: 'ban', c: '혜택', why: '증정 문구는 상품명보다 상세페이지에 맞습니다.' },
    { t: '최저가', s: 'ban', c: '가격', why: '비교 근거 없는 최상급 표현입니다.' },
    { t: '최저', s: 'warn', c: '가격', why: '비교 근거가 필요한 최상급 표현입니다.' },
    { t: '특가', s: 'ban', c: '가격', why: '할인 폭을 상품명으로 주장하면 오인 소지가 생깁니다.' },
    { t: '초특가', s: 'ban', c: '가격', why: '할인 폭을 상품명으로 주장하면 오인 소지가 생깁니다.' },
    { t: '반값', s: 'warn', c: '가격', why: '비교 기준이 없으면 사실이 아니게 됩니다.' },
    { t: '할인', s: 'warn', c: '가격', why: '기간이 지나면 사실이 아니게 됩니다.' },
    { t: '세일', s: 'warn', c: '판촉', why: '기간 한정 판촉 표현은 등록 후에도 남습니다.' },
    { t: 'SALE', s: 'warn', c: '판촉', why: '기간 한정 판촉 표현은 등록 후에도 남습니다.' },
    { t: '쿠폰', s: 'warn', c: '판촉', why: '쿠폰 조건은 쿠폰 기능으로 안내할 항목입니다.' },
    { t: '행사', s: 'warn', c: '판촉', why: '기간이 정해진 행사 문구는 상품명에 남기지 않습니다.' },
    { t: '이벤트', s: 'warn', c: '판촉', why: '이벤트 문구는 상품명보다 공지·상세페이지에 맞습니다.' },
    { t: '마감임박', s: 'warn', c: '판촉', why: '구매를 재촉하는 표현은 기만 표시로 읽힐 수 있습니다.' },
    { t: '품절임박', s: 'warn', c: '판촉', why: '재고 상황은 상품명에 쓰지 않습니다.' },
    { t: '한정수량', s: 'warn', c: '판촉', why: '수량 한정 문구는 오인 소지가 있습니다.' },
    { t: '완판', s: 'warn', c: '판촉', why: '판매 실적 문구는 검색 순위 조작으로 보일 수 있습니다.' },
    { t: '리뷰이벤트', s: 'ban', c: '판촉', why: '리뷰 대가 제공은 마켓 정책 위반입니다.' },
    { t: '후기이벤트', s: 'ban', c: '판촉', why: '리뷰 대가 제공은 마켓 정책 위반입니다.' },
    { t: '체험단', s: 'ban', c: '판촉', why: '체험단 모집 문구는 상품명에 쓸 항목이 아닙니다.' },
    { t: '1위', s: 'ban', c: '순위', why: '근거 없는 순위 주장입니다.' },
    { t: '판매1위', s: 'ban', c: '순위', why: '근거 없는 순위 주장입니다.' },
    { t: '베스트', s: 'warn', c: '순위', why: '판매 순위 주장은 근거가 필요합니다.' },
    { t: 'BEST', s: 'warn', c: '순위', why: '판매 순위 주장은 근거가 필요합니다.' },
    { t: '인기', s: 'warn', c: '순위', why: '인기 주장은 근거가 필요합니다.' },
    { t: '추천', s: 'warn', c: '순위', why: '추천 주체가 불분명한 문구는 오인을 줍니다.' },
    { t: '스테디셀러', s: 'warn', c: '순위', why: '판매 실적 주장은 근거가 필요합니다.' },
    { t: '정품보장', s: 'ban', c: '인증', why: '보장 문구는 증빙이 필요한 주장입니다.' },
    { t: '정품', s: 'warn', c: '인증', why: '정품 여부는 증빙이 필요한 정보입니다.' },
    { t: '정식수입', s: 'warn', c: '인증', why: '수입 경로 주장은 증빙이 필요합니다.' },
    { t: '병행수입', s: 'warn', c: '인증', why: '수입 경로 표기는 상세페이지에서 설명할 항목입니다.' },
    { t: '리퍼', s: 'warn', c: '상태', why: '상품 상태 표기는 오인 소지가 있어 상세페이지에 적습니다.' },
    { t: 'A급', s: 'warn', c: '상태', why: '임의 등급 표기는 기준이 없어 오인을 줍니다.' },
    { t: 'S급', s: 'warn', c: '상태', why: '임의 등급 표기는 기준이 없어 오인을 줍니다.' },
    { t: '국내최초', s: 'ban', c: '과장', why: '근거 없는 최초 주장입니다.' },
    { t: '세계최초', s: 'ban', c: '과장', why: '근거 없는 최초 주장입니다.' },
    { t: '최고', s: 'warn', c: '과장', why: '최상급 품질 주장은 근거가 필요합니다.' },
    { t: '최상', s: 'warn', c: '과장', why: '최상급 품질 주장은 근거가 필요합니다.' },
    { t: '완벽', s: 'warn', c: '과장', why: '완벽·보장 같은 단정은 과장 표시가 될 수 있습니다.' },
    { t: '보장', s: 'warn', c: '과장', why: '보장 문구는 조건이 붙으면 분쟁이 됩니다.' },
    { t: '100%', s: 'warn', c: '과장', why: '함량 표기는 소재 항목에, 상품명에서는 과장으로 읽힐 수 있습니다.' }
  ];

  var LIMITS = {
    '11st': { label: '11번가·스피드고', limit: 100, unit: 'byte' },
    smartstore: { label: '스마트스토어', limit: 100, unit: 'byte' },
    gmarket: { label: '지마켓·옥션', limit: 100, unit: 'byte' },
    coupang: { label: '쿠팡', limit: 100, unit: 'char' }
  };

  var PUNCT = /[\[\]\(\)\{\}★☆♥♡!@#$%^&*_+=|\\\/:;"'`~<>,.?·…\-–—]/g;

  function eucKrBytes(str) {
    var bytes = 0, unencodable = 0;
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code < 0x80) bytes += 1;
      else if (code >= 0xd800 && code <= 0xdbff) { bytes += 3; unencodable++; i++; }
      else bytes += 2;
    }
    return { bytes: bytes, unencodable: unencodable };
  }

  function utf8Bytes(str) {
    if (window.TextEncoder) return new TextEncoder().encode(str).length;
    return encodeURIComponent(str).replace(/%[0-9A-F]{2}/g, 'x').length;
  }

  function strip(word) {
    return String(word).replace(PUNCT, '');
  }

  // 중복 검사용 단어 목록 (기호 제거, 소문자, 2글자 이상)
  function words(text) {
    return text.replace(PUNCT, ' ')
      .split(/\s+/)
      .map(function (w) { return w.trim(); })
      .filter(function (w) { return w.length >= 2; });
  }

  // 부분 문자열 검사용 정규화 문자열 (기호는 공백, 소문자)
  function normalize(text) {
    return text.toLowerCase().replace(PUNCT, ' ').replace(/\s+/g, ' ');
  }

  function countIn(haystack, needle) {
    if (!needle) return 0;
    var n = 0, from = 0, i;
    while ((i = haystack.indexOf(needle, from)) !== -1) { n++; from = i + 1; }
    return n;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function escapeRegExp(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // 한 단어가 같은 문자열의 반복으로만 이루어졌는지 (예: 도마도마)
  function repeatedUnit(word) {
    var w = Array.from(word);
    for (var u = 1; u <= Math.floor(w.length / 2); u++) {
      if (w.length % u !== 0) continue;
      var unit = w.slice(0, u).join(''), ok = true;
      for (var p = u; p < w.length; p += u) {
        if (w.slice(p, p + u).join('') !== unit) { ok = false; break; }
      }
      if (ok) return { unit: unit, times: w.length / u };
    }
    return null;
  }

  // 금칙·주의 단어 검출 (긴 단어 우선, 포함 관계 중복 제거)
  function findRules(text) {
    var lower = text.toLowerCase();
    var covered = new Array(lower.length).fill(false);
    var hits = [];
    var sorted = RULES.slice().sort(function (a, b) { return b.t.length - a.t.length; });
    sorted.forEach(function (r) {
      var needle = r.t.toLowerCase();
      var ranges = [], from = 0, i, allCovered = true, count = 0;
      while ((i = lower.indexOf(needle, from)) !== -1) {
        ranges.push([i, i + needle.length]);
        from = i + needle.length;
      }
      if (!ranges.length) return;
      for (var k = 0; k < ranges.length; k++) {
        var free = false;
        for (var p = ranges[k][0]; p < ranges[k][1]; p++) {
          if (!covered[p]) { free = true; break; }
        }
        if (free) { allCovered = false; break; }
      }
      if (allCovered) return;
      ranges.forEach(function (rg) {
        for (var p = rg[0]; p < rg[1]; p++) covered[p] = true;
        count++;
      });
      hits.push({ t: r.t, s: r.s, c: r.c, why: r.why, count: count });
    });
    hits.sort(function (a, b) { return (a.s === b.s) ? b.count - a.count : (a.s === 'ban' ? -1 : 1); });
    return hits;
  }

  function findDupes(text) {
    var norm = normalize(text);
    var list = words(text);
    var standalone = {};
    list.forEach(function (w) {
      var k = w.toLowerCase();
      standalone[k] = (standalone[k] || 0) + 1;
    });

    var cands = {};
    function consider(k) {
      if (!k || k.length < 2 || cands[k]) return;
      var total = countIn(norm, k);
      if (total >= 3) cands[k] = { word: k, count: total, solo: standalone[k] || 0 };
    }

    // 1) 공백으로 나눈 단어
    list.forEach(function (w) { consider(w.toLowerCase()); });

    // 2) 단어 안에 숨어 반복되는 부분 문자열 (2·3글자)
    //    예: 주방도마 · 캠핑도마 · 원목 도마 → "도마" 3회 이상
    list.forEach(function (w) {
      var chars = Array.from(w.toLowerCase());
      [2, 3].forEach(function (n) {
        for (var i = 0; i + n <= chars.length; i++) consider(chars.slice(i, i + n).join(''));
      });
    });

    // 긴 키워드 우선. 더 긴 키워드에 완전히 포함되고 횟수도 같으면 짧은 쪽은 버림
    var keys = Object.keys(cands).sort(function (a, b) {
      return b.length - a.length || cands[b].count - cands[a].count;
    });
    var accepted = [];
    keys.forEach(function (k) {
      var c = cands[k];
      var covered = accepted.some(function (a) {
        return a.word.length > k.length && a.word.indexOf(k) !== -1 && a.count >= c.count;
      });
      if (!covered) accepted.push(c);
    });

    var out = accepted.map(function (c) {
      var type = c.solo === 0 ? 'sub' : (c.count > c.solo ? 'mixed' : 'word');
      return { word: c.word, count: c.count, solo: c.solo, type: type };
    });

    // 같은 문자열이 그대로 되풀이된 단어 (예: 도마도마도마)
    list.forEach(function (w) {
      var k = w.toLowerCase();
      var rep = repeatedUnit(k);
      if (rep && rep.times >= 3 && !out.some(function (o) { return o.word === k; })) {
        out.push({ word: k, count: rep.times, solo: standalone[k] || 0, type: 'unit', unit: rep.unit });
      }
    });

    out.sort(function (a, b) { return b.count - a.count; });
    return out;
  }

  function analyze(text, limitKey) {
    var market = LIMITS[limitKey] || LIMITS['11st'];
    var eucInfo = eucKrBytes(text);
    var euc = eucInfo.bytes;
    var chars = Array.from(text).length;
    var measure = market.unit === 'char' ? chars : euc;
    var remain = market.limit - measure;
    var dupes = findDupes(text);
    var rules = findRules(text);
    var ban = rules.filter(function (r) { return r.s === 'ban'; });
    var warn = rules.filter(function (r) { return r.s === 'warn'; });
    var emoji = eucInfo.unencodable;

    var verdict = 'ok';
    if (!text.trim()) verdict = 'empty';
    else if (remain < 0 || ban.length) verdict = 'bad';
    else if (warn.length || dupes.length || emoji) verdict = 'warn';

    return {
      market: market, euc: euc, utf8: utf8Bytes(text), chars: chars, emoji: emoji,
      measure: measure, remain: remain, dupes: dupes, rules: rules, ban: ban, warn: warn, verdict: verdict
    };
  }

  // 자동 정리: 금칙(·주의) 단어 제거 → 반복 단어 2회까지만 → 부분 문자열 반복 정리
  function clean(text, removeWarn) {
    var removed = [];
    var out = String(text);
    var sorted = RULES.slice().sort(function (a, b) { return b.t.length - a.t.length; });

    sorted.forEach(function (r) {
      if (r.s === 'warn' && !removeWarn) return;
      if (out.toLowerCase().indexOf(r.t.toLowerCase()) === -1) return;
      var re = new RegExp(escapeRegExp(r.t), 'gi');
      out = out.replace(re, ' ');
      removed.push({ t: r.t, s: r.s });
    });

    out = out.replace(/[\[\(\{]\s*[\]\)\}]/g, ' ');
    out = out.replace(/[★☆♥♡]+/g, ' ');
    out = out.replace(/\s{2,}/g, ' ');
    out = out.replace(/^[\s\-·,:;\/]+/, '').replace(/[\s\-·,:;\/]+$/, '').trim();

    // 단어 반복 2회까지만
    var counts = {}, kept = [];
    out.split(/\s+/).filter(Boolean).forEach(function (w) {
      var k = strip(w).toLowerCase();
      if (k.length < 2) { kept.push(w); return; }
      counts[k] = (counts[k] || 0) + 1;
      if (counts[k] <= 2) kept.push(w);
      else removed.push({ t: k, s: 'dup' });
    });
    out = kept.join(' ');

    // 부분 문자열 반복 2회 이하로 (뒤쪽 단어부터 덜어냄)
    var guard = 0;
    while (guard++ < 40) {
      var parts = out.split(/\s+/).filter(Boolean);
      var norm = normalize(out);
      var tokens = [];
      parts.forEach(function (w) {
        var k = strip(w).toLowerCase();
        if (k.length >= 2 && tokens.indexOf(k) === -1) tokens.push(k);
      });
      var fixed = false;
      for (var i = 0; i < tokens.length && !fixed; i++) {
        var tk = tokens[i];
        if (countIn(norm, tk) <= 2) continue;
        for (var j = parts.length - 1; j >= 0; j--) {
          var key = strip(parts[j]).toLowerCase();
          if (key !== tk && key.indexOf(tk) !== -1) {
            removed.push({ t: parts[j], s: 'dup' });
            parts.splice(j, 1);
            out = parts.join(' ');
            fixed = true;
            break;
          }
        }
      }
      if (!fixed) break;
    }

    out = out.replace(/\s{2,}/g, ' ').replace(/^[\s\-·,:;\/]+/, '').replace(/[\s\-·,:;\/]+$/, '').trim();
    return { draft: out, removed: removed };
  }

  function highlight(text, dupes, rules) {
    if (!text) return '<span class="muted small">상품명을 입력하면 문제가 되는 부분을 표시합니다.</span>';
    var marks = new Array(text.length).fill('');
    var lower = text.toLowerCase();

    dupes.forEach(function (d) {
      var from = 0, i;
      while ((i = lower.indexOf(d.word, from)) !== -1) {
        for (var p = i; p < i + d.word.length; p++) if (!marks[p]) marks[p] = 'dup';
        from = i + d.word.length;
      }
    });
    rules.forEach(function (r) {
      var needle = r.t.toLowerCase();
      var from = 0, i;
      while ((i = lower.indexOf(needle, from)) !== -1) {
        for (var p = i; p < i + needle.length; p++) marks[p] = 'bad';
        from = i + needle.length;
      }
    });

    var html = '', buf = '', cls = marks[0];
    for (var k = 0; k < text.length; k++) {
      if (marks[k] !== cls) {
        html += wrap(buf, cls);
        buf = '';
        cls = marks[k];
      }
      buf += text[k];
    }
    html += wrap(buf, cls);
    return html;

    function wrap(s, c) {
      if (!s) return '';
      var safe = escapeHtml(s).replace(/\n/g, '<br>');
      if (c === 'bad') return '<mark class="bad">' + safe + '</mark>';
      if (c === 'dup') return '<mark>' + safe + '</mark>';
      return safe;
    }
  }

  var draft = '';

  function render() {
    var input = AR.el('nameInput');
    if (!input) return;
    var text = input.value;
    var limitKey = (AR.el('limit') || {}).value || '11st';
    var removeWarn = AR.el('removeWarn') ? AR.el('removeWarn').checked : true;
    var a = analyze(text, limitKey);
    var unit = a.market.unit;

    AR.txt('sHeroValue', AR.num(a.measure) + ' / ' + a.market.limit + ' ' + unit);
    AR.txt('sHeroSub', a.market.label + ' 기준 · 금칙 ' + a.ban.length + '개 · 주의 ' + a.warn.length + '개 · 3회 이상 반복 ' + a.dupes.length + '개' +
      (a.emoji ? ' · 이모지 ' + a.emoji + '개(EUC-KR 저장 불가)' : ''));
    AR.txt('sChars', AR.num(a.chars) + '자');
    AR.txt('sEuc', AR.num(a.euc) + ' byte');
    AR.txt('sUtf', AR.num(a.utf8) + ' byte');
    AR.txt('sRemain', (a.remain >= 0 ? AR.num(a.remain) : '−' + AR.num(-a.remain)) + ' ' + unit);

    var meter = AR.el('sMeter');
    if (meter) {
      meter.classList.toggle('over', a.remain < 0);
      meter.firstElementChild.style.width = Math.min(100, (a.measure / a.market.limit) * 100) + '%';
    }
    var hero = AR.el('sHero');
    if (hero) {
      hero.classList.remove('bad', 'warn');
      if (a.verdict === 'bad') hero.classList.add('bad');
      else if (a.verdict === 'warn') hero.classList.add('warn');
    }
    var judge = AR.el('sJudge');
    if (judge) {
      judge.className = 'badge ' + (a.verdict === 'bad' ? 'bad' : a.verdict === 'warn' ? 'warn' : 'ok');
      judge.textContent = a.verdict === 'bad' ? '수정 필요' : a.verdict === 'warn' ? '주의' : a.verdict === 'empty' ? '입력 대기' : '통과';
    }

    var dupBox = AR.el('sDupes');
    if (dupBox) {
      if (!text.trim()) dupBox.innerHTML = '<span class="muted small">상품명을 입력하면 3회 이상 반복된 단어를 찾습니다.</span>';
      else if (!a.dupes.length) dupBox.innerHTML = '<span class="badge ok">3회 이상 반복 없음</span>';
      else {
        dupBox.innerHTML = a.dupes.map(function (d) {
          var note = d.type === 'unit' ? '문자열 ' + escapeHtml(d.unit) + ' 반복'
            : d.type === 'mixed' ? '단독 ' + d.solo + '회 · 단어 안 ' + (d.count - d.solo) + '회'
            : d.type === 'sub' ? '단어 안에 숨어 ' + d.count + '회'
            : '한 단어로 ' + d.count + '회';
          var tag = d.type === 'unit' ? '문자열 반복' : d.type === 'sub' ? '부분 문자열'
            : d.type === 'mixed' ? '단독 ' + d.solo + '·부분 ' + (d.count - d.solo) : '단독 ' + d.solo;
          return '<span class="badge warn" title="' + note + '">' + escapeHtml(d.word) + ' ×' + d.count +
            ' <small style="opacity:.75">' + tag + '</small></span>';
        }).join(' ');
      }
    }

    var banBox = AR.el('sBanned');
    if (banBox) {
      if (!text.trim()) banBox.innerHTML = '<span class="muted small">무료배송·사은품·최저가 같은 금칙·주의 단어를 확인합니다.</span>';
      else if (!a.rules.length) banBox.innerHTML = '<span class="badge ok">금칙·주의 단어 없음</span>';
      else {
        banBox.innerHTML = a.rules.map(function (r) {
          return '<span class="badge ' + (r.s === 'ban' ? 'bad' : 'warn') + '" title="' + escapeHtml(r.c + ' · ' + r.why) + '">' +
            escapeHtml(r.t) + '<small style="opacity:.75;margin-left:4px">' + (r.s === 'ban' ? '금지' : '주의') + (r.count > 1 ? ' ' + r.count : '') + '</small></span>';
        }).join(' ');
      }
    }

    var preview = AR.el('sPreview');
    if (preview) preview.innerHTML = highlight(text, a.dupes, a.rules);

    var res = clean(text, removeWarn);
    draft = res.draft;
    var cleanBox = AR.el('sClean');
    if (cleanBox) cleanBox.value = res.draft;

    var note = AR.el('sCleanNote');
    if (note) {
      if (!text.trim()) {
        note.className = 'note';
        note.textContent = '자동 정리는 반복 단어를 2회까지만 남기고 금칙·주의 단어를 지운 초안입니다. 최종 판단은 직접 하세요.';
      } else {
        var rm = {};
        res.removed.forEach(function (x) { rm[x.t] = (rm[x.t] || 0) + 1; });
        var keys = Object.keys(rm);
        var afterEuc = eucKrBytes(res.draft).bytes;
        var afterChars = Array.from(res.draft).length;
        var unit = LIMITS[limitKey] ? LIMITS[limitKey].unit : 'byte';
        var after = unit === 'char' ? afterChars + '자' : afterEuc + 'byte';
        var chk = analyze(res.draft, limitKey);
        note.className = chk.verdict === 'bad' ? 'note warn' : 'note';
        note.textContent = '정리 후 ' + after + (unit === 'char' ? ' (' + afterEuc + 'byte)' : '') +
          (keys.length ? ' · 제거: ' + keys.join(', ') : ' · 제거한 단어 없음') +
          (keys.length ? ' (정리된 자리에 다른 검색어를 채우세요)' : '') +
          (chk.verdict === 'bad' ? ' · 아직 기준을 넘거나 금칙 단어가 남아 있습니다.' : '');
      }
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    AR.bind(['nameInput', 'limit', 'removeWarn'], render);
    var samples = AR.el('nameSamples');
    if (samples) {
      samples.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        AR.el('nameInput').value = b.getAttribute('data-name');
        render();
      });
    }
    var copyBtn = AR.el('copyClean');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () { AR.copy(draft, copyBtn); });
    }
    var applyBtn = AR.el('applyClean');
    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        if (!draft) return;
        AR.el('nameInput').value = draft;
        render();
      });
    }
    render();
  });

  // 테스트·디버그용
  window.ARNameCheck = { analyze: analyze, clean: clean, rules: RULES, limits: LIMITS };
})();
