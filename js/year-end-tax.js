/* 2026년 귀속 연말정산 환급액 · 신용카드 등 소득공제 미리보기 계산기 */
(function () {
  'use strict';
  var AR = window.AR;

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

  // 종합소득세 기본세율 (2026년 귀속, 누진공제 포함)
  var BRACKETS = [
    { limit: 14000000, rate: 0.06, deduct: 0 },
    { limit: 50000000, rate: 0.15, deduct: 1260000 },
    { limit: 88000000, rate: 0.24, deduct: 5760000 },
    { limit: 150000000, rate: 0.35, deduct: 15440000 },
    { limit: 300000000, rate: 0.38, deduct: 19940000 },
    { limit: 500000000, rate: 0.40, deduct: 25940000 },
    { limit: 1000000000, rate: 0.42, deduct: 35940000 },
    { limit: Infinity, rate: 0.45, deduct: 65940000 }
  ];

  function calcTax(base) {
    if (!(base > 0)) return 0;
    for (var i = 0; i < BRACKETS.length; i++) {
      if (base <= BRACKETS[i].limit) {
        return Math.max(0, base * BRACKETS[i].rate - BRACKETS[i].deduct);
      }
    }
    return 0;
  }

  function earnDeduction(g) {
    if (!(g > 0)) return 0;
    var d;
    if (g <= 5000000) d = g * 0.7;
    else if (g <= 15000000) d = 3500000 + (g - 5000000) * 0.4;
    else if (g <= 45000000) d = 7500000 + (g - 15000000) * 0.15;
    else if (g <= 100000000) d = 12000000 + (g - 45000000) * 0.05;
    else d = 14750000 + (g - 100000000) * 0.02;
    return Math.min(d, 20000000);
  }

  function workTaxCredit(tax, g) {
    if (!(tax > 0)) return 0;
    var raw = tax <= 1300000 ? tax * 0.55 : 715000 + (tax - 1300000) * 0.3;
    var cap;
    if (g <= 33000000) cap = 740000;
    else if (g <= 70000000) cap = Math.max(660000, 740000 - (g - 33000000) * 0.008);
    else if (g <= 120000000) cap = Math.max(500000, 660000 - (g - 70000000) * 0.5);
    else cap = Math.max(200000, 500000 - (g - 120000000) * 0.5);
    return Math.min(raw, cap, tax);
  }

  function childTaxCredit(n) {
    if (n <= 0) return 0;
    if (n === 1) return 250000;
    if (n === 2) return 550000;
    return 550000 + (n - 2) * 400000;
  }

  // 신용카드 등 사용금액 소득공제 (조세특례제한법 제126조의2, 2026년 귀속)
  function cardDeduction(g, children, credit, check, market, transit, culture) {
    var gLe70 = g <= 70000000;
    var capBase, capAdd;
    if (gLe70) {
      capBase = children >= 2 ? 4000000 : (children === 1 ? 3500000 : 3000000);
      capAdd = 3000000;
    } else {
      capBase = children >= 2 ? 3000000 : (children === 1 ? 2750000 : 2500000);
      capAdd = 2000000;
    }

    // 총급여 7,000만 원 초과 시 문화체육 우대(30%)는 적용되지 않고 신용카드 사용분으로 합산
    var cultureUsage = gLe70 ? culture : 0;
    var creditUsage = credit + (gLe70 ? 0 : culture);
    var checkUsage = check;

    var total = creditUsage + checkUsage + market + transit + cultureUsage;
    var threshold = g * 0.25;

    var out = {
      threshold: threshold,
      total: total,
      raw: 0,
      capBase: capBase,
      capAdd: capAdd,
      basePart: 0,
      addPart: 0,
      totalDed: 0,
      eligible: false,
      addEligible: 0,
      cultureEligible: gLe70
    };
    if (!(g > 0) || total <= threshold) return out;

    var A = market * 0.40;
    var B = transit * 0.40;
    var C = cultureUsage * 0.30;
    var D = checkUsage * 0.30;
    var E = creditUsage * 0.15;

    // 최저사용금액(25%)에 해당하는 부분은 낮은 공제율부터 차감 (제126조의2 제2항 제6호)
    var F;
    if (threshold <= creditUsage) {
      F = threshold * 0.15;
    } else if (threshold <= creditUsage + checkUsage + cultureUsage) {
      F = creditUsage * 0.15 + (threshold - creditUsage) * 0.30;
    } else {
      F = creditUsage * 0.15 + (checkUsage + cultureUsage) * 0.30 +
        (threshold - creditUsage - checkUsage - cultureUsage) * 0.40;
    }

    var raw = A + B + C + D + E - F;
    if (raw < 0) raw = 0;

    var basePart = Math.min(raw, capBase);
    var extra = Math.max(0, raw - capBase);
    var addEligible = A + B + C; // 전통시장·대중교통(+총급여 7,000만 원 이하 문화체육)
    var addPart = Math.min(extra, capAdd, addEligible);

    out.raw = raw;
    out.basePart = basePart;
    out.addPart = addPart;
    out.totalDed = basePart + addPart;
    out.eligible = true;
    out.addEligible = addEligible;
    return out;
  }

  // 근로소득 간이세액표의 "특별소득공제 및 특별세액공제 중 일부" 근사 공제액
  function tableSpecialPart(g, family) {
    if (!(g > 0)) return 0;
    if (family <= 1) {
      if (g <= 30000000) return 3100000 + g * 0.04;
      if (g <= 45000000) return 3100000 + g * 0.04 - (g - 30000000) * 0.05;
      if (g <= 70000000) return 3100000 + g * 0.015;
      return 3100000 + g * 0.005;
    }
    if (family === 2) {
      if (g <= 30000000) return 3600000 + g * 0.04;
      if (g <= 45000000) return 3600000 + g * 0.04 - (g - 30000000) * 0.05;
      if (g <= 70000000) return 3600000 + g * 0.02;
      return 3600000 + g * 0.01;
    }
    var extra = g > 40000000 ? (g - 40000000) * 0.04 : 0;
    if (g <= 30000000) return 5000000 + g * 0.07;
    if (g <= 45000000) return 5000000 + g * 0.07 - (g - 30000000) * 0.05 + extra;
    if (g <= 70000000) return 5000000 + g * 0.05;
    return 5000000 + g * 0.03;
  }

  function estimateWithholding(g, family, children) {
    if (!(g > 0)) return 0;
    var special = tableSpecialPart(g, family);
    var pension = g * 0.045; // 국민연금 근로자 부담 4.5% 간이 반영
    var taxable = Math.max(0, g - earnDeduction(g) - 1500000 * family - special - pension);
    var tax = calcTax(taxable);
    var credit = workTaxCredit(tax, g);
    var child = childTaxCredit(children);
    return Math.max(0, Math.round(tax) - credit - child);
  }

  var state = null;

  function calcAll() {
    var g = Math.max(0, val('grossSalary', 0));
    var dep = Math.max(1, Math.floor(val('dependents', 1)));
    var senior = Math.max(0, Math.floor(val('senior70', 0)));
    var disabled = Math.max(0, Math.floor(val('disabled', 0)));
    var singleParent = !!(el('singleParent') && el('singleParent').checked);
    var femaleHead = !!(el('femaleHead') && el('femaleHead').checked);
    var children = Math.max(0, Math.floor(val('children', 0)));
    var birthEl = el('birthCredit');
    var birth = birthEl ? birthEl.value : 'none';
    var marriage = !!(el('marriage') && el('marriage').checked);

    var credit = Math.max(0, val('cardCredit', 0));
    var check = Math.max(0, val('cardCheck', 0));
    var market = Math.max(0, val('cardMarket', 0));
    var transit = Math.max(0, val('cardTransit', 0));
    var culture = Math.max(0, val('cardCulture', 0));

    var pensionSavings = Math.max(0, val('pensionSavings', 0));
    var irp = Math.max(0, val('irp', 0));
    var medGen = Math.max(0, val('medicalGeneral', 0));
    var medUnlim = Math.max(0, val('medicalUnlimited', 0));
    var edu = Math.max(0, val('education', 0));
    var donation = Math.max(0, val('donation', 0));
    var rent = Math.max(0, val('rent', 0));
    var insurance = Math.max(0, val('insurance', 0));

    // 1) 소득공제
    var earnDed = earnDeduction(g);

    var basicDed = 1500000 * dep;
    var seniorDed = 1000000 * senior;
    var disabledDed = 2000000 * disabled;
    var singleDed = singleParent ? 1000000 : 0;
    var femaleDed = (!singleParent && femaleHead) ? 500000 : 0;
    var personalDed = basicDed + seniorDed + disabledDed + singleDed + femaleDed;

    var card = cardDeduction(g, children, credit, check, market, transit, culture);

    var taxable = Math.max(0, g - earnDed - personalDed - card.totalDed);
    var taxAmount = Math.round(calcTax(taxable));

    // 2) 세액공제
    var workCredit = Math.round(workTaxCredit(taxAmount, g));

    var childBase = childTaxCredit(children);
    var birthAmt = birth === '1' ? 300000 : birth === '2' ? 500000 : birth === '3' ? 700000 : 0;
    var childCredit = childBase + birthAmt;

    var pensionEligible = Math.min(Math.min(pensionSavings, 6000000) + irp, 9000000);
    var pensionRate = g <= 55000000 ? 0.15 : 0.12;
    var pensionCredit = Math.floor(pensionEligible * pensionRate);

    var medCredit = 0, medGenDed = 0, medUnlimDed = 0;
    if (g > 0) {
      var th = g * 0.03;
      if (medGen >= th) {
        medGenDed = Math.min(medGen - th, 7000000);
        medUnlimDed = medUnlim;
      } else {
        medGenDed = 0;
        medUnlimDed = Math.max(0, medUnlim - (th - medGen));
      }
      medCredit = Math.floor((medGenDed + medUnlimDed) * 0.15);
    }
    var eduCredit = Math.floor(edu * 0.15);
    var donCredit = Math.floor(donation <= 10000000 ? donation * 0.15 : 10000000 * 0.15 + (donation - 10000000) * 0.30);
    var rentCredit = 0;
    if (g > 0 && g <= 80000000) {
      var rentBase = Math.min(rent, 10000000);
      rentCredit = Math.floor(rentBase * (g <= 55000000 ? 0.17 : 0.15));
    }
    var insCredit = Math.floor(Math.min(insurance, 1000000) * 0.12);
    var specialCredit = medCredit + eduCredit + donCredit + rentCredit + insCredit;

    var stdCredit = specialCredit < 130000 ? 130000 : 0;
    var marriageCredit = marriage ? 500000 : 0;

    var creditTotal = workCredit + childCredit + pensionCredit + specialCredit + stdCredit + marriageCredit;
    var appliedCredit = Math.min(creditTotal, taxAmount);
    var finalTax = Math.max(0, taxAmount - appliedCredit);

    // 3) 기납부세액
    var paidRaw = el('paidTax') ? String(el('paidTax').value).replace(/[^0-9]/g, '') : '';
    var paidIsManual = paidRaw !== '';
    var paid;
    if (paidIsManual) paid = Number(paidRaw);
    else paid = estimateWithholding(g, dep, children);

    var diff = paid - finalTax;
    var diffTotal = Math.round(diff * 1.1);

    // 4) 표시
    txt('rGross', won(g));
    txt('rEarnDed', won(Math.round(earnDed)));
    txt('rPersonal', won(personalDed));
    txt('rCardDed', won(card.totalDed));
    txt('rTaxBase', won(taxable));
    txt('rCalcTax', won(taxAmount));
    var minus = function (n) { return (taxAmount > 0 && n > 0) ? '-' + won(n) : won(0); };
    txt('rWorkCredit', minus(workCredit));
    txt('rChildCredit', minus(Math.min(childCredit, Math.max(0, taxAmount - workCredit))));
    txt('rPensionCredit', minus(pensionCredit));
    txt('rSpecialCredit', minus(specialCredit));
    txt('rStdCredit', minus(stdCredit));
    txt('rMarriageCredit', minus(marriageCredit));
    txt('rFinalTax', won(finalTax));
    txt('rFinalTax2', won(finalTax));
    txt('rPaid', won(paid));
    txt('rPaid2', won(paid));
    txt('rPaidTag', paidIsManual ? '(직접 입력)' : '(자동 추정)');
    txt('rPaidTag2', paidIsManual ? '(직접 입력)' : '(자동 추정)');

    var refundText;
    if (diffTotal > 0) refundText = won(diffTotal);
    else if (diffTotal < 0) refundText = '−' + won(Math.abs(diffTotal));
    else refundText = won(0);
    txt('rRefund', g > 0 ? refundText : '—');
    txt('rDiffTotal', g > 0 ? (diffTotal > 0 ? '+' : diffTotal < 0 ? '-' : '') + won(Math.abs(diffTotal)) : '—');

    var badge = el('rBadge');
    var hero = el('rHero');
    if (hero) hero.classList.remove('bad', 'warn');
    if (badge) {
      if (!(g > 0)) {
        badge.textContent = '입력 필요';
      } else if (diffTotal > 0) {
        badge.textContent = '환급 예상';
      } else if (diffTotal < 0) {
        badge.textContent = '추가 납부 예상';
        if (hero) hero.classList.add('warn');
      } else {
        badge.textContent = '차액 없음';
      }
    }

    // 신용카드 내역
    txt('rThreshold', won(Math.round(card.threshold)));
    txt('rCardTotalUse', won(card.total));
    txt('rCardRaw', won(Math.round(card.raw)));
    txt('rCardBaseCap', won(card.capBase));
    txt('rCardBasePart', won(Math.round(card.basePart)));
    txt('rCardAddCap', won(card.capAdd));
    txt('rCardAddPart', won(Math.round(card.addPart)));
    txt('rCardFinal', won(Math.round(card.totalDed)));

    var cardNote = el('rCardNote');
    if (cardNote) {
      if (!(g > 0)) {
        cardNote.className = 'note yt-calc-note warn';
        cardNote.textContent = '먼저 총급여를 입력하세요.';
      } else if (!card.eligible) {
        cardNote.className = 'note yt-calc-note warn';
        cardNote.textContent = '연간 사용액 합계(' + won(card.total) + ')이 최저사용금액(' + won(Math.round(card.threshold)) + ') 이하여서 신용카드 등 소득공제는 0원입니다. 최저사용금액을 넘으면 초과분부터 공제율이 적용됩니다.';
      } else {
        cardNote.className = 'note yt-calc-note';
        var parts = [];
        parts.push('<b>신용카드 등 소득공제 ' + won(Math.round(card.totalDed)) + ':</b> ');
        parts.push('최저사용금액 ' + won(Math.round(card.threshold)) + '을 초과한 사용액에 공제율을 적용한 뒤 ');
        parts.push('기본한도 ' + won(card.capBase) + ' 안에서 ' + won(Math.round(card.basePart)) + ', ');
        parts.push('한도 초과분은 추가한도 ' + won(card.capAdd) + ' 안에서 ' + won(Math.round(card.addPart)) + '을 공제했습니다.');
        if (!card.cultureEligible && culture > 0) {
          parts.push(' 총급여 7,000만 원 초과로 문화체육 30% 우대는 적용되지 않고 신용카드 15%로 합산했습니다.');
        }
        cardNote.innerHTML = parts.join('');
      }
    }

    var thresholdNote = el('cardThresholdNote');
    if (thresholdNote && g > 0) {
      thresholdNote.innerHTML = '<b>최저사용금액:</b> 총급여의 25% = <b>' + won(Math.round(g * 0.25)) + '</b>. 1년 동안 신용카드·체크카드·현금영수증·전통시장·대중교통·문화체육 사용액 합계가 이 금액을 넘어야 공제가 시작됩니다.';
    }

    var noteEl = el('rNote');
    if (noteEl) {
      if (!(g > 0)) {
        noteEl.className = 'note yt-calc-note warn';
        noteEl.textContent = '총급여를 입력하면 예상 환급액을 계산합니다.';
      } else {
        noteEl.className = 'note yt-calc-note';
        var msg = [];
        if (creditTotal > taxAmount) {
          msg.push('<b>세액공제 한도 안내:</b> 세액공제 합계(' + won(creditTotal) + ')가 산출세액(' + won(taxAmount) + ')보다 커서 산출세액까지만 반영했습니다. 남는 공제는 환급되지 않습니다.');
        } else {
          msg.push('<b>계산 결과:</b> 산출세액 ' + won(taxAmount) + '에서 세액공제 ' + won(appliedCredit) + '을 빼 결정세액은 ' + won(finalTax) + '입니다.');
        }
        if (paidIsManual) {
          msg.push(' 입력한 기납부세액 ' + won(paid) + '과 비교한 차액에 지방소득세 10%를 더했습니다.');
        } else {
          msg.push(' 기납부세액은 간이세액표 방식 근사 추정(' + won(paid) + ')입니다. 월급명세서의 소득세 합계를 넣으면 더 정확합니다.');
        }
        if (pensionSavings > 6000000 && irp === 0) {
          msg.push(' 연금저축은 연 600만 원까지만 세액공제되므로, 초과분은 IRP 납입으로 옮겨야 900만 원 한도를 채울 수 있습니다.');
        }
        if (rent > 0 && g > 80000000) {
          msg.push(' 총급여가 8,000만 원을 넘어 월세액 세액공제는 반영되지 않았습니다.');
        }
        noteEl.innerHTML = msg.join('');
      }
    }

    state = {
      g: g, finalTax: finalTax, paid: paid, paidIsManual: paidIsManual,
      card: card, diffTotal: diffTotal,
      personalDed: personalDed, earnDed: earnDed
    };
  }

  document.addEventListener('DOMContentLoaded', function () {
    var ids = [
      'grossSalary', 'dependents', 'children', 'senior70', 'disabled', 'birthCredit',
      'marriage', 'singleParent', 'femaleHead',
      'cardCredit', 'cardCheck', 'cardMarket', 'cardTransit', 'cardCulture',
      'pensionSavings', 'irp', 'medicalGeneral', 'medicalUnlimited', 'education',
      'donation', 'rent', 'insurance', 'paidTax'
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

    var presets = document.querySelectorAll('#salaryPresets button');
    Array.prototype.forEach.call(presets, function (btn) {
      btn.addEventListener('click', function () {
        var amount = Number(btn.getAttribute('data-salary')) || 0;
        if (!amount) return;
        var gEl = el('grossSalary');
        if (gEl) gEl.value = String(amount);
        Array.prototype.forEach.call(presets, function (b) { b.classList.remove('on'); });
        btn.classList.add('on');
        calcAll();
      });
    });

    var copyBtn = el('copyResult');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var lines = [
          'AutoRich 2026년 귀속 연말정산 미리보기',
          '총급여: ' + txtVal('rGross'),
          '근로소득공제: ' + txtVal('rEarnDed'),
          '인적공제: ' + txtVal('rPersonal'),
          '신용카드 등 소득공제: ' + txtVal('rCardDed'),
          '과세표준: ' + txtVal('rTaxBase'),
          '산출세액: ' + txtVal('rCalcTax'),
          '결정세액: ' + txtVal('rFinalTax'),
          '기납부세액(' + (state && state.paidIsManual ? '직접 입력' : '자동 추정') + '): ' + txtVal('rPaid'),
          '예상 환급액(지방소득세 포함): ' + txtVal('rRefund') + ' (' + (state ? (state.diffTotal > 0 ? '환급' : state.diffTotal < 0 ? '추가 납부' : '차액 없음') : '') + ')',
          '최저사용금액(총급여 25%): ' + txtVal('rThreshold')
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
