/* 실업급여(구직급여) · 조기재취업수당 계산기 — 2026~2027년 이직자 기준 */
(function () {
  'use strict';
  var AR = window.AR;

  var YEAR_CONFIG = {
    '2026': { minWage: 10320, baseCap: 113500, upper: 68100 },
    '2027': { minWage: 10700, baseCap: 113500, upper: 68100 }
  };

  var DAYS_TABLE = {
    lt1: [120, 120],
    '1to3': [150, 180],
    '3to5': [180, 210],
    '5to10': [210, 240],
    ge10: [240, 270]
  };

  function el(id) { return document.getElementById(id); }

  function val(id, fallback) {
    if (AR && AR.val) return AR.val(id, fallback);
    var e = el(id);
    if (!e) return fallback || 0;
    var n = Number(String(e.value).replace(/[^0-9.-]/g, ''));
    return isFinite(n) ? n : (fallback || 0);
  }

  function txt(id, s) {
    var e = el(id);
    if (e) e.textContent = s;
  }

  function txtVal(id) {
    var e = el(id);
    return e ? e.textContent : '';
  }

  function won(n) {
    if (AR && AR.won) return AR.won(n);
    if (!isFinite(n)) return '—';
    return Math.round(n).toLocaleString('ko-KR') + '원';
  }

  function updateYearUI() {
    var y = el('calcYear') ? el('calcYear').value : '2026';
    var note = el('yearNote');
    if (y === '2027') {
      txt('yearHint', '2027년 최저임금 10,700원 · 1일 하한 68,480원(8시간) · 현행 상한 68,100원');
      if (note) {
        note.className = 'note warn';
        note.innerHTML = '<b>2027년 이직자 주의:</b> 최저임금 10,700원 기준 하한액은 68,480원(8시간)으로 현행 상한액 68,100원보다 높습니다. 현행 법령상 하한액이 적용되며, 상한액을 하한액의 103%로 연동하는 시행령 개정안이 추진 중입니다. 실제 적용 전 고용24·고용센터에서 최신 기준을 확인하세요.';
      }
    } else {
      txt('yearHint', '2026년 기준 · 1일 하한 66,048원(8시간) · 1일 상한 68,100원');
      if (note) {
        note.className = 'note';
        note.innerHTML = '<b>2026년 이직자 기준:</b> 최저임금 10,320원 · 1일 하한 66,048원(8시간) · 1일 상한 68,100원(기초일액 상한 113,500원×60%). 금액은 신청일이 아니라 마지막 근무일(이직일)이 속한 해 기준입니다.';
      }
    }
  }

  function calcCore() {
    var yearEl = el('calcYear');
    var year = yearEl ? yearEl.value : '2026';
    var cfg = YEAR_CONFIG[year] || YEAR_CONFIG['2026'];

    var wageTotal = val('wageTotal', 0);
    var daysRaw = val('days', 91);
    var hoursRaw = val('hours', 8);
    var age = val('age', 35);
    var disabled = !!(el('disabled') && el('disabled').checked);
    var insuredEl = el('insured');
    var insured = insuredEl ? insuredEl.value : '3to5';

    var days = daysRaw > 0 ? daysRaw : 0;
    var hours = Math.max(0, Math.min(8, hoursRaw));
    var valid = wageTotal > 0 && days > 0 && hours > 0;

    var senior = age >= 50 || disabled;
    var tier = DAYS_TABLE[insured] || DAYS_TABLE['3to5'];
    var entitled = tier[senior ? 1 : 0];

    var baseDaily = valid ? wageTotal / days : 0;
    var cappedBase = valid ? Math.min(baseDaily, cfg.baseCap) : 0;
    var raw = cappedBase * 0.6;
    var lower = cfg.minWage * hours * 0.8;
    var upper = cfg.upper;

    var judge, reason;
    if (!valid) {
      judge = '입력 필요';
      reason = '퇴직 전 3개월 임금 총액과 그 기간의 총일수, 1일 소정근로시간을 입력하세요.';
    } else if (raw < lower - 0.0001) {
      judge = '하한액 적용';
      reason = '기초일액의 60%(' + won(Math.floor(raw + 1e-9)) + ')가 하한액보다 낮아 하한액을 적용했습니다.';
    } else if (baseDaily >= cfg.baseCap - 0.0001) {
      judge = '상한액 적용';
      reason = '기초일액이 기초일액 상한(' + won(cfg.baseCap) + ') 이상이라 상한액을 적용했습니다.';
    } else {
      judge = '평균임금 60% 적용';
      reason = '기초일액의 60%를 그대로 적용했습니다.';
    }

    var daily = valid ? Math.max(raw, lower) : 0;
    var dailyWon = valid ? Math.floor(daily + 1e-9) : 0;
    var total = dailyWon * entitled;

    txt('rJudge', judge);
    txt('rDaily', valid ? won(dailyWon) : '—');
    txt('rDays', valid ? entitled + '일' : '—');
    txt('rTotal', valid ? won(total) : '—');
    txt('rWageTotal', valid ? won(wageTotal) : '—');
    txt('rBase', valid ? won(baseDaily) : '—');
    txt('rCappedBase', valid ? won(cappedBase) : '—');
    txt('rRaw', valid ? won(Math.floor(raw + 1e-9)) : '—');
    txt('rLower', valid ? won(Math.floor(lower + 1e-9)) : '—');
    txt('rUpper', valid ? won(upper) : '—');
    txt('rDaily2', valid ? won(dailyWon) : '—');
    txt('rMonthly', valid ? won(dailyWon * 30) : '—');
    txt('rDays2', valid ? entitled + '일' : '—');
    txt('rTotal2', valid ? won(total) : '—');

    var hero = el('rHero');
    if (hero) {
      hero.classList.remove('bad', 'warn');
      if (!valid) hero.classList.add('warn');
    }

    var reasonEl = el('rReason');
    if (reasonEl) {
      if (!valid) {
        reasonEl.className = 'note warn';
        reasonEl.textContent = reason;
      } else {
        reasonEl.className = 'note';
        reasonEl.innerHTML = '<b>' + judge + ':</b> ' + reason +
          ' 소정급여일수는 ' + entitled + '일(이직일 기준 만 ' + Math.floor(age) + '세' +
          (disabled ? ', 장애인' : '') + ', 피보험기간 구간 기준)입니다.';
      }
    }

    return {
      valid: valid,
      year: year,
      daily: dailyWon,
      days: entitled,
      total: total,
      age: age,
      judge: judge
    };
  }

  function calcEarly(core) {
    var receivedRaw = val('receivedDays', 0);
    var elapsed = val('elapsedDays', 0);
    var reTypeEl = el('reType');
    var reType = reTypeEl ? reTypeEl.value : '12';
    var reWage = val('reWage', 0);
    var wageRuleEl = el('wageRule');
    var wageRule = wageRuleEl ? wageRuleEl.value : 'after2026';
    var noExclude = !!(el('noExclude') && el('noExclude').checked);

    var received = Math.max(0, Math.floor(receivedRaw));
    if (received > core.days) received = core.days;
    var remaining = Math.max(0, core.days - received);
    var threshold = wageRule === 'after2026' ? 3000000 : wageRule === '2024to2026' ? 5740000 : null;

    var reasons = [];
    if (!core.valid) {
      reasons.push('먼저 위에서 퇴직·고용보험 조건을 입력하세요.');
    } else {
      if (elapsed < 14) reasons.push('실업 신고일부터 14일이 지나지 않았습니다(15일째부터 재취업해야 함).');
      if (remaining < core.days / 2) reasons.push('남은 소정급여일수가 소정급여일수의 1/2 미만입니다.');
      if (reType === 'none') reasons.push('12개월 이상 계속 고용(또는 사업 영위) 요건이 필요합니다. 65세 이상 특례는 6개월 이상 인정 시 가능합니다.');
      if (reType === '6' && core.age < 65) reasons.push('65세 이상 특례는 이직일 당시 65세 이상이고 65세 전부터 65세가 될 때까지 피보험자격을 유지한 경우에만 해당합니다.');
      if (threshold !== null && reWage >= threshold) reasons.push('재취업 후 월평균 임금이 고시 기준(' + (threshold / 10000) + '만 원) 이상입니다. 기준일은 수급자격 인정 신청일입니다.');
      if (!noExclude) reasons.push('최후 사업주 재고용·실업 신고 전 채용 약속·공무원 채용·2년 내 재수령 등 제외 사유를 확인하세요.');
    }

    var ok = core.valid && reasons.length === 0;
    var earlyAmt = core.valid ? Math.floor(core.daily * remaining * 0.5) : 0;
    var receivedAmt = core.valid ? core.daily * received : 0;
    var totalEarly = receivedAmt + earlyAmt;

    var hero = el('earlyHero');
    if (hero) {
      hero.classList.remove('bad', 'warn');
      if (!ok) hero.classList.add('warn');
    }

    txt('earlyJudge', !core.valid ? '입력 필요' : ok ? '요건 충족 가능' : '요건 확인 필요');
    txt('rEarlyAmt', core.valid ? won(earlyAmt) : '—');
    txt('rRemaining', core.valid ? remaining + '일' : '—');
    txt('rReceivedAmt', core.valid ? won(receivedAmt) : '—');
    txt('rRemaining2', core.valid ? remaining + '일' : '—');
    txt('rEarlyAmt2', core.valid ? won(earlyAmt) : '—');
    txt('rTotalEarly', core.valid ? won(totalEarly) : '—');
    txt('rTotalFull', core.valid ? won(core.total) : '—');

    var box = el('rEarlyReasons');
    if (box) {
      if (!core.valid) {
        box.className = 'note warn';
        box.textContent = '먼저 위에서 퇴직·고용보험 조건을 입력하세요.';
      } else if (ok) {
        box.className = 'note';
        box.innerHTML = '<b>요건 충족 가능:</b> 입력한 조건 기준으로 지급 요건을 갖춘 것으로 보입니다. 재취업 사실 신고와 12개월 고용 유지(65세 이상 특례는 6개월)를 확인하세요.';
      } else {
        box.className = 'note warn';
        box.innerHTML = '<b>확인 필요한 사항:</b><ul class="ub-reasons">' +
          reasons.map(function (r) { return '<li>' + r + '</li>'; }).join('') + '</ul>';
      }
    }

    return {
      ok: ok,
      amt: earlyAmt,
      remaining: remaining
    };
  }

  function calcAll() {
    updateYearUI();
    var core = calcCore();
    calcEarly(core);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var ids = [
      'calcYear', 'wageTotal', 'days', 'hours', 'age', 'disabled', 'insured',
      'receivedDays', 'elapsedDays', 'reType', 'reWage', 'wageRule', 'noExclude'
    ];
    if (AR && AR.bind) {
      AR.bind(ids, calcAll);
    } else {
      ids.forEach(function (id) {
        var e = el(id);
        if (!e) return;
        e.addEventListener('input', calcAll);
        e.addEventListener('change', calcAll);
      });
    }

    var presets = document.querySelectorAll('#wagePresets button');
    Array.prototype.forEach.call(presets, function (btn) {
      btn.addEventListener('click', function () {
        var monthly = Number(btn.getAttribute('data-monthly')) || 0;
        if (!monthly) return;
        var wageEl = el('wageTotal');
        var daysEl = el('days');
        if (wageEl) wageEl.value = String(monthly * 3);
        if (daysEl) daysEl.value = '91';
        calcAll();
      });
    });

    var copyBtn = el('copyResult');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var year = el('calcYear') ? el('calcYear').value : '2026';
        var lines = [
          'AutoRich 실업급여·조기재취업수당 계산',
          '기준: ' + (year === '2027' ? '2027년 1월 1일 이후 이직' : '2026년 1월 1일 이후 이직'),
          '1일 구직급여: ' + txtVal('rDaily') + ' (' + txtVal('rJudge') + ')',
          '소정급여일수: ' + txtVal('rDays'),
          '총 예상 수령액(세전): ' + txtVal('rTotal'),
          '조기재취업수당 예상액(세전): ' + txtVal('rEarlyAmt') + ' (' + txtVal('earlyJudge') + ')'
        ];
        if (AR && AR.copy) {
          AR.copy(lines.join('\n'), copyBtn);
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(lines.join('\n'));
        }
      });
    }

    calcAll();
  });
})();
