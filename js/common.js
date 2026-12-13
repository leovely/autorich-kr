/* AutoRich 공통 스크립트 */
(function () {
  'use strict';

  var AR = window.AR = {
    won: function (n) {
      if (!isFinite(n)) return '—';
      return Math.round(n).toLocaleString('ko-KR') + '원';
    },
    num: function (n, digits) {
      if (!isFinite(n)) return '—';
      return Number(n).toLocaleString('ko-KR', {
        minimumFractionDigits: digits || 0,
        maximumFractionDigits: digits === undefined ? 0 : digits
      });
    },
    usd: function (n) {
      if (!isFinite(n)) return '—';
      return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    pct: function (n, digits) {
      if (!isFinite(n)) return '—';
      return Number(n).toFixed(digits === undefined ? 1 : digits) + '%';
    },
    val: function (id, fallback) {
      var el = document.getElementById(id);
      if (!el) return fallback || 0;
      var raw = String(el.value).replace(/[,\s원$%]/g, '');
      if (raw === '') return fallback === undefined ? 0 : fallback;
      var n = Number(raw);
      return isFinite(n) ? n : (fallback === undefined ? 0 : fallback);
    },
    txt: function (id, text) {
      var el = document.getElementById(id);
      if (el) el.textContent = text;
    },
    html: function (id, html) {
      var el = document.getElementById(id);
      if (el) el.innerHTML = html;
    },
    el: function (id) { return document.getElementById(id); },
    // 결과 영역 색상 전환
    tone: function (id, tone) {
      var el = document.getElementById(id);
      if (!el) return;
      el.classList.remove('bad', 'warn');
      if (tone === 'bad' || tone === 'warn') el.classList.add(tone);
    },
    copy: function (text, btn) {
      var done = function () {
        if (!btn) return;
        var old = btn.textContent;
        btn.textContent = '복사했어요';
        setTimeout(function () { btn.textContent = old; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallback(text, done); });
      } else {
        fallback(text, done);
      }
    },
    // 입력 이벤트 묶기
    bind: function (ids, fn) {
      ids.forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', fn);
        el.addEventListener('change', fn);
      });
    }
  };

  function fallback(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) {}
    document.body.removeChild(ta);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.querySelector('.nav');
    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', nav.classList.contains('open') ? 'true' : 'false');
      });
    }
    var y = document.getElementById('year');
    if (y) y.textContent = String(new Date().getFullYear());
  });
})();
