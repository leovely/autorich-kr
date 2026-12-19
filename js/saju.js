/* AutoRich — 무료 사주·오늘의 운세 (모든 계산은 방문자 브라우저 안에서만 실행) */
(function (root) {
  'use strict';

  /* ============================================================
   * 1. 기본 상수
   * ============================================================ */
  var STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var STEMS_HANJA = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var BRANCHES_HANJA = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var DOWS = ['일', '월', '화', '수', '목', '금', '토'];

  // 천간(0~9)·지지(0~11)의 오행: 0 목, 1 화, 2 토, 3 금, 4 수
  var STEM_EL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  var BRANCH_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var EL_NAMES = ['목', '화', '토', '금', '수'];
  var EL_HANJA = ['木', '火', '土', '金', '水'];
  var EL_KEYS = ['wood', 'fire', 'earth', 'metal', 'water'];
  var GODS = ['비겁', '식상', '재성', '관성', '인성'];

  var ELEMENTS = [
    {
      key: 'wood', name: '목', hanja: '木', color: '#15803d', soft: '#ecfdf5', theme: '성장·기획',
      strong: '새로 시작하고 키우는 힘이 강해요. 상품 기획·콘텐츠처럼 0에서 1을 만드는 일에 발을 담그면 속도가 납니다.',
      weak: '부족한 목 기운은 ‘새로 시작하는 습관’으로 채워요. 작은 프로젝트 하나를 시작하거나 책상에 화분·나무 소재를 두는 것만으로도 흐름이 달라집니다.',
      colors: [['청록', '#0d9488'], ['연두', '#65a30d']], nums: ['3', '8'], dir: '동쪽', time: '오전 5시~9시', item: '화분·나무 소재·초록 포인트'
    },
    {
      key: 'fire', name: '화', hanja: '火', color: '#dc2626', soft: '#fef2f2', theme: '표현·홍보',
      strong: '드러내고 알리는 힘이 강해요. 사람들 앞에서 말하거나 눈에 띄는 콘텐츠로 주목을 끄는 데 재능이 있습니다.',
      weak: '부족한 화 기운은 ‘먼저 말하고 보여 주기’로 채워요. 밝은 조명, 붉은 포인트 소품, 낮의 활동이 기분과 추진력을 도와줍니다.',
      colors: [['코랄 레드', '#ef4444'], ['살구 오렌지', '#fb923c']], nums: ['2', '7'], dir: '남쪽', time: '오전 9시~오후 1시', item: '밝은 조명·향·빨간 포인트'
    },
    {
      key: 'earth', name: '토', hanja: '土', color: '#b45309', soft: '#fffbeb', theme: '안정·축적',
      strong: '중심이 단단하고 쌓아 가는 힘이 좋아요. 급격한 변화보다 신뢰와 반복으로 자산을 만드는 데 강합니다.',
      weak: '부족한 토 기운은 ‘정리와 반복’으로 채워요. 장부·재고를 주기적으로 맞추고, 도자기·메모지처럼 손에 잡히는 정리 도구를 곁에 두세요.',
      colors: [['머스터드 옐로', '#eab308'], ['베이지', '#d6c7a1']], nums: ['5', '10'], dir: '중앙(남서쪽)', time: '오후 1시~3시', item: '도자기·메모지·노란 포인트'
    },
    {
      key: 'metal', name: '금', hanja: '金', color: '#64748b', soft: '#f8fafc', theme: '결단·품질',
      strong: '핵심을 골라내고 결정하는 힘이 강해요. 불필요한 것을 덜어내고 품질과 마감을 높이는 데 강합니다.',
      weak: '부족한 금 기운은 ‘기준 세우기’로 채워요. 가격표·마감일·손익 기준을 숫자로 정해 두고, 단정한 흰 옷이나 금속 액세서리가 집중을 도와줍니다.',
      colors: [['실버 화이트', '#cbd5e1'], ['샴페인 골드', '#d4af37']], nums: ['4', '9'], dir: '서쪽', time: '오후 3시~7시', item: '금속 액세서리·시계·단정한 흰 옷'
    },
    {
      key: 'water', name: '수', hanja: '水', color: '#1d4ed8', soft: '#eff6ff', theme: '정보·유통',
      strong: '정보를 모으고 흐르게 하는 힘이 강해요. 사람과 시장을 이어 붙이거나 국경을 넘는 글로벌 수익에 잘 맞습니다.',
      weak: '부족한 수 기운은 ‘흐름을 만들기’로 채워요. 정보를 메모하고 자주 이동·환기하며, 물병이나 파란 계열 소품이 생각의 막힘을 풀어 줍니다.',
      colors: [['네이비 블루', '#1d4ed8'], ['미드나잇', '#0f172a']], nums: ['1', '6'], dir: '북쪽', time: '오후 7시~11시', item: '물병·파란 계열·환기와 이동'
    }
  ];

  /* 일간(태어난 날 천간) 10종 */
  var DAY_MASTER = [
    {
      title: '큰 나무', keyword: '곧게 뻗는 리더형',
      desc: '원칙과 방향이 뚜렷하고, 한번 세운 목표를 향해 꾸준히 뻗어 나가는 타입이에요. 프로젝트의 큰 줄기를 잡고 사람을 이끄는 역할이 잘 맞습니다.',
      strength: '리더십 · 기획력 · 끈기',
      caution: '고집이 세고 한 번 정한 길을 꺾기 어려워요. 내 방식만 밀기보다 작은 결과를 자주 확인하며 방향을 조정하세요.',
      fit: '브랜드·1인 사업, 강의·콘텐츠, 위탁 스토어'
    },
    {
      title: '덩굴·화초', keyword: '부드럽게 뻗는 적응형',
      desc: '환경을 읽고 유연하게 뻗어 나가며, 사람과의 관계 속에서 성장하는 타입이에요. 섬세한 감각으로 분위기를 파악하는 힘이 좋습니다.',
      strength: '적응력 · 친화력 · 섬세함',
      caution: '결정을 미루다 흐름을 놓칠 수 있어요. 마감과 우선순위를 미리 정해 두면 강점이 살아납니다.',
      fit: '콘텐츠·커뮤니티, 리뷰·체험단, 중개·MD'
    },
    {
      title: '태양', keyword: '환하게 드러내는 표현형',
      desc: '밝고 솔직한 에너지로 주변을 끌어당겨요. 사람들 앞에서 말하고 알리는 일, 눈에 띄는 콘텐츠에서 힘을 발휘합니다.',
      strength: '표현력 · 사교성 · 실행력',
      caution: '에너지가 앞서 충동적으로 지르거나, 관심이 식으면 급히 접을 수 있어요. 한 달 단위 점검을 추천합니다.',
      fit: '숏폼·라이브 커머스, 강의, 홍보·마케팅'
    },
    {
      title: '촛불·별', keyword: '조용히 파고드는 집중형',
      desc: '조용하지만 깊이 파고드는 집중력이 있어요. 감정과 분위기를 잘 읽어, 사람 마음을 움직이는 글과 기획에 강합니다.',
      strength: '통찰력 · 집중력 · 감성',
      caution: '생각이 많아지면 에너지가 새기 쉬워요. 야간 작업은 짧게 끊고 혼자 오래 붙잡지 않는 게 좋습니다.',
      fit: '블로그·전자책, 디자인·편집, 신상 아이디어'
    },
    {
      title: '산', keyword: '흔들리지 않는 안정형',
      desc: '중심이 단단하고 사람을 품는 그릇이 커요. 급하게 변하기보다 신뢰를 쌓아 오래가는 구조를 만드는 타입입니다.',
      strength: '신뢰 · 포용력 · 지속성',
      caution: '변화가 느려 기회를 놓칠 수 있어요. 작은 실험을 달력에 박아 두면 안정감과 속도를 함께 가져갑니다.',
      fit: '오래 파는 위탁 스토어, 실물 사업, 지역 비즈니스'
    },
    {
      title: '밭·흙', keyword: '꼼꼼하게 가꾸는 실무형',
      desc: '디테일을 챙기고 현실적으로 관리하는 힘이 좋아요. 작은 것도 기록하고 정리해, 쌓이면 큰 자산으로 만듭니다.',
      strength: '관리력 · 현실감각 · 성실함',
      caution: '걱정이 많아 시작 전에 지칠 수 있어요. 완벽한 준비보다 ‘일단 1개’를 먼저 내보내 보세요.',
      fit: '마켓 셀러·재고 관리, 가계부·템플릿, 데이터 정리'
    },
    {
      title: '쇠·칼', keyword: '결단하고 개척하는 실행형',
      desc: '결정이 빠르고 어려운 상황에서 앞장서는 타입이에요. 불필요한 것을 쳐내고 핵심만 남기는 데 탁월합니다.',
      strength: '결단력 · 추진력 · 실행속도',
      caution: '직설적이거나 급하게 밀어붙이면 관계가 상할 수 있어요. 계약·정산은 한 번 더 확인하는 습관을 들이세요.',
      fit: '신규 사업·유통, 경매·소싱, 세일즈'
    },
    {
      title: '보석·가위', keyword: '정밀하게 다듬는 완성형',
      desc: '디테일과 품질을 알아보는 안목이 뛰어나요. 작고 완벽한 결과물로 인정받는 타입으로, 브랜드·편집·디자인에 잘 맞습니다.',
      strength: '심미안 · 정밀함 · 완성도',
      caution: '완벽주의 탓에 출시가 늦어질 수 있어요. ‘80%면 일단 공개’ 규칙을 정해 두세요.',
      fit: '디자인·상품 기획, 썸네일·편집, 프리미엄 셀렉트'
    },
    {
      title: '바다·큰 강', keyword: '큰 흐름을 보는 기획형',
      desc: '스케일이 크고 정보와 사람을 이어 붙이는 힘이 좋아요. 국경을 넘는 글로벌 수익이나 유통·중개처럼 흐름을 타는 일에 강합니다.',
      strength: '기획력 · 네트워크 · 응용력',
      caution: '관심이 여기저기 퍼져 산만해지기 쉬워요. 동시에 굴리는 프로젝트는 두 개 이하로 제한해 보세요.',
      fit: '글로벌 디지털 상품·역직구, 제휴·중개, 정보 콘텐츠'
    },
    {
      title: '비·이슬', keyword: '조용히 스며드는 분석형',
      desc: '감수성이 섬세하고 정보를 모아 분석하는 힘이 있어요. 눈에 띄지 않게 꾸준히 쌓아 두는 것에서 결실이 나는 타입입니다.',
      strength: '분석력 · 기획력 · 감수성',
      caution: '생각이 과해지거나 감정에 잠기기 쉬워요. 떠오른 생각은 바로 메모해 내보내는 습관이 약이 됩니다.',
      fit: '블로그·전자책·리서치, 디지털 템플릿, 정리·자동화 도구'
    }
  ];

  /* 십신 → 부업 성향 카드 */
  var TALENTS = {
    siksang: {
      god: '식상', name: '콘텐츠·표현형', icon: '🎬',
      desc: '느끼고 표현하는 힘이 강해요. 블로그·숏폼·클립처럼 내 생각과 경험을 콘텐츠로 바꿀 때 반응이 빠르고, 한 번 만든 콘텐츠가 반복해서 수익을 내기 좋습니다.',
      fit: '블로그·숏폼 수익, 클립·릴스, 온라인 강의',
      action: '콘텐츠 초안 1개(쇼츠·클립·블로그)를 올려 보기 좋은 날이에요.',
      links: [['/youtube-revenue-calculator', '숏폼 수익 시뮬레이터'], ['/guide/shortform-income', '숏폼 수익 구조 가이드']]
    },
    jaeseong: {
      god: '재성', name: '판매·커머스형', icon: '🛒',
      desc: '사고파는 감각과 손익 계산이 밝은 편이에요. 위탁판매·마켓 셀러·중개처럼 상품과 시장 사이에 들어가면 수익화가 빠르고, 마진·수수료·정산을 숫자로 관리하는 습관이 재물을 지켜 줍니다.',
      fit: '위탁판매·마켓 셀러, 중개·소싱, 가격 전략',
      action: '마진 계산기로 상품 1개의 수익성을 점검하고 등록 후보를 추려 보세요.',
      links: [['/margin-calculator', '마진·수수료 계산기'], ['/consignment-margin', '위탁 마진·MOQ 역산기']]
    },
    inseong: {
      god: '인성', name: '지식·디지털 상품형', icon: '📚',
      desc: '배우고 정리해 문서로 남기는 힘이 좋아요. 전자책·노션 템플릿·체크리스트처럼 한 번 만들면 재고 없이 반복 판매되는 디지털 상품과 정보성 콘텐츠가 잘 맞습니다. 생각만 길어지지 않게 ‘일단 1개 출시’가 포인트입니다.',
      fit: '전자책·노션 템플릿, 체크리스트, 글로벌 디지털 상품',
      action: '배운 내용을 노션·PDF 한 장으로 정리해 두면 나중에 디지털 상품 재료가 됩니다.',
      links: [['/global-payout-calculator', '해외 플랫폼 실수령 계산기'], ['/checklist', '자가진단 체크리스트']]
    },
    gwanseong: {
      god: '관성', name: '시스템·직장 병행형', icon: '🧾',
      desc: '규칙과 절차를 지키는 힘이 좋아 직장·자격증·조직 안에서 안정적으로 성과를 내는 타입이에요. 부업은 본업의 전문성을 곁들이거나, 세금·정산처럼 규칙이 중요한 영역을 차분히 파고들 때 오래 갑니다.',
      fit: '직장 병행 부업, 세무·정산 관리, 자격 기반 서비스',
      action: '체크리스트로 세금·정산 항목 1개를 점검해 두면 마음이 놓여요.',
      links: [['/seller-vat-calculator', '셀러 부가세 예상 계산기'], ['/freelancer-tax-calculator', '3.3%·부가세 실수령 계산기']]
    },
    bigeop: {
      god: '비겁', name: '1인 독립·확장형', icon: '🚀',
      desc: '남에게 기대기보다 직접 판을 까는 추진력이 있어요. 나만의 브랜드·다품목 스토어·지역 기반 사업처럼 내 통제권이 큰 구조가 맞아요. 다만 혼자 다 짊어지면 체력이 먼저 바닥나니 반복 작업은 도구와 외주로 덜어 내세요.',
      fit: '자체 브랜드·다품목 스토어, 지역 사업, 파트너십 확장',
      action: '가격표·브랜드 문구처럼 내 사업의 기본기를 다듬기 좋은 날이에요.',
      links: [['/checklist', '자가진단 체크리스트'], ['/margin-calculator', '마진·수수료 계산기']]
    }
  };
  var GOD_TO_TALENT = { '식상': 'siksang', '재성': 'jaeseong', '인성': 'inseong', '관성': 'gwanseong', '비겁': 'bigeop' };
  var TALENT_ORDER = ['siksang', 'jaeseong', 'inseong', 'gwanseong', 'bigeop'];

  /* ============================================================
   * 2. 한국 음력 데이터 (KARI 기준, 1900~2050)
   *    각 해 비트: 12~15 윤달(0이면 없음), 0~11 큰달 여부(1~12월),
   *    16 윤달 큰달 여부, 17~25 그해 음력 일수
   * ============================================================ */
  var LUNAR = [
    0x30084bd, 0x2c404ae, 0x2c60a57, 0x2fe554d, 0x2c40d26, 0x2c60d95, 0x3014655, 0x2c4056a,
    0x2c609ad, 0x300255d, 0x2c404ae, 0x3006a5b, 0x2c40a4d, 0x2c40d25, 0x3005da9, 0x2c60b55,
    0x2c4056a, 0x3002ada, 0x2c6095d, 0x30074bb, 0x2c4049b, 0x2c40a4b, 0x3005b4b, 0x2c406a9,
    0x2c40ad4, 0x3024bb5, 0x2c402b6, 0x2c6095b, 0x3002537, 0x2c40497, 0x2fe6656, 0x2c40e4a,
    0x2c60ea5, 0x30156a9, 0x2c605b5, 0x2c402b6, 0x30138ae, 0x2c4092e, 0x3017c8d, 0x2c40c95,
    0x2c40d4a, 0x3016d8a, 0x2c60b69, 0x2c6056d, 0x301425b, 0x2c4025d, 0x2c4092d, 0x3002d2b,
    0x2c40a95, 0x3007d55, 0x2c40b4a, 0x2c60b55, 0x3015555, 0x2c604db, 0x2c4025b, 0x3013857,
    0x2c4052b, 0x3008a9b, 0x2c40695, 0x2c406aa, 0x3006aea, 0x2c60ab5, 0x2c404b6, 0x3004aae,
    0x2c60a57, 0x2c40527, 0x2fe3726, 0x2c60d95, 0x30076b5, 0x2c4056a, 0x2c609ad, 0x30054dd,
    0x2c404ae, 0x2c40a4e, 0x3004d4d, 0x2c40d25, 0x3008d59, 0x2c40b54, 0x2c60d6a, 0x301695a,
    0x2c6095b, 0x2c4049b, 0x3004a9b, 0x2c40a4b, 0x300ab27, 0x2c406a5, 0x2c406d4, 0x3026b75,
    0x2c402b6, 0x2c6095b, 0x30054b7, 0x2c40497, 0x2c4064b, 0x2fe374a, 0x2c60ea5, 0x30086d9,
    0x2c605ad, 0x2c402b6, 0x300596e, 0x2c4092e, 0x2c40c96, 0x3004e95, 0x2c40d4a, 0x2c60da5,
    0x3002755, 0x2c4056c, 0x3027abb, 0x2c4025d, 0x2c4092d, 0x3005cab, 0x2c40a95, 0x2c40b4a,
    0x3013b4a, 0x2c60b55, 0x300955d, 0x2c404ba, 0x2c60a5b, 0x3005557, 0x2c4052b, 0x2c40a95,
    0x3004b95, 0x2c406aa, 0x2c60ad5, 0x30026b5, 0x2c404b6, 0x3006a6e, 0x2c60a57, 0x2c40527,
    0x2fe56a6, 0x2c60d93, 0x2c405aa, 0x3003b6a, 0x2c6096d, 0x300b4af, 0x2c404ae, 0x2c40a4d,
    0x3016d0d, 0x2c40d25, 0x2c40d52, 0x3005dd4, 0x2c60b6a, 0x2c6096d, 0x300255b, 0x2c4049b,
    0x3007a57, 0x2c40a4b, 0x2c40b25, 0x3015b25, 0x2c406d4, 0x2c60ada, 0x30138b6,
  ];
  var LUNAR_BASE = 1900;
  var LUNAR_END = 2050;
  var LUNAR_ANCHOR_UTC = Date.UTC(1900, 0, 31); // 음력 1900.01.01 = 양력 1900-01-31

  function lunarYearDays(y) { return (LUNAR[y - LUNAR_BASE] >> 17) & 0x1FF; }
  function lunarLeapMonth(y) { return (LUNAR[y - LUNAR_BASE] >> 12) & 0xF; }
  function lunarMonthDays(y, m, isLeap) {
    var v = LUNAR[y - LUNAR_BASE];
    if (isLeap) return ((v >> 16) & 1) ? 30 : 29;
    return ((v >> (12 - m)) & 1) ? 30 : 29;
  }
  function lunarToSolar(y, m, d, isLeap) {
    if (y < LUNAR_BASE || y > LUNAR_END || m < 1 || m > 12 || d < 1) return null;
    var leap = lunarLeapMonth(y);
    if (isLeap && leap !== m) return null;
    if (d > lunarMonthDays(y, m, isLeap)) return null;
    var days = 0, yy, mm;
    for (yy = LUNAR_BASE; yy < y; yy++) days += lunarYearDays(yy);
    for (mm = 1; mm < m; mm++) {
      days += lunarMonthDays(y, mm, false);
      if (leap > 0 && leap === mm) days += lunarMonthDays(y, leap, true);
    }
    if (isLeap) days += lunarMonthDays(y, m, false);
    days += d - 1;
    var dt = new Date(LUNAR_ANCHOR_UTC + days * 86400000);
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
  }
  function solarToLunar(y, m, d) {
    var days = Math.round((Date.UTC(y, m - 1, d) - LUNAR_ANCHOR_UTC) / 86400000);
    if (days < 0) return null;
    var yy = LUNAR_BASE, leap, mm, isLeap = false;
    while (yy <= LUNAR_END && days >= lunarYearDays(yy)) { days -= lunarYearDays(yy); yy++; }
    if (yy > LUNAR_END) return null;
    leap = lunarLeapMonth(yy);
    for (mm = 1; mm <= 12; mm++) {
      var dn = lunarMonthDays(yy, mm, false);
      if (days < dn) { isLeap = false; break; }
      days -= dn;
      if (leap === mm) {
        var dl = lunarMonthDays(yy, mm, true);
        if (days < dl) { isLeap = true; break; }
        days -= dl;
      }
    }
    return { y: yy, m: mm, d: days + 1, leap: isLeap };
  }

  /* ============================================================
   * 3. 사주 계산 (절기 기준 월주 · 23시 자시 일진 교체)
   * ============================================================ */
  // 절기: 황경 285° 소한(丑月)부터 15° 간격
  var TERM_DEFS = [
    { name: '소한', lon: 285, monthOrder: 11, m: 1, d: 6 },
    { name: '입춘', lon: 315, monthOrder: 0, m: 2, d: 4 },
    { name: '경칩', lon: 345, monthOrder: 1, m: 3, d: 6 },
    { name: '청명', lon: 15, monthOrder: 2, m: 4, d: 5 },
    { name: '입하', lon: 45, monthOrder: 3, m: 5, d: 6 },
    { name: '망종', lon: 75, monthOrder: 4, m: 6, d: 6 },
    { name: '소서', lon: 105, monthOrder: 5, m: 7, d: 7 },
    { name: '입추', lon: 135, monthOrder: 6, m: 8, d: 8 },
    { name: '백로', lon: 165, monthOrder: 7, m: 9, d: 8 },
    { name: '한로', lon: 195, monthOrder: 8, m: 10, d: 8 },
    { name: '입동', lon: 225, monthOrder: 9, m: 11, d: 7 },
    { name: '대설', lon: 255, monthOrder: 10, m: 12, d: 7 }
  ];

  function sunLongitude(jd) {
    var T = (jd - 2451545.0) / 36525;
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    var Mr = M * Math.PI / 180;
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mr)
      + (0.019993 - 0.000101 * T) * Math.sin(2 * Mr)
      + 0.000289 * Math.sin(3 * Mr);
    var om = (125.04 - 1934.136 * T) * Math.PI / 180;
    var lam = L0 + C - 0.00569 - 0.00478 * Math.sin(om);
    return ((lam % 360) + 360) % 360;
  }
  function deltaTSeconds(y) {
    if (y >= 2010) return 69 + (y - 2020) * 0.4;
    if (y >= 2000) return 64 + (y - 2000) * 0.5;
    if (y >= 1990) return 57 + (y - 1990) * 0.7;
    if (y >= 1980) return 51 + (y - 1980) * 0.6;
    if (y >= 1970) return 40 + (y - 1970) * 1.1;
    if (y >= 1960) return 33 + (y - 1960) * 0.7;
    if (y >= 1950) return 29 + (y - 1950) * 0.4;
    return 24 - (1950 - y) * 0.12;
  }
  function findTermUTC(year, def) {
    var jd = Date.UTC(year, def.m - 1, def.d, 0) / 86400000 + 2440587.5 + 0.5;
    for (var i = 0; i < 8; i++) {
      var lam = sunLongitude(jd);
      var diff = ((def.lon - lam + 540) % 360) - 180;
      jd += diff / 0.9856473;
    }
    return (jd - 2440587.5) * 86400000 - deltaTSeconds(year) * 1000;
  }
  function termsOfYear(year) {
    var out = [];
    for (var i = 0; i < TERM_DEFS.length; i++) {
      var d = TERM_DEFS[i];
      out.push({ name: d.name, monthOrder: d.monthOrder, t: findTermUTC(year, d) });
    }
    return out;
  }

  function dayCycleIndex(y, m, d) {
    var n = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2000, 0, 1)) / 86400000);
    return ((54 + n) % 60 + 60) % 60; // 2000-01-01 = 무오(54)
  }
  function dayPillar(y, m, d) {
    var i = dayCycleIndex(y, m, d);
    return { index: i, stem: i % 10, branch: i % 12 };
  }
  function yearPillar(sajuYear) {
    var i = ((sajuYear - 4) % 60 + 60) % 60;
    return { stem: i % 10, branch: i % 12 };
  }
  function monthPillar(yearStem, monthOrder) {
    return { stem: ((yearStem % 5) * 2 + 2 + monthOrder) % 10, branch: (2 + monthOrder) % 12 };
  }
  function hourPillar(dayStem, hourBranch) {
    return { stem: ((dayStem % 5) * 2 + hourBranch) % 10, branch: hourBranch };
  }
  function relationOf(el, me) {
    var diff = (el - me + 5) % 5;
    if (diff === 0) return '비겁';
    if (diff === 1) return '식상';
    if (diff === 2) return '재성';
    if (diff === 3) return '관성';
    return '인성';
  }

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function pct(part, total) { return total > 0 ? Math.round(part / total * 100) : 0; }

  /* 사주 명식 계산 */
  function computeChart(input) {
    var y = +input.y, m = +input.m, d = +input.d;
    if (!y || !m || !d) return null;
    var isLunar = input.cal === 'lunar';
    var solar = isLunar ? lunarToSolar(y, m, d, !!input.leap) : { y: y, m: m, d: d };
    if (!solar) return null;
    // 양력 날짜 유효성
    var chk = new Date(Date.UTC(solar.y, solar.m - 1, solar.d));
    if (chk.getUTCFullYear() !== solar.y || chk.getUTCMonth() + 1 !== solar.m || chk.getUTCDate() !== solar.d) return null;

    var hasTime = input.hour !== null && input.hour !== undefined && input.hour !== '' && isFinite(+input.hour);
    var hour = hasTime ? +input.hour : 12;
    if (hasTime && (hour < 0 || hour > 23 || Math.floor(hour) !== hour)) return null;
    var gender = input.gender === 'M' || input.gender === 'F' ? input.gender : null;

    var utcMs = Date.UTC(solar.y, solar.m - 1, solar.d, hour, 0) - 9 * 3600000; // KST 기준
    // 23시(자시) 이후 출생은 다음 날 일진으로
    var dy = solar.y, dm = solar.m, dd = solar.d;
    if (hasTime && hour === 23) {
      var nx = new Date(Date.UTC(solar.y, solar.m - 1, solar.d + 1));
      dy = nx.getUTCFullYear(); dm = nx.getUTCMonth() + 1; dd = nx.getUTCDate();
    }
    var dp = dayPillar(dy, dm, dd);

    var terms = termsOfYear(solar.y);
    var ichun = terms[1].t;
    var sajuYear = utcMs >= ichun ? solar.y : solar.y - 1;
    var monthOrder = 10; // 子月
    if (utcMs >= terms[0].t) {
      for (var i = 0; i < terms.length; i++) {
        if (utcMs >= terms[i].t) monthOrder = terms[i].monthOrder; else break;
      }
    }
    var yp = yearPillar(sajuYear);
    var mp = monthPillar(yp.stem, monthOrder);
    var hp = null, hourBranch = null;
    if (hasTime) {
      hourBranch = Math.floor(((hour + 1) % 24) / 2);
      hp = hourPillar(dp.stem, hourBranch);
    }

    var pillars = [
      { pos: '년주', stem: yp.stem, branch: yp.branch, known: true },
      { pos: '월주', stem: mp.stem, branch: mp.branch, known: true },
      { pos: '일주', stem: dp.stem, branch: dp.branch, known: true },
      { pos: '시주', stem: hp ? hp.stem : null, branch: hp ? hp.branch : null, known: !!hp }
    ];

    // 오행 개수 (천간·지지 글자 전체)
    var elCount = [0, 0, 0, 0, 0];
    var godCount = { '비겁': 0, '식상': 0, '재성': 0, '관성': 0, '인성': 0 };
    var dayEl = STEM_EL[dp.stem];
    var totalLetters = 0, godTotal = 0;
    pillars.forEach(function (p) {
      if (!p.known) return;
      elCount[STEM_EL[p.stem]]++; elCount[BRANCH_EL[p.branch]]++;
      totalLetters += 2;
      // 일간(본인)을 뺀 나머지 글자로 십신 구성
      if (p.pos !== '일주') godCount[relationOf(STEM_EL[p.stem], dayEl)]++;
      godCount[relationOf(BRANCH_EL[p.branch], dayEl)]++;
      godTotal += (p.pos !== '일주') ? 2 : 1;
    });

    var elPct = elCount.map(function (c) { return pct(c, totalLetters); });
    var strongest = 0, weakest = 0, ci;
    for (ci = 1; ci < 5; ci++) {
      if (elCount[ci] > elCount[strongest]) strongest = ci;
      if (elCount[ci] < elCount[weakest]) weakest = ci;
    }
    var missing = [];
    for (ci = 0; ci < 5; ci++) if (elCount[ci] === 0) missing.push(ci);

    var godPct = {};
    GODS.forEach(function (g) { godPct[g] = godTotal > 0 ? Math.round(godCount[g] / godTotal * 100) : 0; });

    // 신강/신약: 나를 돕는 기운(비겁+인성) 비율
    var supportPct = godPct['비겁'] + godPct['인성'];
    var strongBody = supportPct >= 42;

    // 재물 그릇 지수
    var wealthRaw = 50
      + (godPct['재성'] - 15) * 0.9
      + (godPct['식상'] - 15) * 0.35
      + ((godPct['비겁'] + godPct['인성']) - 42) * 0.3;
    var wealthScore = Math.round(clamp(wealthRaw, 35, 95));

    // 부업 성향 순위
    var talents = TALENT_ORDER.map(function (k) {
      var god = TALENTS[k].god;
      return { key: k, god: god, pct: godPct[god] };
    }).sort(function (a, b) { return b.pct - a.pct || TALENT_ORDER.indexOf(a.key) - TALENT_ORDER.indexOf(b.key); });

    // 음력·양력 표기
    var lunarDate = isLunar
      ? { y: y, m: m, d: d, leap: !!input.leap }
      : solarToLunar(solar.y, solar.m, solar.d);

    return {
      input: { y: y, m: m, d: d, cal: isLunar ? 'lunar' : 'solar', leap: !!input.leap, hour: hasTime ? hour : null, gender: gender },
      solar: solar,
      lunar: lunarDate,
      hasTime: hasTime,
      hour: hasTime ? hour : null,
      gender: gender,
      pillars: pillars,
      dayStem: dp.stem,
      dayBranch: dp.branch,
      dayEl: dayEl,
      dayMaster: DAY_MASTER[dp.stem],
      elCount: elCount,
      elPct: elPct,
      totalLetters: totalLetters,
      strongest: strongest,
      weakest: weakest,
      missing: missing,
      godCount: godCount,
      godPct: godPct,
      godTotal: godTotal,
      supportPct: supportPct,
      strongBody: strongBody,
      wealthScore: wealthScore,
      talents: talents,
      monthOrder: monthOrder,
      sajuYear: sajuYear
    };
  }

  /* ============================================================
   * 4. 오늘의 운세 (오늘 일진과 명식의 관계로 계산)
   * ============================================================ */
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var HEAVEN_COMBINE = { 0: 5, 5: 0, 1: 6, 6: 1, 2: 7, 7: 2, 3: 8, 8: 3, 4: 9, 9: 4 };
  var HEAVEN_CLASH = { 0: 6, 6: 0, 1: 7, 7: 1, 2: 8, 8: 2, 3: 9, 9: 3 };
  var BRANCH_COMBINE = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
  var BRANCH_CLASH = [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]];
  var BRANCH_TRIAD = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];

  function inPairs(pairs, a, b) {
    for (var i = 0; i < pairs.length; i++) {
      if ((pairs[i][0] === a && pairs[i][1] === b) || (pairs[i][0] === b && pairs[i][1] === a)) return true;
    }
    return false;
  }
  function inTriad(a, b) {
    if (a === b) return false;
    for (var i = 0; i < BRANCH_TRIAD.length; i++) {
      if (BRANCH_TRIAD[i].indexOf(a) >= 0 && BRANCH_TRIAD[i].indexOf(b) >= 0) return true;
    }
    return false;
  }
  function starsOf(score) {
    if (score >= 88) return 5;
    if (score >= 74) return 4;
    if (score >= 60) return 3;
    if (score >= 46) return 2;
    return 1;
  }
  function gradeOf(score) {
    if (score >= 86) return { label: '대길', tone: 'ok', line: '흐름이 앞에서 당겨 주는 날' };
    if (score >= 76) return { label: '길', tone: 'ok', line: '기분 좋게 밀고 나가는 날' };
    if (score >= 63) return { label: '평온', tone: 'mid', line: '무난하게 흘러가는 날' };
    if (score >= 52) return { label: '잔잔', tone: 'warn', line: '속도보다 정리가 필요한 날' };
    return { label: '조심', tone: 'bad', line: '무리하지 말고 정비하는 날' };
  }

  function fortuneFor(chart, today) {
    var ty = today.y, tm = today.m, td = today.d;
    var tb = dayPillar(ty, tm, td);
    var tStemEl = STEM_EL[tb.stem], tBranchEl = BRANCH_EL[tb.branch];
    var me = chart.dayEl;
    var god = relationOf(tStemEl, me);

    var base = 64;
    if (tStemEl === chart.weakest) base += 9;
    if (tBranchEl === chart.weakest) base += 5;
    if (tStemEl === chart.strongest) base += 4;
    base += ({ '재성': 5, '식상': 4, '인성': 2, '비겁': 1, '관성': -2 })[god];
    if (HEAVEN_COMBINE[tb.stem] === chart.dayStem) base += 9;
    if (HEAVEN_CLASH[tb.stem] === chart.dayStem) base -= 10;
    if (inPairs(BRANCH_COMBINE, tb.branch, chart.dayBranch)) base += 8;
    else if (inPairs(BRANCH_CLASH, tb.branch, chart.dayBranch)) base -= 9;
    else if (inTriad(tb.branch, chart.dayBranch)) base += 6;

    var key = [chart.solar.y, chart.solar.m, chart.solar.d, chart.hasTime ? chart.hour : 'x', chart.gender || 'x'].join('-')
      + '|' + ty + '-' + tm + '-' + td;
    var rnd = makeRng(hashStr(key));
    base += Math.floor(rnd() * 7) - 3;
    base = Math.round(clamp(base, 42, 97));

    var money = Math.round(clamp(base + ({ '재성': 10, '식상': 6, '인성': 2, '비겁': 0, '관성': -3 })[god] + Math.floor(rnd() * 9) - 4, 30, 99));
    var work = Math.round(clamp(base + ({ '관성': 8, '식상': 7, '비겁': 4, '인성': 3, '재성': -1 })[god] + Math.floor(rnd() * 9) - 4, 30, 99));
    var relation = Math.round(clamp(base + ({ '비겁': 8, '인성': 7, '식상': 5, '재성': 1, '관성': -2 })[god] + Math.floor(rnd() * 9) - 4, 30, 99));

    var grade = gradeOf(base);
    var topKey = chart.talents[0].key;
    var topTalent = TALENTS[topKey];

    var msgHigh = [
      '오늘은 흐름이 등 뒤를 받쳐 주는 날이에요. 미뤄 둔 일 하나를 오전에 끝내면 하루가 가볍게 풀립니다.',
      '작은 실행이 생각보다 크게 돌아오는 날이에요. 등록·발행·정산처럼 ‘끝내는 일’ 하나에 집중해 보세요.'
    ];
    var msgMid = [
      '크게 벌이기보다 쌓아 두기 좋은 날이에요. 숫자를 확인하고 다음 한 주의 순서를 정해 두면 충분합니다.',
      '평범하지만 안정적인 흐름이에요. 익숙한 루틴을 지키면 저절로 결과가 따라옵니다.'
    ];
    var msgLow = [
      '속도보다 정리가 필요한 날이에요. 무리한 지출·계약은 하루 미루고, 장부·재고·할 일부터 맞춰 보세요.',
      '기운이 잔잔한 날이에요. 새로운 걸 벌이기보다 쉬어 가며 체력을 채우고, 내일 할 일 세 가지만 적어 두세요.'
    ];
    var pick = base >= 76 ? msgHigh[Math.floor(rnd() * msgHigh.length)]
      : base >= 63 ? msgMid[Math.floor(rnd() * msgMid.length)]
        : msgLow[Math.floor(rnd() * msgLow.length)];
    var msg = pick + ' ' + topTalent.action;

    // 행운 (부족한 오행과 오늘의 지지 기운을 섞어 결정)
    var luckEl = rnd() < 0.5 ? chart.weakest : tBranchEl;
    var le = ELEMENTS[luckEl];
    var col = le.colors[rnd() < 0.5 ? 0 : 1];
    var num = le.nums[rnd() < 0.5 ? 0 : 1];

    return {
      date: { y: ty, m: tm, d: td, dow: new Date(Date.UTC(ty, tm - 1, td)).getUTCDay() },
      pillar: tb,
      god: god,
      todayEl: tStemEl,
      todayBranchEl: tBranchEl,
      score: base,
      grade: grade,
      money: money,
      work: work,
      relation: relation,
      moneyStars: starsOf(money),
      msg: msg,
      luckEl: luckEl,
      color: col,
      number: num,
      dir: le.dir,
      time: le.time,
      item: le.item,
      elInfo: le
    };
  }

  /* ============================================================
   * 5. 표시용 헬퍼
   * ============================================================ */
  function elClass(el) { return 'el-' + EL_KEYS[el]; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function pillarHanja(p) {
    if (!p.known) return '—';
    return STEMS_HANJA[p.stem] + BRANCHES_HANJA[p.branch];
  }
  function pillarKo(p) {
    if (!p.known) return '모름';
    return STEMS[p.stem] + BRANCHES[p.branch];
  }
  function chartSummaryText(chart, fortune) {
    var lines = [];
    lines.push('[AutoRich 무료 사주·오늘의 운세]');
    var birth = chart.input.cal === 'lunar'
      ? '음력 ' + chart.input.y + '.' + pad2(chart.input.m) + '.' + pad2(chart.input.d) + (chart.input.leap ? '(윤달)' : '') + ' → 양력 ' + chart.solar.y + '.' + pad2(chart.solar.m) + '.' + pad2(chart.solar.d)
      : '양력 ' + chart.solar.y + '.' + pad2(chart.solar.m) + '.' + pad2(chart.solar.d);
    lines.push(birth + ' · ' + (chart.gender === 'M' ? '남성' : chart.gender === 'F' ? '여성' : '성별 미입력') + ' · ' + (chart.hasTime ? chart.hour + '시생' : '시간 모름'));
    lines.push('사주: ' + chart.pillars.map(function (p) { return p.pos + ' ' + (p.known ? STEMS[p.stem] + BRANCHES[p.branch] + '(' + pillarHanja(p) + ')' : '모름'); }).join(' · '));
    lines.push('일간: ' + STEMS[chart.dayStem] + EL_NAMES[chart.dayEl] + '(' + STEMS_HANJA[chart.dayStem] + EL_HANJA[chart.dayEl] + ') · ' + chart.dayMaster.title + ' — ' + chart.dayMaster.keyword);
    lines.push('오행: ' + ELEMENTS.map(function (e, i) { return e.name + ' ' + chart.elCount[i] + '개(' + chart.elPct[i] + '%)'; }).join(' / '));
    lines.push('부족한 기운: ' + ELEMENTS[chart.weakest].name + ' · 강한 기운: ' + ELEMENTS[chart.strongest].name);
    lines.push('재물 그릇 지수: ' + chart.wealthScore + '점 · 부업 성향 1순위: ' + TALENTS[chart.talents[0].key].name + '(' + chart.talents[0].pct + '%)');
    if (fortune) {
      lines.push('오늘(' + fortune.date.m + '월 ' + fortune.date.d + '일) ' + STEMS[fortune.pillar.stem] + BRANCHES[fortune.pillar.branch] + '일 · 운세 ' + fortune.score + '점(' + fortune.grade.label + ') · 재물운 ' + fortune.moneyStars + '/5');
      lines.push('행운 컬러: ' + fortune.color[0] + ' · 행운 숫자: ' + fortune.number + ' · 방향: ' + fortune.dir + ' · 시간: ' + fortune.time);
    }
    lines.push('https://autorich.kr/saju');
    return lines.join('\n');
  }

  var CORE = {
    computeChart: computeChart,
    fortuneFor: fortuneFor,
    dayPillar: dayPillar,
    yearPillar: yearPillar,
    monthPillar: monthPillar,
    hourPillar: hourPillar,
    lunarToSolar: lunarToSolar,
    solarToLunar: solarToLunar,
    lunarLeapMonth: lunarLeapMonth,
    lunarMonthDays: lunarMonthDays,
    termsOfYear: termsOfYear,
    chartSummaryText: chartSummaryText,
    ELEMENTS: ELEMENTS,
    TALENTS: TALENTS,
    DAY_MASTER: DAY_MASTER,
    STEMS: STEMS,
    BRANCHES: BRANCHES
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = CORE;
  root.ARSaju = CORE;

  if (typeof document === 'undefined') return;

  /* ============================================================
   * 6. 화면(UI)
   * ============================================================ */
  var state = { cal: 'solar', gender: null, lastChart: null, lastFortune: null };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function kstToday() {
    var d = new Date(Date.now() + 9 * 3600000);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
  }
  function daysInSolarMonth(y, m) {
    if (!y) y = 2000;
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  }

  function buildYearOptions() {
    var sel = $('birthYear');
    if (!sel) return;
    var nowY = kstToday().y;
    var html = '<option value="">년도</option>';
    for (var y = nowY; y >= 1900; y--) html += '<option value="' + y + '">' + y + '년</option>';
    sel.innerHTML = html;
    var msel = $('birthMonth');
    var mhtml = '<option value="">월</option>';
    for (var m = 1; m <= 12; m++) mhtml += '<option value="' + m + '">' + m + '월</option>';
    msel.innerHTML = mhtml;
  }

  function refreshDayOptions(keepValue) {
    var y = +($('birthYear').value || 0), m = +($('birthMonth').value || 0);
    var daySel = $('birthDay');
    var prev = keepValue ? daySel.value : '';
    var max = 31;
    if (m) {
      if (state.cal === 'lunar' && y >= 1900 && y <= 2050) {
        var isLeap = $('birthLeap') && $('birthLeap').checked && lunarLeapMonth(y) === m;
        max = lunarMonthDays(y, m, isLeap);
      } else if (state.cal === 'lunar') {
        max = 30;
      } else {
        max = daysInSolarMonth(y, m);
      }
    }
    var html = '<option value="">일</option>';
    for (var d = 1; d <= max; d++) html += '<option value="' + d + '">' + d + '일</option>';
    daySel.innerHTML = html;
    if (prev && +prev <= max) daySel.value = prev;
  }

  function refreshLeapUI() {
    var field = $('leapField');
    if (!field) return;
    if (state.cal !== 'lunar') { field.hidden = true; return; }
    field.hidden = false;
    var y = +($('birthYear').value || 0);
    var cb = $('birthLeap'), hint = $('leapHint');
    if (!y) { hint.textContent = '음력 생일이 윤달이면 체크하세요. (예: 윤2월생)'; cb.disabled = false; cb.checked = false; return; }
    if (y < 1900 || y > 2050) { hint.textContent = '음력 변환은 1900~2050년 출생까지 지원합니다.'; cb.disabled = true; cb.checked = false; return; }
    var lp = lunarLeapMonth(y);
    if (lp > 0) {
      hint.textContent = y + '년은 윤' + lp + '월이 있는 해예요. 윤달에 태어났다면 체크하세요.';
      cb.disabled = false;
    } else {
      hint.textContent = y + '년은 윤달이 없는 해예요.';
      cb.disabled = true; cb.checked = false;
    }
  }

  function readForm() {
    var y = $('birthYear').value, m = $('birthMonth').value, d = $('birthDay').value;
    var h = $('birthHour').value;
    return {
      y: y, m: m, d: d,
      cal: state.cal,
      leap: $('birthLeap') && $('birthLeap').checked,
      hour: h === '' ? null : +h,
      gender: state.gender
    };
  }

  function buildShareParams(inp) {
    var p = [];
    p.push('cal=' + (inp.cal === 'lunar' ? 'lunar' : 'solar'));
    p.push('y=' + inp.y); p.push('m=' + inp.m); p.push('d=' + inp.d);
    if (inp.cal === 'lunar' && inp.leap) p.push('leap=1');
    if (inp.hour !== null && inp.hour !== undefined) p.push('h=' + inp.hour);
    if (inp.gender) p.push('g=' + inp.gender);
    return p.join('&');
  }
  function currentShareUrl() {
    var inp = readForm();
    return location.origin + '/saju?' + buildShareParams(inp);
  }

  function starsHtml(n) {
    var s = '';
    for (var i = 1; i <= 5; i++) s += '<span class="' + (i <= n ? 'on' : '') + '">★</span>';
    return s;
  }

  function render(chart, fortune) {
    var dm = chart.dayMaster;
    var el = ELEMENTS[chart.dayEl];

    $('sajuEmpty').hidden = true;
    $('sajuSummary').hidden = false;
    $('sajuDetail').hidden = false;

    // 요약 히어로
    $('sumV').innerHTML = STEMS[chart.dayStem] + EL_NAMES[chart.dayEl] + '(' + STEMS_HANJA[chart.dayStem] + EL_HANJA[chart.dayEl] + ') · ' + esc(dm.title);
    $('sumSub').textContent = dm.keyword + ' — ' + dm.strength;
    var birthLine = chart.input.cal === 'lunar'
      ? '음력 ' + chart.input.y + '.' + pad2(chart.input.m) + '.' + pad2(chart.input.d) + (chart.input.leap ? '(윤달)' : '') + ' → 양력 ' + chart.solar.y + '.' + pad2(chart.solar.m) + '.' + pad2(chart.solar.d)
      : '양력 ' + chart.solar.y + '.' + pad2(chart.solar.m) + '.' + pad2(chart.solar.d);
    if (chart.input.cal !== 'lunar' && chart.lunar) {
      birthLine += ' · 음력 ' + pad2(chart.lunar.m) + '.' + pad2(chart.lunar.d) + (chart.lunar.leap ? '(윤달)' : '');
    }
    birthLine += ' · ' + (chart.gender === 'M' ? '남성' : chart.gender === 'F' ? '여성' : '성별 미입력');
    birthLine += ' · ' + (chart.hasTime ? chart.hour + '시생' : '시간 모름(시주 제외)');
    $('sumNote').textContent = birthLine;

    // 사주팔자 4주
    var ph = '';
    chart.pillars.forEach(function (p) {
      if (!p.known) {
        ph += '<div class="pillar off"><span class="p-pos">시주</span><span class="p-gan">—</span><span class="p-ji">—</span><span class="p-el">시간 모름</span></div>';
      } else {
        var se = STEM_EL[p.stem], be = BRANCH_EL[p.branch];
        ph += '<div class="pillar">'
          + '<span class="p-pos">' + p.pos + '</span>'
          + '<span class="p-gan ' + elClass(se) + '">' + STEMS[p.stem] + '</span>'
          + '<span class="p-ji ' + elClass(be) + '">' + BRANCHES[p.branch] + '</span>'
          + '<span class="p-el">' + EL_NAMES[se] + ' · ' + EL_NAMES[be] + '</span>'
          + '<span class="p-hanja">' + pillarHanja(p) + '</span>'
          + '</div>';
      }
    });
    $('sumPillars').innerHTML = ph;

    // 오행 밸런스
    var bars = '';
    for (var i = 0; i < 5; i++) {
      var e = ELEMENTS[i];
      var w = Math.round(chart.elCount[i] / Math.max(1, Math.max.apply(null, chart.elCount)) * 100);
      bars += '<div class="el-row' + (chart.elCount[i] === 0 ? ' zero' : '') + '">'
        + '<span class="el-name ' + elClass(i) + '"><b>' + e.name + '</b><small>' + e.hanja + ' · ' + e.theme + '</small></span>'
        + '<span class="el-meter"><i style="width:' + (chart.elCount[i] === 0 ? 4 : w) + '%;background:' + e.color + '"></i></span>'
        + '<span class="el-cnt">' + chart.elCount[i] + '개 <small>' + chart.elPct[i] + '%</small></span>'
        + '</div>';
    }
    $('elBars').innerHTML = bars;
    $('elStrongName').textContent = ELEMENTS[chart.strongest].name + '(' + ELEMENTS[chart.strongest].hanja + ')';
    $('elWeakName').textContent = ELEMENTS[chart.weakest].name + '(' + ELEMENTS[chart.weakest].hanja + ')';
    $('elStrongTxt').textContent = ELEMENTS[chart.strongest].strong;
    $('elWeakTxt').textContent = ELEMENTS[chart.weakest].weak;
    var spread = '';
    if (chart.missing.length >= 2) spread = '이 사주에는 ' + chart.missing.map(function (x) { return ELEMENTS[x].name; }).join('·') + ' 기운이 아예 없어, 강한 기운에 쏠리기 쉬운 편이에요. 부족한 기운을 의식적으로 채워 주면 균형이 잡힙니다.';
    else if (chart.missing.length === 1) spread = ELEMENTS[chart.missing[0]].name + ' 기운이 비어 있어요. 아래 보완 팁을 생활 속에 하나만 넣어도 기분의 기복이 줄어듭니다.';
    else spread = '다섯 오행이 모두 있어 기본은 고루 갖춘 편이에요. 강한 기운은 살리고 부족한 기운은 생활 습관으로 보완하면 좋습니다.';
    $('elBalanceTxt').textContent = spread;

    // 일간 성향
    $('dmTitle').textContent = STEMS[chart.dayStem] + EL_NAMES[chart.dayEl] + ' · ' + dm.title + ' — ' + dm.keyword;
    $('dmDesc').textContent = dm.desc;
    $('dmStrength').textContent = dm.strength;
    $('dmCaution').textContent = dm.caution;
    $('dmFit').textContent = dm.fit;
    $('dmBody').textContent = chart.strongBody
      ? '나를 돕는 기운이 ' + chart.supportPct + '%로 단단한 편(신강). 주도적으로 밀어붙이는 힘은 좋지만 독주하면 지치기 쉬워요. 동료·시스템·콘텐츠에 힘을 나눌 때 재물 그릇이 커집니다.'
      : '나를 돕는 기운이 ' + chart.supportPct + '%로 차분한 편(신약). 혼자 다 벌이려 하기보다 검증된 플랫폼·파트너·콘텐츠에 올라타면 안정적으로 커집니다.';

    // 재물 그릇 지수
    $('wealthScore').textContent = chart.wealthScore + '점';
    $('wealthBar').style.width = chart.wealthScore + '%';
    var wr = chart.wealthScore >= 82 ? '재물 그릇이 큰 편'
      : chart.wealthScore >= 68 ? '탄탄하게 키우는 형'
        : chart.wealthScore >= 54 ? '균형형 — 꾸준함이 무기'
          : '차분히 키워가는 형';
    $('wealthRate').textContent = wr;
    $('wealthDesc').textContent = '재물·판매를 뜻하는 재성 기운이 사주에 ' + chart.godPct['재성'] + '%, 결과물을 내는 식상 기운이 ' + chart.godPct['식상'] + '% 있어요. '
      + (chart.godPct['재성'] >= 25 ? '돈의 흐름을 읽는 감각이 좋아 직접 사고파는 일에서 강점을 보입니다.'
        : chart.godPct['재성'] >= 12 ? '재물 감각은 평균 이상이에요. 수익이 들어오면 일부를 떼어 두는 습관이 그릇을 키웁니다.'
          : '재성 기운이 많지 않아 큰돈을 빨리 굴리기보다, 한 가지 수익원을 오래 키우는 쪽이 유리합니다.');

    // 부업 성향 카드 (상위 3개)
    var tc = '';
    chart.talents.slice(0, 3).forEach(function (t, idx) {
      var info = TALENTS[t.key];
      var links = info.links.map(function (l) { return '<a href="' + l[0] + '">' + esc(l[1]) + ' →</a>'; }).join('');
      tc += '<div class="talent-card' + (idx === 0 ? ' top' : '') + '">'
        + '<div class="tc-head"><span class="tc-icon" aria-hidden="true">' + info.icon + '</span>'
        + '<div><b>' + esc(info.name) + '</b>' + (idx === 0 ? '<span class="badge ok">1순위</span>' : '<span class="badge warn">' + (idx + 1) + '순위</span>')
        + '<div class="tc-pct">사주 내 ' + esc(info.god) + ' 기운 <b>' + t.pct + '%</b></div></div></div>'
        + '<div class="tc-bar"><i style="width:' + Math.max(8, t.pct) + '%"></i></div>'
        + '<p>' + esc(info.desc) + '</p>'
        + '<p class="tc-fit"><b>잘 맞는 분야</b> ' + esc(info.fit) + '</p>'
        + '<div class="act-links">' + links + '</div>'
        + '</div>';
    });
    $('talentCards').innerHTML = tc;

    var gb = '';
    chart.talents.forEach(function (t) {
      var info = TALENTS[t.key];
      gb += '<div class="god-row"><span class="god-name">' + esc(info.god) + ' <small>' + esc(info.name) + '</small></span>'
        + '<span class="el-meter"><i style="width:' + Math.max(3, t.pct) + '%;background:var(--brand)"></i></span>'
        + '<span class="god-cnt">' + t.pct + '%</span></div>';
    });
    $('godBars').innerHTML = gb;

    // 오늘의 운세
    var t = fortune;
    $('todayLine').textContent = t.date.y + '년 ' + t.date.m + '월 ' + t.date.d + '일 (' + DOWS[t.date.dow] + ') · 오늘의 일진 ' + STEMS[t.pillar.stem] + BRANCHES[t.pillar.branch] + '(' + STEMS_HANJA[t.pillar.stem] + BRANCHES_HANJA[t.pillar.branch] + ')일 · '
      + EL_NAMES[t.todayEl] + ' 기운';
    $('todayScore').textContent = t.score + '점';
    var gb2 = $('todayGrade');
    gb2.textContent = t.grade.label;
    gb2.className = 'badge ' + (t.grade.tone === 'ok' ? 'ok' : t.grade.tone === 'bad' ? 'bad' : 'warn');
    $('todayGradeLine').textContent = t.grade.line + ' — ' + t.god + ' 기운이 들어오는 날';
    $('todayBar').style.width = t.score + '%';
    $('scoreMoney').innerHTML = '<b>' + t.money + '점</b> <span class="fstars" aria-label="별점 5점 만점에 ' + t.moneyStars + '점">' + starsHtml(t.moneyStars) + '</span>';
    $('scoreWork').innerHTML = '<b>' + t.work + '점</b> <span class="fstars" aria-label="별점 5점 만점에 ' + starsOf(t.work) + '점">' + starsHtml(starsOf(t.work)) + '</span>';
    $('scoreRel').innerHTML = '<b>' + t.relation + '점</b> <span class="fstars" aria-label="별점 5점 만점에 ' + starsOf(t.relation) + '점">' + starsHtml(starsOf(t.relation)) + '</span>';
    $('todayMsg').textContent = t.msg;

    var sw = $('luckSwatch');
    sw.style.background = t.color[1];
    $('luckColorName').textContent = t.color[0];
    $('luckColorEl').textContent = ELEMENTS[t.luckEl].name + '(' + ELEMENTS[t.luckEl].hanja + ') 기운';
    $('luckNumber').textContent = t.number;
    $('luckDir').textContent = t.dir;
    $('luckTime').textContent = t.time;
    $('luckItem').textContent = t.item;
  }

  function showError(msg) {
    var box = $('sajuErr');
    if (!box) return;
    if (!msg) { box.hidden = true; box.textContent = ''; return; }
    box.hidden = false;
    box.textContent = msg;
  }

  function validate(inp) {
    if (!inp.y || !inp.m || !inp.d) return '생년월일을 모두 선택해 주세요.';
    var y = +inp.y, m = +inp.m, d = +inp.d;
    var today = kstToday();
    if (inp.cal === 'solar') {
      if (y > today.y || (y === today.y && (m > today.m || (m === today.m && d > today.d)))) return '생년월일이 오늘보다 미래예요. 다시 확인해 주세요.';
    } else {
      if (y < 1900 || y > 2050) return '음력 변환은 1900~2050년 출생까지 지원합니다.';
      var lp = lunarLeapMonth(y);
      if (inp.leap && lp !== m) return y + '년에는 윤' + m + '월이 없어요. 윤달 체크를 풀거나 달을 다시 골라 주세요.';
      if (d > lunarMonthDays(y, m, inp.leap)) return '음력 ' + y + '년 ' + (inp.leap ? '윤' : '') + m + '월은 ' + lunarMonthDays(y, m, inp.leap) + '일까지예요. 날짜를 확인해 주세요.';
    }
    if (!inp.gender) return '성별을 선택해 주세요. (성향 문구와 행운 조합에 반영됩니다)';
    return '';
  }

  function run(opts) {
    opts = opts || {};
    var inp = readForm();
    var err = validate(inp);
    if (err) {
      if (opts.strict) { showError(err); }
      return false;
    }
    var chart = computeChart(inp);
    if (!chart) { if (opts.strict) showError('생년월일을 해석할 수 없어요. 날짜를 다시 확인해 주세요.'); return false; }
    showError('');
    var today = kstToday();
    var fortune = fortuneFor(chart, today);
    state.lastChart = chart; state.lastFortune = fortune;
    render(chart, fortune);
    try { history.replaceState(null, '', '/saju?' + buildShareParams(inp)); } catch (e) {}
    if (opts.scroll) {
      var target = $('sajuSummary');
      if (target && target.scrollIntoView) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    return true;
  }

  function setSeg(containerId, attr, value) {
    var box = $(containerId);
    if (!box) return;
    var btns = box.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute(attr) === String(value);
      btns[i].classList.toggle('on', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function copyText(text, btn) {
    var done = function () {
      if (!btn) return;
      var old = btn.getAttribute('data-label') || btn.textContent;
      btn.setAttribute('data-label', old);
      btn.textContent = '복사했어요';
      setTimeout(function () { btn.textContent = old; }, 1600);
    };
    var fail = function () {
      if (btn) { btn.textContent = '복사가 안 되면 주소창의 링크를 복사해 주세요'; }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done, fail); });
    } else {
      fallbackCopy(text, done, fail);
    }
  }
  function fallbackCopy(text, done, fail) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { fail(); }
    document.body.removeChild(ta);
  }

  function shareResult(btn) {
    if (!state.lastChart) return;
    var url = currentShareUrl();
    var f = state.lastFortune;
    var txt = '내 사주: ' + STEMS[state.lastChart.dayStem] + EL_NAMES[state.lastChart.dayEl] + ' · ' + state.lastChart.dayMaster.title
      + ' — 부업 성향 ' + TALENTS[state.lastChart.talents[0].key].name
      + (f ? ', 오늘 운세 ' + f.score + '점(' + f.grade.label + '), 행운 컬러 ' + f.color[0] : '');
    if (navigator.share) {
      navigator.share({ title: 'AutoRich 무료 사주·오늘의 운세', text: txt, url: url }).catch(function () {});
    } else {
      copyText(url, btn);
    }
  }

  function resetForm() {
    state.gender = null;
    state.lastChart = null; state.lastFortune = null;
    setSeg('genderSeg', 'data-gender', '');
    $('birthYear').value = ''; $('birthMonth').value = '';
    if ($('birthLeap')) $('birthLeap').checked = false;
    $('birthHour').value = '';
    refreshLeapUI();
    refreshDayOptions(false);
    showError('');
    $('sajuSummary').hidden = true;
    $('sajuDetail').hidden = true;
    $('sajuEmpty').hidden = false;
    try { history.replaceState(null, '', '/saju'); } catch (e) {}
    var form = $('sajuForm');
    if (form && form.scrollIntoView) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    var y = $('birthYear'); if (y) y.focus();
  }

  function autoRun() {
    // 입력이 모두 갖춰지면 결과를 바로 갱신 (버튼을 누르지 않아도 자동 계산)
    var err = validate(readForm());
    if (!err) { run({}); return; }
    if (state.lastChart) {
      // 날짜가 더 이상 유효하지 않으면 이전 결과를 숨겨 혼동을 막는다
      state.lastChart = null; state.lastFortune = null;
      $('sajuSummary').hidden = true; $('sajuDetail').hidden = true; $('sajuEmpty').hidden = false;
      showError(err === '생년월일을 모두 선택해 주세요.' ? '' : err);
    }
  }

  function init() {
    if (!$('sajuForm')) return;
    buildYearOptions();
    refreshDayOptions(false);
    refreshLeapUI();

    var form = $('sajuForm');
    form.addEventListener('submit', function (e) { e.preventDefault(); run({ strict: true, scroll: true }); });

    var calSeg = $('calSeg');
    calSeg.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-cal]') : null;
      if (!b) return;
      state.cal = b.getAttribute('data-cal');
      setSeg('calSeg', 'data-cal', state.cal);
      if ($('birthLeap')) $('birthLeap').checked = false;
      refreshLeapUI();
      refreshDayOptions(true);
      autoRun();
    });

    var gSeg = $('genderSeg');
    gSeg.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-gender]') : null;
      if (!b) return;
      state.gender = b.getAttribute('data-gender');
      setSeg('genderSeg', 'data-gender', state.gender);
      autoRun();
    });

    ['birthYear', 'birthMonth'].forEach(function (id) {
      $(id).addEventListener('change', function () {
        refreshLeapUI();
        refreshDayOptions(true);
        autoRun();
      });
    });
    $('birthLeap').addEventListener('change', function () { refreshDayOptions(true); autoRun(); });
    $('birthDay').addEventListener('change', function () { autoRun(); });
    $('birthHour').addEventListener('change', function () { autoRun(); });

    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'reset') resetForm();
      else if (act === 'share') shareResult(b);
      else if (act === 'copy-link') copyText(currentShareUrl(), b);
      else if (act === 'copy-text') copyText(state.lastChart ? chartSummaryText(state.lastChart, state.lastFortune) : '', b);
    });

    // 공유 링크로 들어온 경우: 주소의 값을 폼에 채우고 바로 계산
    var q = new URLSearchParams(location.search);
    if (q.has('y') && q.has('m') && q.has('d')) {
      var cal = q.get('cal') === 'lunar' ? 'lunar' : 'solar';
      state.cal = cal; setSeg('calSeg', 'data-cal', cal);
      var y = q.get('y'), m = q.get('m'), d = q.get('d');
      if ($('birthYear').querySelector('option[value="' + y + '"]')) $('birthYear').value = y;
      if (+m >= 1 && +m <= 12) $('birthMonth').value = m;
      refreshLeapUI();
      if (q.get('leap') === '1' && $('birthLeap') && !$('birthLeap').disabled) $('birthLeap').checked = true;
      refreshDayOptions(false);
      if (d) $('birthDay').value = d;
      if (q.has('h') && +q.get('h') >= 0 && +q.get('h') <= 23) $('birthHour').value = q.get('h');
      var g = q.get('g');
      if (g === 'M' || g === 'F') { state.gender = g; setSeg('genderSeg', 'data-gender', g); }
      if (!validate(readForm())) run({});
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : this);
