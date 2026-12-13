/* 오픈마켓 마진·수수료 계산기 */
(function () {
  'use strict';
  var AR = window.AR;

  function calc() {
    var price = AR.val('price');
    var cost = AR.val('cost');
    var shipIn = AR.val('shipIn');
    var shipOut = AR.val('shipOut');
    var feeRate = AR.val('fee') / 100;
    var ad = AR.val('ad');
    var etc = AR.val('etc');
    var qty = AR.val('qty');
    var vatEl = AR.el('vat');
    var vat = vatEl ? vatEl.value : 'include';

    var paid = price + shipIn;                       // 고객이 실제 결제한 금액
    if (vat === 'exclude') paid = (price + shipIn) * 1.1;
    var k = vat === 'none' ? 1 : 1.1;                // 부가세 포함이면 공급가액 환산
    var netRevenue = (price + shipIn) / k;           // 내 매출(공급가액)
    var vatOut = vat === 'none' ? 0 : (price + shipIn) - netRevenue;
    var purchaseNet = vat === 'none' ? cost : cost / k;       // 매입세액 공제 반영
    var fee = (price + shipIn) * feeRate;
    var fixedCost = purchaseNet + shipOut + ad + etc;
    var profit = netRevenue - fee - fixedCost;
    var margin = netRevenue > 0 ? (profit / netRevenue) * 100 : 0;
    var marginPaid = paid > 0 ? (profit / paid) * 100 : 0;

    // 손익분기 판매가
    var denom = 1 / k - feeRate;
    var bepTotal = denom > 0.0001 ? fixedCost / denom : NaN;
    var bep = bepTotal - shipIn;

    AR.txt('rPaid', AR.won(paid));
    AR.txt('rNet', AR.won(netRevenue));
    AR.txt('rVat', AR.won(vatOut));
    AR.txt('rFee', AR.won(fee));
    AR.txt('rCost', AR.won(purchaseNet));
    AR.txt('rShip', AR.won(shipOut));
    AR.txt('rAd', AR.won(ad + etc));
    AR.txt('rProfit', AR.won(profit));
    AR.txt('rProfit2', AR.won(profit));

    var card = AR.el('rProfitCard');
    if (card) {
      card.classList.remove('bad', 'warn');
      if (profit < 0) card.classList.add('bad');
      else if (margin < 10) card.classList.add('warn');
    }
    AR.txt('rMargin', AR.pct(margin));
    AR.txt('rMarginPaid', AR.pct(marginPaid));

    var badge = AR.el('rJudge');
    if (badge) {
      badge.className = 'badge ' + (profit < 0 ? 'bad' : margin < 10 ? 'warn' : 'ok');
      badge.textContent = profit < 0 ? '손해' : margin < 10 ? '마진 낮음' : '수익 발생';
    }

    AR.txt('rBep', isFinite(bep) && bep > 0 ? AR.won(bep) : '계산 불가');
    if (!isFinite(bep) || bep <= 0) {
      AR.txt('rBepHint', '수수료율이 너무 높아 판매가를 올려도 손익분기점이 없습니다. 요율을 확인하세요.');
    } else {
      AR.txt('rBepHint', '이 가격 아래로 팔면 손해입니다.');
    }

    [10, 20, 30].forEach(function (m) {
      var d = 1 - m / 100 - feeRate * k;
      var t = d > 0.0001 ? (fixedCost * k) / d : NaN;
      AR.txt('rP' + m, isFinite(t) && t - shipIn > 0 ? AR.won(t - shipIn) : '불가');
    });

    AR.txt('rMonth', qty > 0 ? AR.won(profit * qty) : '—');
    AR.txt('rQty', AR.num(qty) + '건');
    AR.txt('rYear', qty > 0 ? AR.won(profit * qty * 12) : '—');
  }

  function preset(rate, btn) {
    var el = AR.el('fee');
    if (el) el.value = String(rate);
    var seg = AR.el('feePresets');
    if (seg) {
      [].forEach.call(seg.querySelectorAll('button'), function (b) { b.classList.remove('on'); });
    }
    if (btn) btn.classList.add('on');
    calc();
  }

  document.addEventListener('DOMContentLoaded', function () {
    var ids = ['price', 'cost', 'shipIn', 'shipOut', 'fee', 'ad', 'etc', 'vat', 'qty'];
    AR.bind(ids, calc);
    var seg = AR.el('feePresets');
    if (seg) {
      seg.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        preset(b.getAttribute('data-rate'), b);
      });
    }
    var copyBtn = AR.el('copyResult');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var lines = [
          'AutoRich 마진 계산 결과',
          '판매가: ' + AR.txt('rPaid', '') ,
          '공급가액: ' + (AR.el('rNet') ? AR.el('rNet').textContent : ''),
          '마켓 수수료: ' + (AR.el('rFee') ? AR.el('rFee').textContent : ''),
          '순수익: ' + (AR.el('rProfit') ? AR.el('rProfit').textContent : ''),
          '마진율: ' + (AR.el('rMargin') ? AR.el('rMargin').textContent : ''),
          '손익분기 판매가: ' + (AR.el('rBep') ? AR.el('rBep').textContent : '')
        ];
        AR.copy(lines.join('\n'), copyBtn);
      });
    }
    calc();
  });
})();
