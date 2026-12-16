/* 마켓 정산금·운전자본 계산기 */
(function () {
  'use strict';
  var AR = window.AR;

  function calc() {
    var qty = AR.val('qty');
    var price = AR.val('price');
    var feeRate = AR.val('fee') / 100;
    var cost = AR.val('cost');
    var ship = AR.val('ship');
    var pack = AR.val('pack');
    var ad = AR.val('ad');
    var fixed = AR.val('fixed');
    var days = AR.val('days');
    var cash = AR.val('cash');
    var vatEl = AR.el('vatMode');
    var general = !vatEl || vatEl.value !== 'none';

    var revenue = qty * price;
    var feeU = price * feeRate;
    var netU = price - feeU;                       // 건당 정산금
    var settle = revenue - revenue * feeRate;      // 월 정산금
    var cashOutU = cost + ship + pack;             // 건당 현금지출
    var cashOut = cashOutU * qty;
    var vatU = general ? (netU - cost) / 11 : 0;   // 건당 부가세 예수금(매출 부가세 - 매입 부가세)
    if (vatU < 0) vatU = 0;
    var vatTotal = vatU * qty;
    var profitU = netU - cashOutU - vatU;
    var profit = profitU * qty - ad - fixed;
    var marginPaid = revenue > 0 ? (profit / revenue) * 100 : 0;

    var daily = cashOut / 30;
    var working = daily * days;                                  // 필요 운전자본
    var capacity = cashOutU > 0 && days > 0 ? cash / (cashOutU * days / 30) : NaN; // 감당 가능한 월 건수
    var bepQty = profitU > 0 ? (ad + fixed) / profitU : NaN;
    var bepSales = isFinite(bepQty) ? bepQty * price : NaN;

    AR.txt('rRevenue', AR.won(revenue));
    AR.txt('rFee', '−' + AR.won(revenue * feeRate));
    AR.txt('rSettle', AR.won(settle));
    AR.txt('rCashOut', '−' + AR.won(cashOut));
    AR.txt('rVat', vatTotal > 0 ? '−' + AR.won(vatTotal) : '해당 없음');
    AR.txt('rFixed', '−' + AR.won(ad + fixed));
    AR.txt('rProfit', AR.won(profit));
    AR.txt('rProfitHero', AR.won(profit));
    AR.txt('rUnit', AR.won(profitU));
    AR.txt('rMonthSub', AR.num(qty) + '건 × ' + AR.won(price) + ' · 마진율 ' + AR.pct(marginPaid));
    AR.txt('rWorking', AR.won(working));
    AR.txt('rDaily', AR.won(daily));
    AR.txt('rCapacity', isFinite(capacity) && capacity > 0
      ? '월 약 ' + AR.num(Math.floor(capacity)) + '건'
      : (days === 0 ? '제한 없음(즉시 정산)' : '계산 불가'));
    AR.txt('rBepQty', isFinite(bepQty) && bepQty > 0 ? '월 약 ' + AR.num(Math.ceil(bepQty)) + '건' : '건당 적자');
    AR.txt('rBepSales', isFinite(bepSales) && bepSales > 0 ? AR.won(bepSales) : '—');

    var hero = AR.el('rHero');
    if (hero) {
      hero.classList.remove('bad', 'warn');
      if (profit < 0) hero.classList.add('bad');
      else if (isFinite(bepQty) && qty < bepQty) hero.classList.add('warn');
    }
    var badge = AR.el('rJudge');
    if (badge) {
      if (profit < 0) { badge.className = 'badge bad'; badge.textContent = '적자'; }
      else if (isFinite(bepQty) && qty < bepQty) { badge.className = 'badge warn'; badge.textContent = '손익분기 미달'; }
      else { badge.className = 'badge ok'; badge.textContent = '흑자'; }
    }

    var note = AR.el('rNote');
    if (note) {
      if (isFinite(bepQty) && bepQty > qty) {
        note.innerHTML = '현재 ' + AR.num(qty) + '건은 손익분기(' + AR.num(Math.ceil(bepQty)) + '건)에 못 미칩니다. 광고를 늘리기 전에 <b>가격·원가·고정비</b> 중 하나를 먼저 조정하세요.';
      } else if (isFinite(capacity) && capacity > 0 && qty > capacity) {
        note.innerHTML = '보유 현금 ' + AR.won(cash) + '으로는 월 <b>' + AR.num(Math.floor(capacity)) + '건</b>까지만 감당할 수 있습니다. 정산 지연을 줄이거나 매입 조건을 늘리지 않으면 재고가 막힙니다.';
      } else if (days >= 30) {
        note.innerHTML = '정산까지 <b>' + AR.num(days) + '일</b> 걸려 <b>' + AR.won(working) + '</b>이 묶여 있습니다. 빠른정산이나 주정산으로 옮기면 같은 현금으로 더 많이 돌릴 수 있습니다.';
      } else {
        note.innerHTML = '운전자본은 매입·배송·포장처럼 판매할 때마다 바로 나가는 돈만 계산합니다. 광고비·고정비는 매달 나가므로 별도로 잡아 두세요.';
      }
    }
  }

  function bindPresets() {
    var feeSeg = AR.el('feePresets');
    if (feeSeg) {
      feeSeg.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        var input = AR.el('fee');
        if (input) input.value = b.getAttribute('data-rate');
        [].forEach.call(feeSeg.querySelectorAll('button'), function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        calc();
      });
    }
    var daySeg = AR.el('dayPresets');
    if (daySeg) {
      daySeg.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        var input = AR.el('days');
        if (input) input.value = b.getAttribute('data-days');
        [].forEach.call(daySeg.querySelectorAll('button'), function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        calc();
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    AR.bind(['qty', 'price', 'fee', 'cost', 'ship', 'pack', 'ad', 'fixed', 'days', 'cash', 'vatMode'], calc);
    bindPresets();

    var copyBtn = AR.el('copyResult');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var g = function (id) { var el = AR.el(id); return el ? el.textContent : ''; };
        var lines = [
          'AutoRich 정산금·운전자본 계산',
          '월 매출: ' + g('rRevenue'),
          '월 정산금: ' + g('rSettle'),
          '월 순이익: ' + g('rProfit'),
          '건당 순이익: ' + g('rUnit'),
          '필요 운전자본: ' + g('rWorking'),
          '감당 가능한 판매량: ' + g('rCapacity'),
          '손익분기 판매 건수: ' + g('rBepQty')
        ];
        AR.copy(lines.join('\n'), copyBtn);
      });
    }
    calc();
  });
})();
