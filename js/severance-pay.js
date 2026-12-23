/* 2026~2027 퇴직금·퇴직소득세 계산기 — 근로기준법 제2조·근로자퇴직급여보장법 제4조·제8조·소득세법 제48조·제55조 */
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
    if (!isFinite(n)) return '—';
    return Math.round(n).toLocaleString('ko-KR') + '원';
  }

  function wonExact(n) {
    if (!isFinite(n)) return '—';
    return Number(n).toLocaleString('ko-KR', { maximumFractionDigits: 2 }) + '원';
  }

  function pct(n) {
    if (!isFinite(n)) return '—';
    return n.toFixed(2) + '%';
  }

  /* ---------- 날짜 계산 (UTC 기준) ---------- */
  function parseDate(s) {
    if (!s) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) return null;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return null;
    return d;
  }

  function addDays(d, n) {
    return new Date(d.getTime() + n * 86400000);
  }

  function diffDays(a, b) {
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  function daysInMonth(year, monthIdx) {
    return new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();
  }

  // 역월 계산(민법 제160조) — 해당 날짜가 없으면 그 달 말일로 맞춤
  function addMonthsClamped(d, months) {
    var y = d.getUTCFullYear();
    var m = d.getUTCMonth() + months;
    var day = d.getUTCDate();
    var ny = y + Math.floor(m / 12);
    var nm = ((m % 12) + 12) % 12;
    var max = daysInMonth(ny, nm);
    if (day > max) day = max;
    return new Date(Date.UTC(ny, nm, day));
  }

  function addYearsClamped(d, years) {
    return addMonthsClamped(d, years * 12);
  }

  function fmtDate(d) {
    if (!d) return '—';
    var y = d.getUTCFullYear();
    var m = ('0' + (d.getUTCMonth() + 1)).slice(-2);
    var day = ('0' + d.getUTCDate()).slice(-2);
    return y + '.' + m + '.' + day;
  }

  // 두 날짜 사이의 경과 월수(양 끝일 포함, 1개월 미만 일수는 1개월로) — 세법 근속연수 산정용
  function elapsedMonthsInclusive(start, end) {
    var months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + (end.getUTCMonth() - start.getUTCMonth());
    if (end.getUTCDate() < start.getUTCDate()) months -= 1;
    return months + 1;
  }

  function periodLabel(start, end) {
    return fmtDate(start) + ' ~ ' + fmtDate(end);
  }

  function serviceLabel(start, end) {
    var y = 0, m = 0;
    var cur = start;
    while (addYearsClamped(cur, 1) <= addDays(end, 1)) { // end 포함 1년 경과?
      cur = addYearsClamped(cur, 1); y++;
    }
    while (addMonthsClamped(cur, 1) <= addDays(end, 1)) {
      cur = addMonthsClamped(cur, 1); m++;
    }
    var d = diffDays(cur, addDays(end, 1));
    if (d < 0) d = 0;
    return y + '년 ' + m + '개월 ' + d + '일';
  }

  /* ---------- 세법 상수 (2023년 개정 공제표, 2026~2027년 퇴직 적용) ---------- */
  var TAX_BRACKETS = [
    { limit: 14000000, rate: 0.06, deduct: 0 },
    { limit: 50000000, rate: 0.15, deduct: 1260000 },
    { limit: 88000000, rate: 0.24, deduct: 5760000 },
    { limit: 150000000, rate: 0.35, deduct: 15440000 },
    { limit: 300000000, rate: 0.38, deduct: 19940000 },
    { limit: 500000000, rate: 0.40, deduct: 25940000 },
    { limit: 1000000000, rate: 0.42, deduct: 35940000 },
    { limit: Infinity, rate: 0.45, deduct: 65940000 }
  ];

  function serviceDeduction(years) {
    if (years <= 5) return 1000000 * years;
    if (years <= 10) return 5000000 + 2000000 * (years - 5);
    if (years <= 20) return 15000000 + 2500000 * (years - 10);
    return 40000000 + 3000000 * (years - 20);
  }

  function convertedEarnedDeduction(cs) {
    if (cs <= 8000000) return cs;
    if (cs <= 70000000) return 8000000 + (cs - 8000000) * 0.6;
    if (cs <= 100000000) return 45200000 + (cs - 70000000) * 0.55;
    if (cs <= 300000000) return 61700000 + (cs - 100000000) * 0.45;
    return 151700000 + (cs - 300000000) * 0.35;
  }

  function bracketFor(base) {
    for (var i = 0; i < TAX_BRACKETS.length; i++) {
      if (base <= TAX_BRACKETS[i].limit) return TAX_BRACKETS[i];
    }
    return TAX_BRACKETS[TAX_BRACKETS.length - 1];
  }

  function floorTo(n, unit) {
    if (!isFinite(n) || n <= 0) return 0;
    return Math.floor(n / unit) * unit;
  }

  // 퇴직소득세 계산 — 국세청 안내 계산 순서(근속연수공제 → 환산급여 → 환산급여공제 → 기본세율 → ÷12×근속연수)
  function calcRetirementTax(pay, years) {
    var n = Math.max(1, years);
    var sDed = Math.min(serviceDeduction(n), pay);
    var converted = floorTo((pay - sDed) * 12 / n, 1);
    var cDed = Math.min(floorTo(convertedEarnedDeduction(converted), 1), converted);
    var taxBase = Math.max(0, converted - cDed);
    var br = bracketFor(taxBase);
    var convertedTax = floorTo(taxBase * br.rate - br.deduct, 1);
    if (convertedTax < 0) convertedTax = 0;
    var computedTax = floorTo(convertedTax * n / 12, 1);
    var incomeTax = floorTo(computedTax, 10);
    var localTax = floorTo(incomeTax * 0.1, 10);
    return {
      years: n,
      serviceDeduction: sDed,
      serviceDeductionFull: serviceDeduction(n),
      converted: converted,
      convertedDeduction: cDed,
      taxBase: taxBase,
      ratePct: br.rate * 100,
      progressiveDeduct: br.deduct,
      convertedTax: convertedTax,
      computedTax: computedTax,
      incomeTax: incomeTax,
      localTax: localTax,
      totalTax: incomeTax + localTax
    };
  }

  /* ---------- 메인 계산 ---------- */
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

  function zeroRows() {
    ['rServicePeriod','rServiceDays','rAvgPeriod','rAvgDays','rWageTotal','rBonusAdd','rLeaveAdd','rAvgDaily','rOrdDaily','rAppliedDaily','rSeverance2','rTaxYears','rDeductYears','rConverted','rConvertedDed','rTaxBase','rIncomeTax','rLocalTax','rTotalTax','rNet'].forEach(function (id) {
      txt(id, '—');
    });
    var tb = el('taxBody');
    if (tb) tb.innerHTML = '<tr><td colspan="3">계산할 수 있는 값을 입력하면 세금 계산 단계를 표시합니다.</td></tr>';
  }

  function calcAll() {
    resetTone();
    var hire = parseDate(el('hireDate') ? el('hireDate').value : '');
    var last = parseDate(el('lastWorkDate') ? el('lastWorkDate').value : '');
    var weekly = numVal('weeklyHours', 40);
    var threeMonthPay = Math.max(0, numVal('threeMonthPay', 0));
    var annualBonus = Math.max(0, numVal('annualBonus', 0));
    var annualLeavePay = Math.max(0, numVal('annualLeavePay', 0));
    var monthlyOrdinary = Math.max(0, numVal('monthlyOrdinary', 0));
    var excluded = !!(el('excludedPeriod') && el('excludedPeriod').checked);

    if (!hire || !last) {
      txt('rSeverance', '—'); txt('rNetHero', '—'); txt('rTaxHero', '—');
      setBadge('날짜 확인', 'warn');
      zeroRows();
      txt('rNote', '입사일과 마지막 근무일을 모두 입력해 주세요.');
      return;
    }
    if (last < hire) {
      txt('rSeverance', '—'); txt('rNetHero', '—'); txt('rTaxHero', '—');
      setBadge('날짜 오류', 'bad');
      var heroErr = el('rHero'); if (heroErr) heroErr.classList.add('bad');
      zeroRows();
      txt('rNote', '마지막 근무일이 입사일보다 빠릅니다. 날짜를 다시 확인해 주세요.');
      return;
    }

    var retirement = addDays(last, 1); // 퇴직일 = 마지막 근무일 다음 날
    var serviceDays = diffDays(hire, last) + 1;

    // 계속근로 1년 충족 여부: 입사일부터 1년이 되는 날의 전일까지 근무했는지
    var oneYearThreshold = addDays(addYearsClamped(hire, 1), -1);
    var meetsOneYear = last >= oneYearThreshold;
    var meetsHours = weekly >= 15;

    // 평균임금 산정기간: 퇴직일 기준 역월 3개월 전 ~ 마지막 근무일
    var pStart = addMonthsClamped(retirement, -3);
    if (pStart < hire) pStart = hire;
    var pEnd = last;
    var pDays = diffDays(pStart, pEnd) + 1;

    // 평균임금 산정
    var bonusAdd = annualBonus * 3 / 12;
    var leaveAdd = annualLeavePay * 3 / 12;
    var wageTotal = threeMonthPay + bonusAdd + leaveAdd;
    var avgDailyRaw = pDays > 0 ? wageTotal / pDays : 0;

    // 통상임금의 1일 환산: 월 통상임금 ÷ 월 기준시간 × 1일 소정근로시간
    var weeklyCapped = Math.min(Math.max(weekly, 0), 40);
    var weeklyHoliday = weeklyCapped >= 15 ? Math.min(8, weeklyCapped / 5) : 0;
    var monthlyHours = Math.round((weeklyCapped >= 40 ? 209 : (weeklyCapped + weeklyHoliday) * 365 / 84) * 10) / 10;
    var dailyHours = weeklyCapped / 5;
    var dailyOrdinary = monthlyOrdinary > 0 ? Math.ceil(monthlyOrdinary / monthlyHours * dailyHours * 100) / 100 : 0;

    var avgDaily = Math.ceil(avgDailyRaw * 100) / 100;
    var appliedDaily = avgDaily;
    var useOrdinary = false;
    if (dailyOrdinary > avgDaily) {
      appliedDaily = dailyOrdinary;
      useOrdinary = true;
    }

    var eligible = meetsOneYear && meetsHours && threeMonthPay > 0;
    var severance = eligible ? Math.round(appliedDaily * 30 * serviceDays / 365) : 0;

    // 세법 근속연수(1년 미만 끝수는 1년으로)
    var elapsedMonths = elapsedMonthsInclusive(hire, last);
    var taxYears = Math.max(1, Math.ceil(elapsedMonths / 12));
    var tax = calcRetirementTax(severance, taxYears);
    var net = severance - tax.totalTax;
    var effRate = severance > 0 ? tax.totalTax / severance * 100 : 0;

    // 화면 표시
    txt('rSeverance', won(severance));
    txt('rSeverance2', won(severance));
    txt('rNetHero', won(net));
    txt('rTaxHero', won(tax.totalTax));
    txt('rServicePeriod', serviceLabel(hire, last) + ' (' + fmtDate(retirement) + ' 퇴직)');
    txt('rServiceDays', serviceDays.toLocaleString('ko-KR') + '일');
    txt('rAvgPeriod', periodLabel(pStart, pEnd));
    txt('rAvgDays', pDays + '일');
    txt('rWageTotal', won(wageTotal));
    txt('rBonusAdd', won(bonusAdd));
    txt('rLeaveAdd', won(leaveAdd));
    txt('rAvgDaily', wonExact(avgDaily) + (avgDailyRaw > 0 ? ' (' + pDays + '일 기준)' : ''));
    txt('rOrdDaily', dailyOrdinary > 0 ? wonExact(dailyOrdinary) : '미입력');
    txt('rAppliedDaily', wonExact(appliedDaily));
    txt('rTaxYears', taxYears + '년');
    txt('rDeductYears', won(tax.serviceDeduction));
    txt('rConverted', won(tax.converted));
    txt('rConvertedDed', won(tax.convertedDeduction));
    txt('rTaxBase', won(tax.taxBase));
    txt('rIncomeTax', won(tax.incomeTax));
    txt('rLocalTax', won(tax.localTax));
    txt('rTotalTax', won(tax.totalTax));
    txt('rNet', won(net));

    // 세금 계산 단계 표
    var rows = [
      ['1. 퇴직급여(퇴직금)', won(severance), '세전 퇴직금'],
      ['2. 근속연수공제', '−' + won(tax.serviceDeduction), '근속 ' + taxYears + '년 · 공제표 기준 ' + won(tax.serviceDeductionFull)],
      ['3. 환산급여', won(tax.converted), '(퇴직금 − 근속연수공제) × 12 ÷ ' + taxYears + '년'],
      ['4. 환산급여공제', '−' + won(tax.convertedDeduction), '환산급여 구간별 공제'],
      ['5. 과세표준', won(tax.taxBase), '환산급여 − 환산급여공제'],
      ['6. 환산산출세액', won(tax.convertedTax), '과세표준 × ' + tax.ratePct + '% − 누진공제 ' + won(tax.progressiveDeduct)],
      ['7. 퇴직소득세', won(tax.incomeTax), '환산산출세액 ÷ 12 × ' + taxYears + '년 (10원 미만 절사)'],
      ['8. 지방소득세', won(tax.localTax), '퇴직소득세의 10% (10원 미만 절사)']
    ];
    var tb = el('taxBody');
    if (tb) {
      tb.innerHTML = rows.map(function (r) {
        return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>';
      }).join('');
    }

    // 배지·톤·안내
    var hero = el('rHero');
    var notes = [];
    if (!meetsHours) {
      if (hero) hero.classList.add('warn');
      setBadge('지급 대상 아님', 'bad');
      notes.push('<b>4주 평균 주 소정근로시간이 15시간 미만</b>이면 퇴직금 지급 대상이 아닙니다(근로자퇴직급여보장법 제4조).');
    } else if (!meetsOneYear) {
      if (hero) hero.classList.add('warn');
      setBadge('지급 대상 아님', 'bad');
      notes.push('<b>계속근로기간이 1년 미만</b>이면 퇴직금 지급 대상이 아닙니다. 입사일부터 1년이 되는 날의 전일까지 근무해야 합니다.');
    } else if (threeMonthPay <= 0) {
      if (hero) hero.classList.add('warn');
      setBadge('임금 입력', 'warn');
      notes.push('<b>최근 3개월 임금 총액</b>을 입력하면 퇴직금과 퇴직소득세를 계산합니다.');
    } else {
      setBadge(useOrdinary ? '통상임금 적용' : '계산 완료', useOrdinary ? 'warn' : 'ok');
      notes.push('평균임금 ' + wonExact(appliedDaily) + ' × 30일 × ' + serviceDays.toLocaleString('ko-KR') + '일 ÷ 365 = <b>' + won(severance) + '</b>');
      if (useOrdinary) {
        notes.push('1일 평균임금(' + wonExact(avgDaily) + ')이 1일 통상임금(' + wonExact(dailyOrdinary) + ')보다 적어 <b>통상임금을 기준</b>으로 계산했습니다(근로기준법 제2조 제2항).');
      }
      if (excluded) {
        notes.push('<b>평균임금 산정 제외기간</b>(수습 3개월 이내, 휴업, 출산전후휴가, 업무상 재해 요양, 육아휴직, 쟁의행위, 병역, 승인 휴직 등)이 있으면 그 기간과 지급 임금을 빼고 다시 계산해야 합니다. 이 결과는 제외기간을 반영하지 않은 추정치입니다.');
      }
      if (tax.totalTax === 0) {
        notes.push('근속연수공제·환산급여공제로 과세표준이 0원이 되어 <b>퇴직소득세가 없습니다.</b>');
      }
      notes.push('세후 실수령액은 <b>' + won(net) + '</b> (실효세율 ' + pct(effRate) + '). 퇴직금을 IRP로 이전하면 세금을 바로 떼지 않고 과세를 미룰 수 있습니다.');
      notes.push('퇴직금은 퇴직일부터 <b>14일 이내</b> 지급하는 것이 원칙입니다(근로자퇴직급여보장법 제9조).');
    }
    var noteEl = el('rNote');
    if (noteEl) noteEl.innerHTML = notes.join('<br>');

    // 복사용 요약 저장
    window.__severanceSummary = [
      '퇴직금 계산 결과 (AutoRich)',
      '입사일: ' + fmtDate(hire) + ' / 마지막 근무일: ' + fmtDate(last) + ' (퇴직일 ' + fmtDate(retirement) + ')',
      '계속근로: ' + serviceDays.toLocaleString('ko-KR') + '일 (' + serviceLabel(hire, last) + ')',
      '평균임금 산정기간: ' + periodLabel(pStart, pEnd) + ' (' + pDays + '일)',
      '3개월 임금총액: ' + won(wageTotal) + ' (상여 안분 ' + won(bonusAdd) + ', 연차수당 안분 ' + won(leaveAdd) + ')',
      '1일 평균임금: ' + wonExact(avgDaily) + ' / 1일 통상임금: ' + (dailyOrdinary > 0 ? wonExact(dailyOrdinary) : '미입력') + ' / 적용: ' + wonExact(appliedDaily),
      '세전 퇴직금: ' + won(severance),
      '근속연수(세법): ' + taxYears + '년 / 근속연수공제: ' + won(tax.serviceDeduction) + ' / 환산급여: ' + won(tax.converted) + ' / 환산급여공제: ' + won(tax.convertedDeduction),
      '과세표준: ' + won(tax.taxBase) + ' / 퇴직소득세: ' + won(tax.incomeTax) + ' / 지방소득세: ' + won(tax.localTax),
      '총 세금: ' + won(tax.totalTax) + ' / 세후 실수령액: ' + won(net)
    ].join('\n');
  }

  function bindEvents() {
    ['hireDate','lastWorkDate','weeklyHours','threeMonthPay','annualBonus','annualLeavePay','monthlyOrdinary','excludedPeriod'].forEach(function (id) {
      var e = el(id);
      if (!e) return;
      e.addEventListener('input', calcAll);
      e.addEventListener('change', calcAll);
    });

    var presets = el('payPresets');
    if (presets) {
      presets.addEventListener('click', function (ev) {
        var b = ev.target.closest('button[data-monthly]');
        if (!b) return;
        var monthly = Number(b.getAttribute('data-monthly'));
        var inp = el('threeMonthPay');
        if (inp && isFinite(monthly)) {
          inp.value = String(monthly * 3);
          calcAll();
        }
      });
    }

    var copyBtn = el('copyResult');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var text = window.__severanceSummary || '';
        if (AR && AR.copy) AR.copy(text, copyBtn);
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindEvents();
    calcAll();
  });
})();
