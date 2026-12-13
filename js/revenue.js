/* 숏폼·유튜브 수익 시뮬레이터 */
(function () {
  'use strict';
  var AR = window.AR;

  function calc() {
    var posts = AR.val('posts');
    var avg = AR.val('avgViews');
    var viewsInput = AR.el('views');
    var views = viewsInput && viewsInput.value !== '' ? AR.val('views') : posts * avg;
    if (viewsInput && viewsInput.value === '') {
      AR.txt('viewsAuto', AR.num(posts * avg) + '회');
    } else {
      AR.txt('viewsAuto', '직접 입력 사용 중');
    }
    var rpm = AR.val('rpm');
    var sponsors = AR.val('sponsors');
    var sponsorFee = AR.val('sponsorFee');
    var etc = AR.val('etc');

    var adRevenue = (views / 1000) * rpm;
    var sponsorRevenue = sponsors * sponsorFee;
    var total = adRevenue + sponsorRevenue + etc;
    var perPost = posts > 0 ? total / posts : 0;
    var per1000 = views > 0 ? (total / views) * 1000 : 0;

    AR.txt('rViews', AR.num(views) + '회');
    AR.txt('rAd', AR.won(adRevenue));
    AR.txt('rSponsor', AR.won(sponsorRevenue));
    AR.txt('rEtc', AR.won(etc));
    AR.txt('rTotal', AR.won(total));
    AR.txt('rPerPost', posts > 0 ? AR.won(perPost) : '—');
    AR.txt('rPer1000', AR.won(per1000));
    AR.txt('rYear', AR.won(total * 12));

    var share = total > 0 ? (adRevenue / total) * 100 : 0;
    AR.txt('rShare', '광고 ' + Math.round(share) + '% · 협찬 ' + Math.round(total > 0 ? (sponsorRevenue / total) * 100 : 0) + '%');
    var bar = AR.el('rBar');
    if (bar) {
      bar.style.width = (total > 0 ? share : 0) + '%';
      bar.style.background = 'linear-gradient(90deg,#14b8a6,#0f766e)';
    }

    // 목표 역산
    var goal = AR.val('goal');
    if (goal > 0) {
      var needViews = rpm > 0 ? (goal / rpm) * 1000 : NaN;
      var needSponsors = sponsorFee > 0 ? Math.ceil(goal / sponsorFee) : NaN;
      AR.txt('rNeedViews', isFinite(needViews) ? AR.num(Math.ceil(needViews)) + '회' : '—');
      AR.txt('rNeedSponsors', isFinite(needSponsors) ? AR.num(needSponsors) + '건' : '—');
      AR.txt('rGoalNote', '목표 월 ' + AR.won(goal) + ' 기준. 광고만으로 채우려면 필요한 월 조회수, 협찬만으로 채우려면 필요한 월 협찬 건수입니다.');
    } else {
      AR.txt('rNeedViews', '—');
      AR.txt('rNeedSponsors', '—');
      AR.txt('rGoalNote', '목표 월 수익을 입력하면 필요한 조회수와 협찬 건수를 역산합니다.');
    }
  }

  function preset(rpm, btn) {
    var el = AR.el('rpm');
    if (el) el.value = String(rpm);
    var seg = AR.el('rpmPresets');
    if (seg) [].forEach.call(seg.querySelectorAll('button'), function (b) { b.classList.remove('on'); });
    if (btn) btn.classList.add('on');
    calc();
  }

  document.addEventListener('DOMContentLoaded', function () {
    AR.bind(['posts', 'avgViews', 'views', 'rpm', 'sponsors', 'sponsorFee', 'etc', 'goal'], calc);
    var seg = AR.el('rpmPresets');
    if (seg) {
      seg.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        preset(b.getAttribute('data-rpm'), b);
      });
    }
    var clearBtn = AR.el('clearViews');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        AR.el('views').value = '';
        calc();
      });
    }
    var copyBtn = AR.el('copyResult');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var lines = [
          'AutoRich 숏폼 수익 시뮬레이션',
          '월 조회수: ' + (AR.el('rViews') ? AR.el('rViews').textContent : ''),
          '광고 수익: ' + (AR.el('rAd') ? AR.el('rAd').textContent : ''),
          '협찬 수익: ' + (AR.el('rSponsor') ? AR.el('rSponsor').textContent : ''),
          '월 총 수익: ' + (AR.el('rTotal') ? AR.el('rTotal').textContent : ''),
          '편당 수익: ' + (AR.el('rPerPost') ? AR.el('rPerPost').textContent : '')
        ];
        AR.copy(lines.join('\n'), copyBtn);
      });
    }
    calc();
  });
})();
