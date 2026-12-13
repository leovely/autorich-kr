/* 프리랜서 3.3% · 부가세 실수령 계산기 */
(function () {
  'use strict';
  var AR = window.AR;

  function calc() {
    var amount = AR.val('amount');
    var typeEl = AR.el('type');
    var type = typeEl ? typeEl.value : 'biz33';
    var simpleRate = AR.val('simpleRate'); // 간이과세 실효 부가세율(%)

    var incomeTax = 0, localTax = 0, vat = 0, deposit = 0, myPart = 0, label = '';

    if (type === 'biz33') {
      incomeTax = amount * 0.03;
      localTax = amount * 0.003;
      deposit = amount - incomeTax - localTax;
      myPart = deposit;
      label = '사업소득 3.3% 원천징수';
    } else if (type === 'vat_inc') {
      var supply = amount / 1.1;
      vat = amount - supply;
      deposit = amount;
      myPart = supply;
      label = '일반과세 · 부가세 포함 청구';
    } else if (type === 'vat_exc') {
      vat = amount * 0.1;
      deposit = amount + vat;
      myPart = amount;
      label = '일반과세 · 부가세 별도 청구';
    } else if (type === 'simple') {
      var rate = simpleRate / 100;
      vat = amount * rate;
      deposit = amount + vat;
      myPart = amount;
      label = '간이과세 · 실효 부가세 ' + simpleRate + '% 가정';
    } else {
      deposit = amount;
      myPart = amount;
      label = '원천징수·부가세 없음';
    }

    AR.txt('rLabel', label);
    AR.txt('rAmount', AR.won(amount));
    AR.txt('rIncomeTax', incomeTax ? '−' + AR.won(incomeTax) : '해당 없음');
    AR.txt('rLocalTax', localTax ? '−' + AR.won(localTax) : '해당 없음');
    AR.txt('rVat', vat ? AR.won(vat) : '해당 없음');
    AR.txt('rDeposit', AR.won(deposit));
    AR.txt('rDeposit2', AR.won(deposit));
    AR.txt('rMyPart', AR.won(myPart));
    AR.txt('rRate', amount > 0 ? AR.pct((myPart / amount) * 100) : '—');
    AR.txt('rYear', AR.won(myPart * 12));
    AR.txt('rHalf', AR.won(myPart / 2));

    var note = AR.el('rVatNote');
    if (note) {
      if (vat > 0) {
        note.style.display = '';
        note.innerHTML = '부가세 <b>' + AR.won(vat) + '</b>는 내 돈이 아니라 신고·납부할 돈입니다. 통장에 들어와도 따로 모아 두세요.';
      } else {
        note.style.display = 'none';
      }
    }
    var hero = AR.el('rHero');
    if (hero) hero.classList.toggle('bad', myPart < 0);
  }

  function toggleSimple() {
    var typeEl = AR.el('type');
    var box = AR.el('simpleBox');
    if (!typeEl || !box) return;
    box.style.display = typeEl.value === 'simple' ? '' : 'none';
    calc();
  }

  document.addEventListener('DOMContentLoaded', function () {
    AR.bind(['amount', 'type', 'simpleRate'], function () { toggleSimple(); });
    var sel = AR.el('type');
    if (sel) sel.addEventListener('change', toggleSimple);
    var copyBtn = AR.el('copyResult');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var lines = [
          'AutoRich 실수령 계산',
          '계약금액: ' + (AR.el('rAmount') ? AR.el('rAmount').textContent : ''),
          '원천징수 소득세: ' + (AR.el('rIncomeTax') ? AR.el('rIncomeTax').textContent : ''),
          '지방소득세: ' + (AR.el('rLocalTax') ? AR.el('rLocalTax').textContent : ''),
          '부가세: ' + (AR.el('rVat') ? AR.el('rVat').textContent : ''),
          '실입금액: ' + (AR.el('rDeposit') ? AR.el('rDeposit').textContent : ''),
          '내 몫: ' + (AR.el('rMyPart') ? AR.el('rMyPart').textContent : '')
        ];
        AR.copy(lines.join('\n'), copyBtn);
      });
    }
    toggleSimple();
  });
})();
