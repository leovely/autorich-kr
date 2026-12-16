/* 셀러 부가세 예상 계산기 — 일반과세 · 간이과세 */
(function () {
  'use strict';
  var AR = window.AR;

  var CARD_RATE = 0.013;          // 신용카드매출전표 등 발행세액공제율 (2026.12.31까지 1.3%)
  var CARD_LIMIT_YEAR = 10000000; // 연 한도 1,000만 원 (2026.12.31까지)
  var SIMPLE_EXEMPT = 48000000;   // 간이과세 납부의무 면제 기준 (공급대가 4,800만 원 미만)

  function type() {
    var el = AR.el('taxType');
    return el && el.value === 'simple' ? 'simple' : 'general';
  }

  function months() {
    if (type() === 'simple') return 12;
    var el = AR.el('period');
    return el && Number(el.value) === 12 ? 12 : 6;
  }

  function dueText() {
    if (type() === 'simple') return '1월 25일 (연 1회)';
    var el = AR.el('due');
    return el && Number(el.value) === 7 ? '7월 25일' : '1월 25일';
  }

  function cardCredit(cardSales, baseBeforeCredit, m) {
    if (!(cardSales > 0)) return 0;
    var cap = CARD_LIMIT_YEAR * (m / 12);
    var credit = Math.min(cardSales * CARD_RATE, cap);
    if (baseBeforeCredit <= 0) return 0;              // 납부세액이 없으면 공제할 곳이 없음
    return Math.min(credit, baseBeforeCredit);        // 공제는 납부세액을 한도로
  }

  function calc() {
    var isSimple = type() === 'simple';
    var m = months();
    var base, out, inTax, card, payable, eff, pool, month, label;

    if (isSimple) {
      var gd = AR.val('simpleSales');
      var rate = AR.val('industry') / 100;
      var purch = AR.val('simplePurchases');
      var cardSalesS = AR.val('simpleCardSales');

      out = gd * rate * 0.1;
      inTax = purch * 0.005;
      base = out - inTax;
      card = cardCredit(cardSalesS, base, 12);
      var exempt = gd > 0 && gd < SIMPLE_EXEMPT;
      payable = exempt ? 0 : Math.max(0, base - card);
      eff = gd > 0 ? (payable / gd) * 100 : 0;
      pool = gd / 11;
      month = payable / 12;

      AR.txt('rBaseK', '과세표준 (공급대가)');
      AR.txt('rOutK', '매출세액 (부가율 ' + AR.num(rate * 100) + '% × 10%)');
      AR.txt('rInK', '매입 공제 (공급대가 × 0.5%)');
      AR.txt('rPay', exempt ? '납부의무 면제' : AR.won(payable));
      AR.txt('rBase', AR.won(gd));
      AR.txt('rOut', AR.won(out));
      AR.txt('rIn', '−' + AR.won(inTax));
      AR.txt('rCard', card ? '−' + AR.won(card) : '해당 없음');
      AR.txt('rEff', AR.pct(eff, 2));
      AR.txt('rOutPool', AR.won(pool));
      AR.txt('rMonth', payable > 0 ? AR.won(month) : '—');
      AR.txt('rDue', dueText());
      AR.txt('rPeriodSub', '간이과세 · 연 매출 ' + AR.won(gd) + ' · ' + (exempt ? '납부의무 면제 구간' : '부가율 ' + AR.num(rate * 100) + '%'));

      var judgeS = AR.el('rJudge');
      if (judgeS) {
        judgeS.className = 'badge ' + (exempt ? 'warn' : 'ok');
        judgeS.textContent = exempt ? '납부 면제' : '납부';
      }
      AR.txt('rPayHero', exempt ? '0원' : AR.won(payable));
      if (exempt) {
        AR.html('rNote', '연 매출이 <b>4,800만 원 미만</b>이라 납부의무가 면제됩니다. 다만 <b>신고 의무는 남습니다</b> — 무실적 신고를 계속 빼먹으면 직권 폐업될 수 있습니다.');
      } else if (base < 0) {
        AR.html('rNote', '공제세액이 매출세액보다 큽니다. 간이과세자는 <b>초과분이 환급되지 않으므로</b> 납부세액은 0원으로 봅니다. 매입 세금계산서 수취 여부를 다시 확인하세요.');
      } else {
        AR.html('rNote', '간이과세자는 1월에 연 1회 신고합니다. 매출의 ' + AR.pct(eff, 1) + ' 수준을 <b>월 ' + AR.won(month) + '</b>씩 부가세 통장에 모아 두면 신고철에 잔고가 마르지 않습니다.');
      }
      label = '간이과세';
    } else {
      var sales = AR.val('sales');
      var purchases = AR.val('purchases');
      var cardSales = AR.val('cardSales');

      var supply = sales / 1.1;
      out = sales - supply;
      var purchSupply = purchases / 1.1;
      inTax = purchases - purchSupply;
      base = out - inTax;
      card = cardCredit(cardSales, base, m);
      payable = base - card;
      eff = sales > 0 ? (payable / sales) * 100 : 0;
      pool = out;
      month = payable > 0 ? payable / m : 0;

      AR.txt('rBaseK', '과세표준 (공급가액)');
      AR.txt('rOutK', '매출세액 (공급가액 × 10%)');
      AR.txt('rInK', '매입세액 공제');
      AR.txt('rBase', AR.won(supply));
      AR.txt('rOut', AR.won(out));
      AR.txt('rIn', '−' + AR.won(inTax));
      AR.txt('rCard', card ? '−' + AR.won(card) : '해당 없음');
      AR.txt('rEff', AR.pct(eff, 2));
      AR.txt('rOutPool', AR.won(pool));
      AR.txt('rMonth', payable > 0 ? AR.won(month) : '—');
      AR.txt('rDue', dueText());
      AR.txt('rPeriodSub', '일반과세 · ' + m + '개월 · 결제금액 ' + AR.won(sales));

      var judgeG = AR.el('rJudge');
      if (payable < 0) {
        if (judgeG) { judgeG.className = 'badge ok'; judgeG.textContent = '환급'; }
        AR.txt('rPay', '환급 약 ' + AR.won(-payable));
        AR.txt('rPayHero', AR.won(-payable));
        AR.html('rNote', '매입세액이 매출세액보다 커서 <b>환급세액</b>이 발생합니다. 환급은 신고 후 심사를 거쳐 지급되며, 재고·설비 매입이 큰 기간에 주로 생깁니다.');
      } else {
        if (judgeG) { judgeG.className = 'badge ' + (payable === 0 ? 'ok' : 'warn'); judgeG.textContent = payable === 0 ? '납부 없음' : '납부'; }
        AR.txt('rPay', AR.won(payable));
        AR.txt('rPayHero', AR.won(payable));
        AR.html('rNote', m === 6
          ? '6개월치 기준입니다. 월 <b>' + AR.won(month) + '</b>씩 부가세 통장에 따로 모아 두면 신고철에 다른 돈을 당기지 않아도 됩니다.'
          : '12개월 합산 기준입니다. 신고는 6개월 단위로 두 번이므로, 실제 납부도 나눠서 이뤄집니다.');
      }
      label = '일반과세';
    }

    var hero = AR.el('rHero');
    if (hero) {
      hero.classList.remove('bad', 'warn');
      if (!isSimple && payable < 0) hero.classList.add('warn');
      else if (isSimple && payable === 0) hero.classList.add('warn');
    }
    window.__vatLabel = label;
  }

  function setType(t, btn) {
    var hidden = AR.el('taxType');
    if (hidden) hidden.value = t;
    var seg = AR.el('typeSeg');
    if (seg) {
      [].forEach.call(seg.querySelectorAll('button'), function (b) { b.classList.remove('on'); });
    }
    if (btn) btn.classList.add('on');
    var g = AR.el('generalBox');
    var s = AR.el('simpleBox');
    if (g) g.style.display = t === 'simple' ? 'none' : '';
    if (s) s.style.display = t === 'simple' ? '' : 'none';
    calc();
  }

  document.addEventListener('DOMContentLoaded', function () {
    AR.bind(['sales', 'purchases', 'cardSales', 'period', 'due', 'simpleSales', 'industry', 'simplePurchases', 'simpleCardSales'], calc);

    var seg = AR.el('typeSeg');
    if (seg) {
      seg.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        setType(b.getAttribute('data-type'), b);
      });
    }

    var copyBtn = AR.el('copyResult');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var g = function (id) { var el = AR.el(id); return el ? el.textContent : ''; };
        var lines = [
          'AutoRich 부가세 예상 계산 (' + (window.__vatLabel || '') + ')',
          g('rPeriodSub'),
          '과세표준: ' + g('rBase'),
          '매출세액: ' + g('rOut'),
          '매입 공제: ' + g('rIn'),
          '카드 발행세액공제: ' + g('rCard'),
          '예상 납부세액: ' + g('rPay'),
          '실효세율: ' + g('rEff'),
          '월 적립 권장액: ' + g('rMonth'),
          '신고·납부 기한: ' + g('rDue')
        ];
        AR.copy(lines.join('\n'), copyBtn);
      });
    }

    calc();
  });
})();
