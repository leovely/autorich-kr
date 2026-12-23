/* 2026~2027 주택담보대출·DSR·스트레스 DSR 계산기 — 금융위원회 3단계 스트레스 DSR·10.15 대책·DSR 규제 기준 */
(function () {
  'use strict';

  var AR = window.AR;

  function el(id) { return document.getElementById(id); }

  function numVal(id, fallback) {
    var e = el(id);
    if (!e) return fallback || 0;
    var raw = String(e.value).replace(/[^0-9.-]/g, '');
    if (raw === '') return fallback || 0;
    var n = Number(raw);
    return isFinite(n) ? n : (fallback || 0);
  }

  function txt(id, s) {
    var e = el(id);
    if (e) e.textContent = s;
  }

  function won(n) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    return Math.round(n).toLocaleString('ko-KR') + '원';
  }

  // 억·만 원 단위 요약 (예: 3억 5,072만 원)
  function wonShort(n) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    var v = Math.round(n);
    if (v === 0) return '0원';
    var eok = Math.floor(v / 100000000);
    var man = Math.round((v % 100000000) / 10000);
    if (man === 10000) { eok += 1; man = 0; }
    var out = '';
    if (eok > 0) out += eok.toLocaleString('ko-KR') + '억 ';
    if (man > 0) out += man.toLocaleString('ko-KR') + '만 ';
    return (out || '0') + '원';
  }

  function pct(n) {
    if (!isFinite(n)) return '—';
    return n.toFixed(2) + '%';
  }

  function pct1(n) {
    if (!isFinite(n)) return '—';
    return n.toFixed(2).replace(/0$/, '') + '%';
  }

  /* ---------- 기준 상수 (2026년 12월 확인) ---------- */
  var REGIONS = {
    metroReg: { name: '수도권·규제지역', stress: 3.0, base: 1.0, step: 3, ltvNormal: 40, ltvFirst: 70, priceCap: true },
    metroNonReg: { name: '수도권 비규제지역', stress: 3.0, base: 1.0, step: 3, ltvNormal: 70, ltvFirst: 70, priceCap: true },
    localNonReg: { name: '지방 비규제지역', stress: 1.5, base: 0.5, step: 2, ltvNormal: 70, ltvFirst: 80, priceCap: false }
  };

  // 대출 유형별 스트레스 금리 적용비율: r3 = 3단계, r2 = 2단계(지방 유예)
  var RATE_TYPES = {
    variable: { name: '변동형', r3: 1.0, r2: 1.0 },
    mixedLt30: { name: '혼합형 · 고정 5년 미만(30% 미만)', r3: 1.0, r2: 1.0 },
    mixed30_50: { name: '혼합형 · 고정 30~50%', r3: 0.6, r2: 0.4 },
    mixed50_70: { name: '혼합형 · 고정 50~70%', r3: 0.4, r2: 0.2 },
    mixed70plus: { name: '혼합형 · 고정 70% 이상', r3: 0, r2: 0 },
    periodicLt30: { name: '주기형 · 변동주기 30% 미만', r3: 0.4, r2: 0.3 },
    periodic30_50: { name: '주기형 · 변동주기 30~50%', r3: 0.3, r2: 0.2 },
    periodic50_70: { name: '주기형 · 변동주기 50~70%', r3: 0.2, r2: 0.1 },
    fixed: { name: '만기까지 고정금리', r3: 0, r2: 0 }
  };

  var REPAY_NAMES = {
    annuity: '원리금균등상환',
    equalPrincipal: '원금균등상환',
    interestOnly: '만기일시상환(이자만)'
  };

  /* ---------- 상환 계산 ---------- */
  function monthsOf(years) { return Math.max(1, Math.round(years * 12)); }

  function monthlyPayment(P, ratePct, years, type) {
    var n = monthsOf(years);
    var r = ratePct / 100 / 12;
    if (type === 'equalPrincipal') return P / n + P * r;
    if (type === 'interestOnly') return P * r;
    if (r === 0) return P / n;
    var f = Math.pow(1 + r, n);
    return P * r * f / (f - 1);
  }

  function totalInterest(P, ratePct, years, type) {
    var n = monthsOf(years);
    var r = ratePct / 100 / 12;
    if (type === 'equalPrincipal') return P * r * (n + 1) / 2;
    if (type === 'interestOnly') return P * r * n;
    return monthlyPayment(P, ratePct, years, type) * n - P;
  }

  // DSR에 들어가는 연간 원리금 상환액 (원금균등은 첫 1년, 만기일시는 1년 이자)
  function annualRepayment(P, ratePct, years, type) {
    var n = monthsOf(years);
    var r = ratePct / 100 / 12;
    if (type === 'interestOnly') return P * r * 12;
    if (type === 'equalPrincipal') {
      var k = Math.min(12, n);
      var principal = P / n * k;
      var interest = 0;
      for (var m = 1; m <= k; m++) interest += P * (1 - (m - 1) / n) * r;
      return principal + interest;
    }
    return monthlyPayment(P, ratePct, years, type) * 12;
  }

  // 연간 상환 여력 안에서 가능한 최대 원금 (이분법)
  function maxLoanByDSR(allowedAnnual, ratePct, years, type) {
    if (!(allowedAnnual > 0)) return 0;
    var r = ratePct / 100 / 12;
    if (type === 'interestOnly' && r === 0) return null; // 이자 0%면 상환액이 0이라 한도 무한
    var lo = 0;
    var hi = 1000000000000; // 1조 원
    for (var i = 0; i < 90; i++) {
      var mid = (lo + hi) / 2;
      if (annualRepayment(mid, ratePct, years, type) <= allowedAnnual) lo = mid; else hi = mid;
    }
    return lo;
  }

  function buildSchedule(P, ratePct, years, type) {
    var n = monthsOf(years);
    var r = ratePct / 100 / 12;
    var balance = P;
    var annuityPay = monthlyPayment(P, ratePct, years, 'annuity');
    var rows = [];
    var yearPrincipal = 0, yearInterest = 0;
    for (var m = 1; m <= n; m++) {
      var interest = balance * r;
      var principal;
      if (type === 'interestOnly') principal = (m === n) ? balance : 0;
      else if (type === 'equalPrincipal') principal = P / n;
      else principal = annuityPay - interest;
      if (principal > balance) principal = balance;
      if (principal < 0) principal = 0;
      balance = Math.max(0, balance - principal);
      yearPrincipal += principal;
      yearInterest += interest;
      if (m % 12 === 0 || m === n) {
        rows.push({
          year: Math.ceil(m / 12),
          principal: yearPrincipal,
          interest: yearInterest,
          payment: yearPrincipal + yearInterest,
          balance: balance
        });
        yearPrincipal = 0;
        yearInterest = 0;
      }
    }
    return rows;
  }

  /* ---------- 화면 ---------- */
  function resetTone() {
    var hero = el('rHero');
    if (hero) hero.classList.remove('bad', 'warn');
    var badge = el('rBadge');
    if (badge) {
      badge.style.background = 'rgba(255,255,255,.18)';
      badge.style.color = '#fff';
    }
  }

  function setBadge(text, tone) {
    var badge = el('rBadge');
    if (!badge) return;
    badge.textContent = text;
    if (tone === 'bad') {
      badge.style.background = '#fee2e2';
      badge.style.color = '#991b1b';
    } else if (tone === 'warn') {
      badge.style.background = '#fef3c7';
      badge.style.color = '#92400e';
    } else if (tone === 'ok') {
      badge.style.background = '#dcfce7';
      badge.style.color = '#166534';
    } else {
      badge.style.background = 'rgba(255,255,255,.18)';
      badge.style.color = '#fff';
    }
  }

  var ROW_IDS = ['rStressAddon','rStressRate','rDsr','rStressDsr','rDsrLimit','rAnnualRepay','rAllowed','rMaxDsr',
    'rLtvPct','rLtvLimit','rPriceCap','rFirstCap','rFinal','rBinding','rHeadroom','rMonthlySub','rTotalInterest','rTotalPay','rTypeLabel'];

  function clearRows() {
    ROW_IDS.forEach(function (id) { txt(id, '—'); });
    var tb = el('scheduleBody');
    if (tb) tb.innerHTML = '<tr><td colspan="5">값을 입력하면 연도별 상환 내역을 표시합니다.</td></tr>';
  }

  function calcAll() {
    resetTone();
    var income = Math.max(0, numVal('annualIncome', 0));
    var loan = Math.max(0, numVal('loanAmount', 0));
    var rate = numVal('interestRate', 4.5);
    var years = numVal('termYears', 30);
    var repayType = el('repayType') ? el('repayType').value : 'annuity';
    var regionKey = el('region') ? el('region').value : 'metroReg';
    var ltvType = el('ltvType') ? el('ltvType').value : 'normal';
    var housePrice = Math.max(0, numVal('housePrice', 0));
    var priorDeduction = Math.max(0, numVal('priorDeduction', 0));
    var rateTypeKey = el('rateType') ? el('rateType').value : 'variable';
    var bankType = el('bankType') ? el('bankType').value : 'bank';
    var existingAnnual = Math.max(0, numVal('existingAnnual', 0));
    var useStress = !!(el('useStress') && el('useStress').checked);

    if (income <= 0) {
      txt('rMonthly', '—');
      setBadge('소득 입력', 'warn');
      clearRows();
      txt('rNote', '연소득을 입력하면 월 상환액과 DSR을 계산합니다.');
      return;
    }
    if (!(rate >= 0) || years <= 0 || years > 60) {
      txt('rMonthly', '—');
      setBadge('조건 확인', 'bad');
      clearRows();
      txt('rNote', '대출 금리는 0% 이상, 대출 기간은 1~60년 범위로 입력해 주세요.');
      return;
    }

    var reg = REGIONS[regionKey] || REGIONS.metroReg;
    var rt = RATE_TYPES[rateTypeKey] || RATE_TYPES.variable;
    var typeRatio = reg.step === 3 ? rt.r3 : rt.r2;
    var addon = reg.stress * reg.base * typeRatio; // %p
    var dsrLimitPct = bankType === 'nonbank' ? 50 : 40;
    var bankName = bankType === 'nonbank' ? '제2금융권' : '은행';

    var monthly = monthlyPayment(loan, rate, years, repayType);
    var totalInt = totalInterest(loan, rate, years, repayType);
    var totalPay = loan + totalInt;

    var newAnnual = annualRepayment(loan, rate, years, repayType);
    var newAnnualStress = annualRepayment(loan, rate + addon, years, repayType);
    var annualAll = newAnnual + existingAnnual;
    var annualAllStress = newAnnualStress + existingAnnual;
    var dsr = annualAll / income * 100;
    var stressDsr = annualAllStress / income * 100;
    var dsrBasis = useStress ? stressDsr : dsr;

    var allowedAnnual = income * dsrLimitPct / 100 - existingAnnual;
    var rateForLimit = useStress ? rate + addon : rate;
    var maxByDsr = maxLoanByDSR(allowedAnnual, rateForLimit, years, repayType);

    // LTV·가격별 상한
    var ltvPct = ltvType === 'first' ? reg.ltvFirst : reg.ltvNormal;
    var ltvLimit = null, priceCap = null, firstCap = null;
    if (housePrice > 0) {
      ltvLimit = Math.max(0, housePrice * ltvPct / 100 - priorDeduction);
      if (reg.priceCap) {
        priceCap = housePrice <= 1500000000 ? 600000000 : (housePrice <= 2500000000 ? 400000000 : 200000000);
      }
      if (ltvType === 'first') firstCap = 600000000;
    }

    var limits = [];
    if (maxByDsr !== null) limits.push({ key: 'dsr', name: 'DSR 한도', value: maxByDsr });
    if (ltvLimit !== null) limits.push({ key: 'ltv', name: 'LTV 한도', value: ltvLimit });
    if (priceCap !== null) limits.push({ key: 'priceCap', name: '주택가격별 상한', value: priceCap });
    if (firstCap !== null) limits.push({ key: 'firstCap', name: '생애최초 6억 원 상한', value: firstCap });
    var finalLimit = null, binding = null;
    if (limits.length) {
      finalLimit = limits[0];
      limits.forEach(function (l) { if (l.value < finalLimit.value) finalLimit = l; });
      binding = finalLimit;
      finalLimit = finalLimit.value;
    }

    // 표시
    txt('rMonthly', won(monthly));
    txt('rTypeLabel', REPAY_NAMES[repayType] || '원리금균등상환');
    txt('rMonthlySub', repayType === 'equalPrincipal' ? '첫 달 상환액 기준 (매달 원금 동일, 이자 감소)' : (repayType === 'interestOnly' ? '매달 이자만 납부 · 만기에 원금 상환' : '매달 같은 금액을 원금+이자로 상환'));
    txt('rTotalInterest', won(totalInt));
    txt('rTotalPay', won(totalPay));

    txt('rStressAddon', '+' + pct1(addon) + 'p (' + pct1(reg.stress) + ' × ' + pct1(reg.base * 100) + ' × ' + pct1(typeRatio * 100) + ')');
    txt('rStressRate', pct(rate + addon) + (useStress ? ' (한도 계산 적용)' : ' (참고 · 한도 계산 미적용)'));
    txt('rDsr', pct(dsr));
    txt('rStressDsr', pct(stressDsr));
    txt('rDsrLimit', bankName + ' ' + dsrLimitPct + '%');
    txt('rAnnualRepay', won(annualAll) + (existingAnnual > 0 ? ' (기존 대출 ' + won(existingAnnual) + ' 포함)' : ''));
    txt('rAllowed', allowedAnnual > 0 ? won(allowedAnnual) : '0원 (기존 대출로 여력 없음)');
    txt('rMaxDsr', maxByDsr === null ? '— (이자 0% 만기일시)' : won(maxByDsr));

    if (housePrice > 0) {
      txt('rLtvPct', ltvPct + '% (' + (ltvType === 'first' ? '생애최초' : '무주택·처분조건부') + ')');
      txt('rLtvLimit', won(ltvLimit) + (priorDeduction > 0 ? ' (차감 ' + won(priorDeduction) + ' 반영)' : ''));
      txt('rPriceCap', priceCap === null ? '해당 없음' : won(priceCap) + ' (시가 ' + wonShort(housePrice) + ' 기준)');
      txt('rFirstCap', ltvType === 'first' ? won(firstCap) : '해당 없음');
    } else {
      txt('rLtvPct', ltvPct + '% (' + (ltvType === 'first' ? '생애최초' : '무주택·처분조건부') + ')');
      txt('rLtvLimit', '주택가격 미입력');
      txt('rPriceCap', '주택가격 미입력');
      txt('rFirstCap', ltvType === 'first' ? '주택가격 미입력' : '해당 없음');
    }

    txt('rFinal', finalLimit === null ? '—' : won(finalLimit));
    txt('rBinding', finalLimit === null ? '—' : binding.name + ' (' + wonShort(binding.value) + ')');
    if (finalLimit !== null) {
      if (loan <= finalLimit) txt('rHeadroom', '한도 내 · 여유 ' + won(finalLimit - loan) + ' (' + wonShort(finalLimit - loan) + ')');
      else txt('rHeadroom', '한도 초과 · ' + won(loan - finalLimit) + ' 부족 (' + wonShort(loan - finalLimit) + ')');
    } else {
      txt('rHeadroom', '—');
    }

    // 연도별 상환 표
    var schedule = buildSchedule(loan, rate, years, repayType);
    var sb = el('scheduleBody');
    if (sb) {
      sb.innerHTML = schedule.map(function (r) {
        return '<tr><td>' + r.year + '년차</td><td>' + won(r.principal) + '</td><td>' + won(r.interest) + '</td><td>' + won(r.payment) + '</td><td>' + won(r.balance) + '</td></tr>';
      }).join('');
    }

    // 배지·톤
    var hero = el('rHero');
    var notes = [];
    if (dsrBasis > dsrLimitPct) {
      if (hero) hero.classList.add('bad');
      setBadge('DSR 초과', 'bad');
      notes.push('DSR이 ' + bankName + ' 한도 ' + dsrLimitPct + '%를 넘습니다. 대출금액을 줄이거나 만기를 늘리거나 기존 대출을 정리해야 합니다.');
    } else if (finalLimit !== null && loan > finalLimit) {
      if (hero) hero.classList.add('warn');
      setBadge('한도 초과', 'warn');
      notes.push('DSR은 통과하지만 다른 한도(' + binding.name + ')가 막고 있습니다. 최종 예상 한도는 ' + won(finalLimit) + '입니다.');
    } else if (loan <= 0) {
      setBadge('금액 입력', 'warn');
      notes.push('희망 대출금액을 입력하면 월 상환액과 한도 소진율을 확인할 수 있습니다.');
    } else {
      setBadge('한도 이내', 'ok');
      notes.push('DSR ' + pct(dsrBasis) + '로 ' + bankName + ' 한도 ' + dsrLimitPct + '% 이내입니다.');
    }

    notes.push('스트레스 금리는 한도 심사에만 쓰는 가상의 가산금리입니다. 실제로 내는 이자는 계약금리 ' + pct(rate) + ' 기준입니다.');
    notes.push('이 지역·금리 유형의 최종 가산은 ' + pct1(addon) + 'p입니다(' + reg.name + ' · ' + rt.name + ' · ' + (reg.step === 3 ? '3단계' : '2단계 유지') + ').');
    if (regionKey === 'localNonReg') notes.push('지방 비규제지역 주담대의 2단계 스트레스 DSR은 2027년 6월 30일까지 유지 발표됐습니다. 2027년 하반기 적용 여부는 그때 다시 확인하세요.');
    if (regionKey === 'metroReg' && ltvType === 'normal') notes.push('규제지역 무주택·처분조건부 1주택자 LTV는 40%이고, 수도권·규제지역 주택구입 목적 주담대는 시가 15억 원 이하 6억 원·15억 초과~25억 이하 4억 원·25억 초과 2억 원 상한이 함께 적용됩니다.');
    if (existingAnnual > 0) notes.push('기존 대출의 연간 원리금 ' + won(existingAnnual) + '만큼 DSR 여력이 먼저 차감됩니다.');
    if (loan > 0 && finalLimit !== null && loan <= finalLimit) notes.push('희망 대출금액은 최종 예상 한도의 ' + pct(loan / finalLimit * 100) + '입니다.');
    if (housePrice > 0) notes.push('LTV 한도는 방공제(소액임차보증금)·선순위 근저당·임차보증금을 직접 입력한 차감액만 반영한 어림값입니다. 실제 한도는 은행 담보평가와 심사로 정해집니다.');
    notes.push('스트레스 금리는 매년 6월·12월 다시 고시되고, 실제 한도는 소득 인정 방식·신용점수·정책대출 여부에 따라 달라집니다. 신청 전 금융회사 최신 안내를 확인하세요.');
    var noteEl = el('rNote');
    if (noteEl) noteEl.innerHTML = notes.join('<br>');

    window.__mortgageSummary = [
      '주택담보대출·DSR 계산 결과 (AutoRich)',
      '연소득: ' + won(income) + ' / 금융권: ' + bankName + ' (DSR ' + dsrLimitPct + '%)',
      '지역: ' + reg.name + ' / 금리 유형: ' + rt.name + ' / 스트레스 가산: +' + pct1(addon) + 'p',
      '대출금액: ' + won(loan) + ' / 금리: ' + pct(rate) + ' / 기간: ' + years + '년 / ' + REPAY_NAMES[repayType],
      '월 상환액: ' + won(monthly) + ' / 총 이자: ' + won(totalInt) + ' / 총 상환액: ' + won(totalPay),
      'DSR: ' + pct(dsr) + ' / 스트레스 DSR: ' + pct(stressDsr) + ' / 한도: ' + dsrLimitPct + '%',
      'DSR 기준 최대 대출: ' + (maxByDsr === null ? '—' : won(maxByDsr)),
      'LTV 기준 한도: ' + (ltvLimit === null ? '미산정' : won(ltvLimit)) + ' / 주택가격별 상한: ' + (priceCap === null ? '해당 없음' : won(priceCap)),
      '최종 예상 한도: ' + (finalLimit === null ? '—' : won(finalLimit) + ' (' + binding.name + ' 기준)'),
      '판정: ' + (dsrBasis > dsrLimitPct ? 'DSR 초과' : (finalLimit !== null && loan > finalLimit ? '한도 초과' : '한도 이내'))
    ].join('\n');
  }

  function bindEvents() {
    ['annualIncome','loanAmount','interestRate','termYears','repayType','region','ltvType','housePrice','priorDeduction','rateType','bankType','existingAnnual','useStress'].forEach(function (id) {
      var e = el(id);
      if (!e) return;
      e.addEventListener('input', calcAll);
      e.addEventListener('change', calcAll);
    });

    function presetHandler(containerId, attr, targetIds) {
      var c = el(containerId);
      if (!c) return;
      c.addEventListener('click', function (ev) {
        var b = ev.target.closest('button[' + attr + ']');
        if (!b) return;
        var v = Number(b.getAttribute(attr));
        if (!isFinite(v)) return;
        targetIds.forEach(function (id) {
          var inp = el(id);
          if (inp) inp.value = String(v);
        });
        calcAll();
      });
    }
    presetHandler('incomePresets', 'data-income', ['annualIncome']);
    presetHandler('loanPresets', 'data-loan', ['loanAmount']);
    presetHandler('housePresets', 'data-house', ['housePrice']);

    var copyBtn = el('copyResult');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var text = window.__mortgageSummary || '';
        if (AR && AR.copy) AR.copy(text, copyBtn);
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindEvents();
    calcAll();
  });
})();
