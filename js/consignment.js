/* 위탁 마진·MOQ 역산기 */
(function () {
  'use strict';
  var AR = window.AR;

  function readState() {
    return {
      unitCost: AR.val('unitCost'),
      moq: AR.val('moq', 1),
      shipMode: AR.el('shipMode') ? AR.el('shipMode').value : 'prepaid',
      shipFee: AR.val('shipFee'),
      freeShipAt: AR.val('freeShipAt'),
      price: AR.val('price'),
      custShip: AR.val('custShip'),
      feeRate: AR.val('fee'),
      vat: AR.el('vat') ? AR.el('vat').value : 'general',
      etc: AR.val('etc')
    };
  }

  // 위탁 구조 계산
  // - 결제액 = 판매가 + 고객 부담 배송비
  // - 내 매출(공급가액) = 결제액 / 1.1
  // - 마켓 수수료 = 결제액 × 요율
  // - 도매 원가 = 일반과세면 단가/1.1(매입세액 공제), 간이과세면 단가 전액
  // - 도매 배송비는 도매 주문 1회당 → MOQ개를 한 번에 사므로 개당 부담 = 배송비 / MOQ
  function compute(s) {
    var K = 1.1;
    var general = s.vat === 'general';
    var moq = Math.max(1, Math.round(s.moq) || 1);
    var paid = s.price + s.custShip;
    var net = paid / K;
    var fee = paid * (s.feeRate / 100);

    var purchaseUnitNet = general ? s.unitCost / K : s.unitCost;
    var orderBase = s.unitCost * moq;
    var freeShip = s.shipMode === 'free' || (s.freeShipAt > 0 && orderBase >= s.freeShipAt);
    var shipTotal = freeShip ? 0 : s.shipFee;
    var shipUnitNet = (general ? shipTotal / K : shipTotal) / moq;

    var fixed = purchaseUnitNet + shipUnitNet + s.etc;
    var profit = net - fee - fixed;
    var margin = net > 0 ? (profit / net) * 100 : 0;
    var marginPaid = paid > 0 ? (profit / paid) * 100 : 0;

    // 손익분기: (결제액/1.1 − 결제액×요율 − 고정비) = 0
    var denom = 1 / K - s.feeRate / 100;
    var paidBep = denom > 0.0001 ? fixed / denom : NaN;
    var priceBep = paidBep - s.custShip;

    // 목표 마진 20% 판매가
    var d20 = (1 - 0.2) / K - s.feeRate / 100;
    var paid20 = d20 > 0.0001 ? fixed / d20 : NaN;
    var price20 = paid20 - s.custShip;

    var minPurchaseTotal = orderBase + shipTotal;                 // 부가세 포함 결제 기준
    var minPurchaseNet = general ? minPurchaseTotal / K : minPurchaseTotal;
    var cashFirst = paid - fee - minPurchaseTotal;                // 첫 주문 1개 판매 시 현금 수지
    var stockLocked = (moq - 1) * (purchaseUnitNet + shipUnitNet); // 재고로 남는 원가
    var totalProfit = profit * moq;
    var recover = profit > 0 ? Math.ceil(minPurchaseTotal / profit) : NaN;

    return {
      moq: moq, paid: paid, net: net, fee: fee, vatOut: paid - net,
      purchaseUnitNet: purchaseUnitNet, shipUnitNet: shipUnitNet, etc: s.etc,
      fixed: fixed, profit: profit, margin: margin, marginPaid: marginPaid,
      priceBep: priceBep, price20: price20, freeShip: freeShip, shipTotal: shipTotal,
      minPurchaseTotal: minPurchaseTotal, minPurchaseNet: minPurchaseNet,
      cashFirst: cashFirst, stockLocked: stockLocked, totalProfit: totalProfit, recover: recover,
      vat: s.vat, unitCost: s.unitCost, custShip: s.custShip, shipFee: s.shipFee,
      shipMode: s.shipMode, freeShipAt: s.freeShipAt
    };
  }

  function render() {
    var r = compute(readState());

    AR.txt('cProfit', AR.won(r.profit));
    AR.txt('cProfit2', AR.won(r.profit));
    AR.txt('cHeroSub', '마진율 ' + AR.pct(r.margin) + ' (공급가액 기준) · 결제액 대비 ' + AR.pct(r.marginPaid) +
      ' · MOQ ' + r.moq + '개 기준 개당');

    var hero = AR.el('cHero');
    if (hero) {
      hero.classList.remove('bad', 'warn');
      if (r.profit < 0) hero.classList.add('bad');
      else if (r.margin < 10) hero.classList.add('warn');
    }
    var judge = AR.el('cJudge');
    if (judge) {
      judge.className = 'badge ' + (r.profit < 0 ? 'bad' : r.margin < 10 ? 'warn' : 'ok');
      judge.textContent = r.profit < 0 ? '손해' : r.margin < 10 ? '마진 낮음' : '수익 발생';
    }

    AR.txt('cPaid', AR.won(r.paid));
    AR.txt('cNet', AR.won(r.net));
    AR.txt('cFee', AR.won(r.fee));
    AR.txt('cCost', AR.won(r.purchaseUnitNet));
    AR.txt('cShip', r.freeShip ? '0원 (무료)' : AR.won(r.shipUnitNet));
    AR.txt('cEtc', AR.won(r.etc));
    AR.txt('cMargin', AR.pct(r.margin));
    AR.txt('cMarginPaid', AR.pct(r.marginPaid));

    var bepOk = isFinite(r.priceBep) && r.priceBep > 0;
    AR.txt('cBep', bepOk ? AR.won(r.priceBep) : '계산 불가');
    var bepNote = AR.el('cBepNote');
    if (bepNote) {
      if (!bepOk) bepNote.textContent = '수수료율이 너무 높아 판매가를 올려도 손익분기점이 없습니다. 요율을 확인하세요.';
      else bepNote.textContent = '판매가가 ' + AR.won(r.priceBep) + ' 아래로 내려가면 1개 팔 때마다 손해입니다.';
    }
    AR.txt('cP20', isFinite(r.price20) && r.price20 > 0 ? AR.won(r.price20) : '불가');

    AR.txt('cMoq', r.moq + '개');
    AR.txt('cMoqTotal', AR.won(r.minPurchaseTotal) + (r.freeShip ? ' (도매 배송비 무료)' : ''));
    AR.txt('cMoqCash', AR.won(r.cashFirst));
    AR.txt('cMoqStock', r.moq > 1 ? AR.won(r.stockLocked) : '없음');
    AR.txt('cMoqProfit', AR.won(r.totalProfit));
    AR.txt('cMoqRecover', isFinite(r.recover) ? r.recover + '개' : '회수 불가');

    var badge = AR.el('cMoqBadge');
    if (badge) {
      badge.className = 'badge ' + (r.moq > 1 ? 'warn' : 'ok');
      badge.textContent = r.moq > 1 ? 'MOQ ' + r.moq + ' · 초과 매입 주의' : 'MOQ 1 · 단품 주문 가능';
    }

    var warn = AR.el('cMoqWarn');
    if (warn) {
      if (r.moq > 1) {
        warn.textContent = 'MOQ ' + r.moq + '개 상품입니다. 1개만 등록해 팔아도 첫 주문에서 ' + r.moq +
          '개를 사야 하므로 ' + AR.won(r.minPurchaseTotal) + '이 먼저 나갑니다. 팔린 1개를 빼면 ' +
          (r.moq - 1) + '개(' + AR.won(r.stockLocked) + ')가 재고로 남고, 첫 매입을 회수하려면 ' +
          (isFinite(r.recover) ? r.recover + '개' : '—') + '를 더 팔아야 합니다. MOQ 전량이 팔릴 기간이 길다면 이 상품은 현금을 오래 잡아둡니다.';
      } else {
        warn.textContent = 'MOQ 1개 상품입니다. 1개 주문마다 도매 배송비 ' + AR.won(r.shipFee) +
          '이 붙습니다.' + (r.freeShip ? ' 지금 설정은 도매 배송비 무료 조건에 해당합니다.' : '') +
          ' 주문 1건당 배송비를 줄이려면 도매처 무료배송 조건을 확인하세요.';
      }
    }
  }

  function applyFeePreset(rate, btn) {
    var el = AR.el('fee');
    if (el) el.value = String(rate);
    var seg = AR.el('feePresets');
    if (seg) {
      [].forEach.call(seg.querySelectorAll('button'), function (b) { b.classList.remove('on'); });
    }
    if (btn) btn.classList.add('on');
    render();
  }

  var PRESETS = {
    moq3: { unitCost: 8900, moq: 3, shipMode: 'prepaid', shipFee: 3000, freeShipAt: 0, price: 19900, custShip: 0, fee: 5, vat: 'general', etc: 0 },
    moq1: { unitCost: 8900, moq: 1, shipMode: 'prepaid', shipFee: 3000, freeShipAt: 0, price: 19900, custShip: 0, fee: 5, vat: 'general', etc: 0 },
    freeship: { unitCost: 6900, moq: 5, shipMode: 'prepaid', shipFee: 3000, freeShipAt: 30000, price: 15900, custShip: 0, fee: 5, vat: 'general', etc: 0 }
  };

  function applyPreset(name) {
    var p = PRESETS[name];
    if (!p) return;
    Object.keys(p).forEach(function (id) {
      var el = AR.el(id);
      if (el) el.value = String(p[id]);
    });
    var seg = AR.el('feePresets');
    if (seg) [].forEach.call(seg.querySelectorAll('button'), function (b) { b.classList.remove('on'); });
    var first = seg ? seg.querySelector('button') : null;
    if (first && p.fee === 5) first.classList.add('on');
    render();
  }

  document.addEventListener('DOMContentLoaded', function () {
    AR.bind(['unitCost', 'moq', 'shipMode', 'shipFee', 'freeShipAt', 'price', 'custShip', 'fee', 'vat', 'etc'], render);

    var seg = AR.el('feePresets');
    if (seg) {
      seg.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        applyFeePreset(b.getAttribute('data-rate'), b);
      });
    }
    var feeEl = AR.el('fee');
    if (feeEl) {
      feeEl.addEventListener('input', function () {
        if (seg) [].forEach.call(seg.querySelectorAll('button'), function (b) { b.classList.remove('on'); });
      });
    }
    var samples = AR.el('samples');
    if (samples) {
      samples.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        applyPreset(b.getAttribute('data-preset'));
      });
    }
    var copyBtn = AR.el('copyResult');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var lines = [
          'AutoRich 위탁 마진·MOQ 계산 결과',
          '고객 결제액: ' + text('cPaid'),
          '공급가액: ' + text('cNet'),
          '마켓 수수료: ' + text('cFee'),
          '도매 원가(부가세 반영): ' + text('cCost'),
          '도매 배송비(개당): ' + text('cShip'),
          '1개 판매 순이익: ' + text('cProfit'),
          '마진율: ' + text('cMargin'),
          '적자 방지 최소 판매가: ' + text('cBep'),
          'MOQ: ' + text('cMoq'),
          '최소 매입 총액: ' + text('cMoqTotal'),
          '첫 매입 회수 판매량: ' + text('cMoqRecover')
        ];
        AR.copy(lines.join('\n'), copyBtn);
      });
    }
    render();
  });

  function text(id) {
    var el = AR.el(id);
    return el ? el.textContent : '';
  }

  // 테스트·디버그용
  window.ARConsign = { compute: compute };
})();
