/* 2026~2027 육아휴직 급여 계산기 — 고용보험법 시행령 제95조·제95조의3 (2025.1.1. 이후 육아휴직 개시 기준) */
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

  var FLOOR = 700000;
  var BOTH_CAPS = [2500000, 2500000, 3000000, 3500000, 4000000, 4500000];
  var TYPE_LABEL = {
    normal: '일반 육아휴직',
    both: '부모함께육아휴직제 (구 6+6)',
    single: '한부모 근로자'
  };

  // 한 달 급여 계산: {rate, cap, amount, capped, floored}
  function monthPay(type, month, wage) {
    var rate, cap;
    if (type === 'both' && month <= 6) {
      rate = 1;
      cap = BOTH_CAPS[month - 1];
    } else if (type === 'single' && month <= 3) {
      rate = 1;
      cap = 3000000;
    } else if (type === 'single' && month <= 6) {
      rate = 1;
      cap = 2000000;
    } else if (type === 'normal' && month <= 3) {
      rate = 1;
      cap = 2500000;
    } else if (month <= 6) {
      rate = 1;
      cap = 2000000;
    } else {
      rate = 0.8;
      cap = 1600000;
    }
    var calc = wage * rate;
    var capped = calc > cap;
    var beforeFloor = capped ? cap : calc;
    var floored = beforeFloor < FLOOR;
    var amount = Math.floor(floored ? FLOOR : beforeFloor);
    return { rate: rate, cap: cap, amount: amount, capped: capped, floored: floored };
  }

  function calcSchedule(type, months, wage) {
    var rows = [];
    var total = 0;
    for (var m = 1; m <= months; m++) {
      var p = monthPay(type, m, wage);
      rows.push({ month: m, rate: p.rate, cap: p.cap, amount: p.amount, capped: p.capped, floored: p.floored });
      total += p.amount;
    }
    return { rows: rows, total: total };
  }

  function calcAll() {
    var wage = Math.max(0, val('monthlyWage', 0));
    var months = Math.min(18, Math.max(1, Math.floor(val('leaveMonths', 12))));
    var typeEl = el('leaveType');
    var requestedType = typeEl ? typeEl.value : 'normal';
    var bothReq = !!(el('bothReq') && el('bothReq').checked);
    var insured180 = !!(el('insured180') && el('insured180').checked);

    var effectiveType = requestedType;
    var warnBoth = false;
    if (requestedType === 'both' && !bothReq) {
      effectiveType = 'normal';
      warnBoth = true;
    }

    var valid = wage > 0;
    var sched = calcSchedule(effectiveType, months, wage);
    var normalSched = calcSchedule('normal', months, wage);

    var sum13 = 0, sum46 = 0, sum7 = 0;
    sched.rows.forEach(function (r) {
      if (r.month <= 3) sum13 += r.amount;
      else if (r.month <= 6) sum46 += r.amount;
      else sum7 += r.amount;
    });

    var m13 = sched.rows[0] ? sched.rows[0].amount : 0;
    var m46 = sched.rows[3] ? sched.rows[3].amount : (sched.rows[2] ? sched.rows[2].amount : 0);
    var m7 = sched.rows[6] ? sched.rows[6].amount : null;

    var anyCapped = sched.rows.some(function (r) { return r.capped; });
    var anyFloored = sched.rows.some(function (r) { return r.floored; });
    var bothDiff = requestedType === 'both' && effectiveType === 'both' ? sched.total - normalSched.total : null;

    var hero = el('rHero');
    if (hero) hero.classList.remove('bad', 'warn');
    var badge = el('rBadge');

    if (!valid) {
      txt('rTotal', '—');
      txt('rAvg', '—');
      txt('rTypeLabel', TYPE_LABEL[effectiveType]);
      txt('rBadge', '입력 필요');
      if (hero) hero.classList.add('warn');
      ['rWage', 'rType2', 'rM13', 'rM46', 'rM7', 'rTotal2', 'rSum13', 'rSum46', 'rSum7', 'rBothDiff'].forEach(function (id) { txt(id, '—'); });
      var tb0 = el('monthBody');
      if (tb0) tb0.innerHTML = '<tr><td colspan="4">월 통상임금을 입력하면 월별 급여를 보여줍니다.</td></tr>';
    } else {
      txt('rTotal', won(sched.total));
      txt('rAvg', won(Math.round(sched.total / months)));
      txt('rTypeLabel', TYPE_LABEL[effectiveType]);
      txt('rBadge', anyCapped ? '상한 적용' : anyFloored ? '하한 70만 원 적용' : '통상임금 기준');
      txt('rWage', won(wage));
      txt('rType2', TYPE_LABEL[effectiveType]);
      txt('rM13', won(m13) + (sched.rows[0] && sched.rows[0].capped ? ' (상한)' : ''));
      txt('rM46', months >= 4 ? won(m46) + (sched.rows[3] && sched.rows[3].capped ? ' (상한)' : '') : '—');
      txt('rM7', months >= 7 ? won(m7) + (sched.rows[6] && sched.rows[6].capped ? ' (상한)' : '') : '—');
      txt('rTotal2', won(sched.total));
      txt('rSum13', won(sum13));
      txt('rSum46', months >= 4 ? won(sum46) : '—');
      txt('rSum7', months >= 7 ? won(sum7) : '—');
      if (bothDiff === null) txt('rBothDiff', '—');
      else txt('rBothDiff', (bothDiff > 0 ? '+' : '') + won(bothDiff));

      // 월별 표
      var tb = el('monthBody');
      if (tb) {
        var html = [];
        sched.rows.forEach(function (r) {
          var cls = r.capped ? ' class="cap"' : (r.floored ? ' class="floor"' : '');
          var tag = r.capped ? '상한' : (r.floored ? '하한' : '');
          html.push('<tr' + cls + '><td>' + r.month + '개월</td><td>' + Math.round(r.rate * 100) + '%' + (tag === '하한' ? ' (하한)' : '') + '</td><td>' + won(r.cap) + '</td><td><b>' + won(r.amount) + '</b>' + (tag === '상한' ? ' (상한)' : '') + '</td></tr>');
        });
        tb.innerHTML = html.join('');
      }
    }

    var noteEl = el('rNote');
    if (noteEl) {
      if (!valid) {
        noteEl.className = 'note cl-calc-note warn';
        noteEl.textContent = '월 통상임금을 입력하면 육아휴직 급여를 계산합니다.';
      } else {
        var warns = [];
        var infos = [];
        if (!insured180) warns.push('휴직 시작일 이전 고용보험 피보험단위기간이 180일 이상이어야 육아휴직 급여를 받을 수 있습니다.');
        if (warnBoth) warns.push('부모함께육아휴직제 요건(자녀 생후 18개월 이내 휴직 시작 + 배우자도 육아휴직 사용)을 충족하지 않으면 일반 육아휴직 상한이 적용됩니다.');
        if (requestedType === 'both' && effectiveType === 'both') infos.push('부모함께육아휴직제는 두 분의 휴직 기간이 겹치는 공통 사용 기간을 기준으로 합니다. 이 결과는 첫 6개월이 겹친다고 가정한 금액입니다.');
        if (months > 12) warns.push('12개월을 넘는 육아휴직은 같은 자녀에 대해 부모가 모두 3개월 이상 사용하거나 한부모·중증장애 아동 부모인 경우에만 가능합니다(최대 18개월).');
        if (anyFloored) infos.push('월 하한 70만 원이 적용되었습니다.');

        var head = '<b>' + TYPE_LABEL[effectiveType] + ' 적용:</b> ' + months + '개월 기준 총 ' + won(sched.total) +
          '이며, 2025년 1월 1일 이후 육아휴직부터 사후지급금이 폐지되어 매월 전액 지급됩니다. 실제 지급액은 관할 고용센터 심사와 통상임금 산정에 따라 달라질 수 있습니다.';
        if (warns.length) {
          noteEl.className = 'note cl-calc-note warn';
          noteEl.innerHTML = head + '<br><br><b>확인 필요:</b><ul style="margin:6px 0 0;padding-left:1.15em">' +
            warns.map(function (w) { return '<li>' + w + '</li>'; }).join('') + '</ul>' +
            (infos.length ? '<ul style="margin:6px 0 0;padding-left:1.15em">' + infos.map(function (w) { return '<li>' + w + '</li>'; }).join('') + '</ul>' : '');
        } else {
          noteEl.className = 'note cl-calc-note';
          noteEl.innerHTML = head + (infos.length ? '<br><br>' + infos.join(' ') : '');
        }
      }
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    var ids = ['monthlyWage', 'leaveMonths', 'leaveType', 'bothReq', 'insured180'];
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
        var amount = Number(btn.getAttribute('data-wage')) || 0;
        if (!amount) return;
        var wEl = el('monthlyWage');
        if (wEl) wEl.value = String(amount);
        Array.prototype.forEach.call(presets, function (b) { b.classList.remove('on'); });
        btn.classList.add('on');
        calcAll();
      });
    });

    var copyBtn = el('copyResult');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var lines = [
          'AutoRich 육아휴직 급여 계산 (2026~2027)',
          '월 통상임금: ' + txtVal('rWage'),
          '적용 제도: ' + txtVal('rType2'),
          '1~3개월 월 급여: ' + txtVal('rM13'),
          '4~6개월 월 급여: ' + txtVal('rM46'),
          '7개월 이후 월 급여: ' + txtVal('rM7'),
          '총 예상 수령액(비과세): ' + txtVal('rTotal'),
          '월 평균: ' + txtVal('rAvg'),
          '사후지급금 없음(매월 전액 지급)'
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
