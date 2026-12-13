/* 해외 달러 플랫폼 실수령 계산기 */
(function () {
  'use strict';
  var AR = window.AR;

  var PLATFORMS = {
    etsy: { name: 'Etsy', feePct: 6.5, payPct: 3, payFixed: 0.25, extraPct: 0, payoutPct: 2, payoutFixed: 0 },
    gumroad: { name: 'Gumroad', feePct: 10, payPct: 0, payFixed: 0, extraPct: 0, payoutPct: 1, payoutFixed: 0 },
    kdp70: { name: 'Amazon KDP (70% 로열티)', feePct: 30, payPct: 0, payFixed: 0, extraPct: 0, payoutPct: 1.5, payoutFixed: 0 },
    kdp35: { name: 'Amazon KDP (35% 로열티)', feePct: 65, payPct: 0, payFixed: 0, extraPct: 0, payoutPct: 1.5, payoutFixed: 0 },
    payhip: { name: 'Payhip', feePct: 5, payPct: 2.9, payFixed: 0.3, extraPct: 0, payoutPct: 1, payoutFixed: 0 },
    own: { name: '자사몰 (PayPal/Stripe)', feePct: 0, payPct: 4.4, payFixed: 0.3, extraPct: 0, payoutPct: 0, payoutFixed: 0 }
  };

  function applyPreset(key) {
    var p = PLATFORMS[key];
    if (!p) return;
    AR.el('feePct').value = p.feePct;
    AR.el('payPct').value = p.payPct;
    AR.el('payFixed').value = p.payFixed;
    AR.el('extraPct').value = p.extraPct;
    AR.el('payoutPct').value = p.payoutPct;
    AR.el('payoutFixed').value = p.payoutFixed;
    AR.txt('platformNote', p.name + ' 기본값을 불러왔습니다. 국가·계정·결제수단에 따라 실제 요율은 다르므로 정산서를 확인하세요.');
    calc();
  }

  function calc() {
    var price = AR.val('price');
    var qty = AR.val('qty');
    var feePct = AR.val('feePct') / 100;
    var payPct = AR.val('payPct') / 100;
    var payFixed = AR.val('payFixed');
    var extraPct = AR.val('extraPct') / 100;
    var payoutPct = AR.val('payoutPct') / 100;
    var payoutFixed = AR.val('payoutFixed');
    var fx = AR.val('fx');
    var costUSD = AR.val('costUSD');

    var fee = price * feePct;
    var pay = price * payPct + payFixed;
    var extra = price * extraPct;
    var grossAfter = price - fee - pay - extra;
    var payout = Math.max(0, grossAfter) * payoutPct + payoutFixed;
    var net = grossAfter - payout;
    var netAfterCost = net - costUSD;
    var rate = price > 0 ? (net / price) * 100 : 0;

    AR.txt('rGross', AR.usd(price));
    AR.txt('rFee', '−' + AR.usd(fee));
    AR.txt('rPay', '−' + AR.usd(pay));
    AR.txt('rExtra', '−' + AR.usd(extra));
    AR.txt('rPayout', '−' + AR.usd(payout));
    AR.txt('rNet', AR.usd(net));
    AR.txt('rNetKrw', AR.won(net * fx));
    AR.txt('rRate', AR.pct(rate));
    AR.txt('rMonth', AR.usd(net * qty));
    AR.txt('rMonthKrw', AR.won(net * qty * fx));
    AR.txt('rYearKrw', AR.won(net * qty * fx * 12));
    AR.txt('rCostNet', costUSD > 0 ? AR.usd(netAfterCost) + ' / ' + AR.won(netAfterCost * fx) : '원가 미입력 (위 건당 실수령 참고)');
    AR.txt('rFx', '1 USD = ' + AR.num(fx) + '원');

    var hero = AR.el('rHero');
    if (hero) {
      hero.classList.remove('bad', 'warn');
      if (net < 0) hero.classList.add('bad');
      else if (rate < 50) hero.classList.add('warn');
    }
    AR.txt('rJudge', rate >= 80 ? '좋음' : rate >= 60 ? '보통' : '수수료 부담 큼');
  }

  document.addEventListener('DOMContentLoaded', function () {
    var sel = AR.el('platform');
    if (sel) {
      sel.addEventListener('change', function () { applyPreset(sel.value); });
    }
    AR.bind(['price', 'qty', 'feePct', 'payPct', 'payFixed', 'extraPct', 'payoutPct', 'payoutFixed', 'fx', 'costUSD'], calc);
    var copyBtn = AR.el('copyResult');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var lines = [
          'AutoRich 해외 플랫폼 실수령 계산',
          '판매가: ' + (AR.el('rGross') ? AR.el('rGross').textContent : ''),
          '플랫폼 수수료: ' + (AR.el('rFee') ? AR.el('rFee').textContent : ''),
          '결제 수수료: ' + (AR.el('rPay') ? AR.el('rPay').textContent : ''),
          '정산 수수료: ' + (AR.el('rPayout') ? AR.el('rPayout').textContent : ''),
          '건당 실수령: ' + (AR.el('rNet') ? AR.el('rNet').textContent : '') + ' / ' + (AR.el('rNetKrw') ? AR.el('rNetKrw').textContent : ''),
          '실수령률: ' + (AR.el('rRate') ? AR.el('rRate').textContent : ''),
          '월 실수령: ' + (AR.el('rMonthKrw') ? AR.el('rMonthKrw').textContent : '')
        ];
        AR.copy(lines.join('\n'), copyBtn);
      });
    }
    calc();
  });
})();
