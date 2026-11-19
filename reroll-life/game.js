'use strict';
/* =====================================================================
   Reroll Life — 회귀하면 다른 인생
   방치형 성장 + 분기 선택(리롤) + 엔딩 + 회귀
   ===================================================================== */

/* ------------------------- 밸런스 ------------------------- */
const BAL = {
  baseTap: 10,
  growth: 1.15,                 // 같은 돈벌이를 살 때마다 가격 ×1.15
  t1: 1e4, t2: 5e7, t3: 1e10,   // 선택 1/2/3 이 열리는 이번 생 누적 수익
  goal: 1e12,                   // 엔딩 목표
  lifeScale: 8,                 // 엔딩을 볼 때마다 다음 생 목표 ×8
  stoneDiv: 1e9,                // 회귀석 = 세제곱근(이번 생 수익 / stoneDiv)
  stonePct: 0.10,               // 회귀석 1개당 모든 수익 +10%
  offlineCap: 8 * 3600,
  offlineRate: 0.5,
  milestones: [10, 25, 50, 100, 150, 200, 300, 400, 500],
  genUpCostMul: 25, genUpNeed: 5,
};

const RARITY = {
  common: { name: '일반', mult: 1, stone: 1.5 },
  rare:   { name: '희귀', mult: 2, stone: 2 },
  legend: { name: '전설', mult: 4, stone: 3 },
};

/* ------------------------- 데이터 ------------------------- */
const COMMON_GENS = [
  { id: 'c1', icon: '🛒', name: '엄마 심부름',   cost: 50,   rate: 3,   desc: '거스름돈은 내 거.',        up: '심부름 앱 설치' },
  { id: 'c2', icon: '📦', name: '중고거래 중독', cost: 600,  rate: 25,  desc: '요즘은 엄마 물건도 판다.', up: '매너온도 99도 달성' },
  { id: 'c3', icon: '🪙', name: '동전 탐지기',   cost: 7000, rate: 180, desc: '놀이터 모래사장의 지배자.', up: '탐지기에 안테나 추가' },
];
const ROUTE_COST = [[8e4, 1000], [1.2e6, 9000], [1.8e7, 7e4], [3e8, 5e5], [5e9, 4e6], [8e10, 3e7]];

const ROUTES = {
  youtube: {
    name: '유튜버', icon: '🎥', color: '#e03131',
    gens: [
      ['🤳', '셀카봉 하나',        '화질은 감성으로 커버.',               '셀카봉 2단 연장'],
      ['🐱', '편집자 고양이',      '컷 편집을 발로 한다. 진짜 발로.',     '고양이 츄르 결재'],
      ['🎙️', '장비 풀세트 (할부)', '할부가 끝나기 전에 떡상해야 한다.',   '조명 하나 더'],
      ['📝', 'MCN 계약',           '계약서를 안 읽고 사인했다.',          '계약서 드디어 읽음'],
      ['📈', '알고리즘 기우제',    '매일 밤 알고리즘 신에게 절한다.',     '썸네일에 놀란 표정'],
      ['🛸', '우주 생방송',        '전파 지연 3일. 그래도 시청자 폭발.',  '외계인 구독 이벤트'],
    ],
    c1: [
      { icon: '🍜', title: '먹방 유튜버가 되기로 했다',    eff: { all: 1.5 } },
      { icon: '🎮', title: '게임 유튜버가 되기로 했다',    eff: { tap: 2 } },
      { icon: '🎧', title: 'ASMR 유튜버 (숨소리만 녹음)', eff: { cash: 300 } },
    ],
    c2: [
      { icon: '😱', title: '어그로 썸네일 장인',     eff: { tap: 3 } },
      { icon: '🤝', title: '구독자와 전원 맞팔',     eff: { all: 2 } },
      { icon: '🐈', title: '고양이를 메인 출연자로', eff: { gen: 'youtube2', mult: 5 } },
      { icon: '💊', title: '수상한 건강식품 협찬',   eff: { cash: 600 } },
    ],
    fate: {
      good: [{ icon: '✍️', title: '정직하게 콘텐츠를 만든다' }, { icon: '💌', title: '구독자에게 손편지를 쓴다' }],
      bad:  [{ icon: '🔥', title: '조회수를 위해 뭐든 한다' },  { icon: '➡️', title: '썸네일에 빨간 화살표 100개' }],
    },
    endings: {
      good: { icon: '🏆', title: '구독자 100억 명', text: '구독자가 100억 명을 돌파했다. 지구 인구보다 많은데 누가 구독한 건지는 아무도 모른다. 당신은 "구독, 좋아요, 알림 설정"이라는 유언을 남기고 전설이 되었다.' },
      bad:  { icon: '🌀', title: '알고리즘에 먹힘', text: '조회수를 위해 모든 것을 했다. 정신을 차려 보니 당신 자신이 알고리즘이 되어 있었다. 지금도 어딘가에서 누군가에게 "이 영상 어때요?"를 띄우고 있다.' },
    },
    lines: ['구독 좋아요 알림설정!', '이거 완전 썸네일각', '오늘 콘텐츠는 나 자신', '편집은 고양이가 함'],
    offline: '편집자 고양이가 밤새 영상을 올렸습니다. 대부분 발바닥 클로즈업입니다.',
  },
  pigeon: {
    name: '비둘기 사업가', icon: '🐦', color: '#5c7cfa',
    gens: [
      ['🐦', '동전 줍는 비둘기', '길바닥 동전을 물어온다. 가끔 빵 부스러기도.', '비둘기 간식 업그레이드'],
      ['🍞', '빵 부스러기 은행', '이자는 부스러기로 지급.',                     '부스러기 금리 인상'],
      ['📮', '비둘기 택배',      '배송 중 30%는 연애하러 감.',                  '연애 금지 서약서'],
      ['🎓', '비둘기 사관학교',  '졸업 시험: 사람 머리 위에 정확히 착륙.',      '교관 비둘기 영입'],
      ['✈️', '비둘기 항공',      '기내식은 팝콘. 승객도 먹을 수 있음.',         '비즈니스석(나뭇가지) 도입'],
      ['🌍', '국제 비둘기 연합', 'UN보다 회원국이 많다.',                       '비둘기 공용어 제정'],
    ],
    c1: [
      { icon: '🗣️', title: '비둘기에게 말을 걸었다. 대답했다.', eff: { all: 1.5 } },
      { icon: '🗳️', title: '공원 비둘기 반장 선거 출마',        eff: { tap: 2 } },
      { icon: '🌽', title: '비둘기 사료 공동구매',              eff: { cash: 300 } },
    ],
    c2: [
      { icon: '✊', title: '비둘기 노조와 단체협약', eff: { all: 2 } },
      { icon: '🎵', title: '구구구 화법 마스터',     eff: { tap: 3 } },
      { icon: '💔', title: '택배 비둘기 연애 금지',  eff: { gen: 'pigeon3', mult: 5 } },
      { icon: '👗', title: '비둘기 패션쇼 개최',     eff: { cash: 600 } },
    ],
    fate: {
      good: [{ icon: '🤝', title: '비둘기와 의형제를 맺는다' }, { icon: '📛', title: '모든 비둘기에게 이름을 지어준다' }],
      bad:  [{ icon: '✂️', title: '비둘기 월급을 빵 반 조각으로 깎는다' }, { icon: '🍗', title: '비둘기 몰래 닭강정을 먹는다' }],
    },
    endings: {
      good: { icon: '🏛️', title: '비둘기 공화국 건국', text: '마침내 비둘기 공화국이 건국되었다. 국기는 빵 부스러기, 국가는 "구구구". 당신은 만장일치(구구구)로 종신 비둘기 대통령에 추대되었다.' },
      bad:  { icon: '🥖', title: '비둘기 노조에 쫓겨남', text: '비둘기 노조가 총파업을 선언했다. 협상 테이블에서 당신은 빵 한 조각에 모든 것을 잃었다. 지금은 공원 벤치에서 비둘기들이 던져 주는 모이를 받아먹고 산다.' },
    },
    lines: ['구구구... 아니 돈돈돈', '비둘기들아 일하자', '빵 부스러기는 화폐다', '내 머리 위에 착륙 금지!'],
    offline: '비둘기들이 밤새 동전을 물어왔습니다. 일부는 단추였습니다.',
  },
  bungeo: {
    name: '붕어빵 재벌', icon: '🐟', color: '#e8590c',
    gens: [
      ['🐟', '붕어빵 노점',        '팥 반, 슈크림 반, 정체불명 반.',             '틀 하나 더 장만'],
      ['🚚', '붕어빵 푸드트럭',    '주차 단속을 피해 전국을 떠돈다.',            '트럭에 날개 스티커'],
      ['🏭', '붕어빵 공장',        '하루 백만 마리. 바다가 긴장하고 있다.',      '야간 교대조 투입'],
      ['🧪', '붕어빵 연구소',      '민트초코 붕어빵 개발 중. 반대 시위 진행 중.', '시위대에게 붕어빵 배포'],
      ['🛳️', '붕어빵 원양어선',    '진짜 붕어를 잡으러 가는 건 아니다.',         '어선에 오븐 설치'],
      ['🌕', '달나라 붕어빵 체인', '무중력이라 팥이 자꾸 샌다.',                 '팥 중력 고정 장치'],
    ],
    c1: [
      { icon: '🔧', title: '길에서 붕어빵 틀을 주웠다',      eff: { all: 1.5 } },
      { icon: '👵', title: '할머니의 비법 팥 레시피 입수',   eff: { tap: 2 } },
      { icon: '❄️', title: '겨울 한정 노점 개업',            eff: { cash: 300 } },
    ],
    c2: [
      { icon: '🍮', title: '슈크림파 공식 선언',     eff: { all: 2 } },
      { icon: '🤹', title: '붕어빵 뒤집기 신공',     eff: { tap: 3 } },
      { icon: '🌿', title: '민트초코 붕어빵 출시 강행', eff: { gen: 'bungeo4', mult: 5 } },
      { icon: '🧾', title: '줄 서는 맛집 인증',      eff: { cash: 600 } },
    ],
    fate: {
      good: [{ icon: '🫘', title: '팥은 국산만 쓴다' }, { icon: '🙇', title: '붕어빵 장인에게 무릎 꿇고 배운다' }],
      bad:  [{ icon: '🥫', title: '팥 대신 아무거나 넣는다' }, { icon: '💸', title: '원가 절감의 신이 된다' }],
    },
    endings: {
      good: { icon: '🌌', title: '은하 붕어빵 제국', text: '모든 행성의 아침 메뉴가 붕어빵이 되었다. 팥이냐 슈크림이냐로 은하 전쟁이 터졌지만, 양쪽 다 당신 가게에서 사 먹었기 때문에 매출은 역대 최고다.' },
      bad:  { icon: '🌊', title: '붕어빵이 바다로 돌아감', text: '팥 대신 넣은 정체불명의 무언가 때문에 붕어빵들이 살아 움직이기 시작했다. 그들은 조용히 줄을 지어 바다로 돌아갔다. 가끔 해변에서 그들의 노랫소리가 들린다.' },
    },
    lines: ['팥이냐 슈크림이냐 그것이 문제', '붕어빵엔 붕어가 없다', '머리부터 먹는 사람 손!', '오늘도 굽는다'],
    offline: '붕어빵 틀이 밤새 혼자 돌아갔습니다. 조금 무섭습니다.',
  },
};
const ROUTE_IDS = Object.keys(ROUTES);

const SPECIAL_CARDS = [
  { icon: '🎰', title: '로또 1등 당첨 (진짜임)',       eff: { cash: 1800 } },
  { icon: '👽', title: '외계인에게 납치됐다 돌아옴',   eff: { all: 3 } },
];
const HIDDEN_CARD = { icon: '👁️', title: '화면 밖을 바라본다' };
const HIDDEN_ENDING = { icon: '🎲', title: '이건 게임이었다', text: '인생을 여섯 번 굴리고 나서야 깨달았다. 이건... 게임이었다. 화면 너머의 당신과 눈이 마주쳤다. 백수가 말했다. "야, 너도 그만 누르고 이제 자라."' };

const TRAITS = [
  { id: 'normal',   icon: '😐', name: '평범함',               r: 'common', desc: '아무 효과 없음. 평범한 게 제일 어렵다.', eff: {} },
  { id: 'finger',   icon: '👆', name: '굵은 손가락',          r: 'common', desc: '탭 수익 ×3',                            eff: { tap: 3 } },
  { id: 'sleeper',  icon: '😴', name: '타고난 잠만보',        r: 'common', desc: '오프라인 수익 ×2, 최대 24시간',         eff: { offline: 2 } },
  { id: 'courier',  icon: '🍀', name: '택배 기사님과 친함',   r: 'common', desc: '수상한 택배가 2배 자주 옴',             eff: { parcel: 2 } },
  { id: 'haggler',  icon: '🤝', name: '흥정의 달인',          r: 'rare',   desc: '모든 구매 비용 -20%',                   eff: { discount: 0.8 } },
  { id: 'reroller', icon: '🎲', name: '리롤 중독자',          r: 'rare',   desc: '선택지 리롤 비용 절반 + 매 선택마다 1회 무료', eff: { reroll: true } },
  { id: 'spoon',    icon: '🥄', name: '금수저 (알고 보니 은수저)', r: 'rare', desc: '시작 자금 5만 원',                  eff: { startCash: 5e4 } },
  { id: 'pigeony',  icon: '🐦', name: '비둘기가 따르는 자',   r: 'rare',   desc: '비둘기 루트 수익 ×3',                   eff: { route: 'pigeon', mult: 3 } },
  { id: 'attn',     icon: '📸', name: '타고난 관종',          r: 'rare',   desc: '유튜버 루트 수익 ×3',                   eff: { route: 'youtube', mult: 3 } },
  { id: 'bean',     icon: '🫘', name: '팥 감별사',            r: 'rare',   desc: '붕어빵 루트 수익 ×3',                   eff: { route: 'bungeo', mult: 3 } },
  { id: 'savior',   icon: '🦸', name: '전생에 나라를 구함',   r: 'legend', desc: '모든 수익 ×3',                          eff: { all: 3 } },
  { id: 'chosen',   icon: '✨', name: '선택받은 자',          r: 'legend', desc: '선택지 카드가 희귀 이상만 나옴',        eff: { goodCards: true } },
];

const GLOBAL_UPS = [
  { id: 'g1',  icon: '🖐️', name: '손가락 스트레칭',       cost: 500,  eff: { tap: 2 },     flavor: '유튜브 보고 따라 함' },
  { id: 'g2',  icon: '💪', name: '엄지 PT 등록',          cost: 5e4,  eff: { tap: 2 },     flavor: 'PT 선생님이 엄지만 봐 줌' },
  { id: 'g3',  icon: '📘', name: '자기계발서 표지 읽기',  cost: 2e5,  eff: { all: 1.5 },   flavor: '제목만 읽어도 성공한 기분' },
  { id: 'g4',  icon: '🦾', name: '철판 손가락',           cost: 5e6,  eff: { pct: 0.01 },  flavor: '탭할 때 초당 수익의 1%를 추가로' },
  { id: 'g5',  icon: '⏰', name: '아침형 인간 코스프레',  cost: 2e8,  eff: { all: 2 },     flavor: '알람 47개 설정' },
  { id: 'g6',  icon: '🙏', name: '신의 손 (중고)',        cost: 5e9,  eff: { pct: 0.02 },  flavor: '전 주인이 많이 쓴 듯' },
  { id: 'g7',  icon: '🧠', name: 'MBTI를 E로 바꿈',       cost: 2e11, eff: { all: 2 },     flavor: '검사를 12번 다시 함' },
  { id: 'g8',  icon: '🖖', name: '손가락 하나 더 사용',   cost: 5e11, eff: { tap: 3 },     flavor: '이게 되네?' },
  { id: 'g9',  icon: '🌐', name: '우주 인맥 관리',        cost: 2e13, eff: { all: 2 },     flavor: '외계인과 맞팔' },
  { id: 'g10', icon: '♾️', name: '무한 탭 장갑',          cost: 2e14, eff: { tap: 10 },    flavor: '세탁 불가' },
  { id: 'g11', icon: '🪐', name: '운명 개척 (유료 버전)', cost: 2e15, eff: { all: 3 },     flavor: '무료 체험판은 끝났다' },
  { id: 'g12', icon: '🌀', name: '차원 이동 부업',        cost: 2e17, eff: { all: 3 },     flavor: '다른 우주의 나도 일하게 만든다' },
  { id: 'g13', icon: '🧬', name: '백수 유전자 편집',      cost: 2e19, eff: { all: 3 },     flavor: '게으름 유전자는 남겨 둠' },
];

const COMMON_LINES = ['엄마 나 성공할게', '이것도 경제활동임', '손가락이 내 직장이다', '통장아 살쪄라', '부자 되면 효도할게... 아마도',
  '나 지금 일하는 중', '누르면 돈 나옴. 과학임', '이번 생은 될 것 같아', '아 손가락 저려'];
const IDLE_LINES = ['누르기 귀찮다...', '(코 고는 소리)', '라면 먹고 싶다', '손가락 휴가 중', '혹시 나 잊었어?'];

// 모든 돈벌이를 하나의 목록으로
const GENS = {};
COMMON_GENS.forEach(g => { GENS[g.id] = { ...g, route: null, tier: 0 }; });
ROUTE_IDS.forEach(rid => ROUTES[rid].gens.forEach((d, i) => {
  const id = rid + (i + 1);
  GENS[id] = { id, icon: d[0], name: d[1], desc: d[2], up: d[3], cost: ROUTE_COST[i][0], rate: ROUTE_COST[i][1], route: rid, tier: i };
}));

/* ------------------------- 유틸 ------------------------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const UNITS = ['', '만', '억', '조', '경', '해', '자', '양', '구', '간', '정', '재', '극', '항하사', '아승기', '나유타', '불가사의', '무량대수'];
function fmt(n) {
  if (!isFinite(n)) return '무한대';
  if (n < 1e4) return Math.floor(n).toLocaleString('ko-KR');
  const i = Math.min(Math.floor(Math.log10(n) / 4), UNITS.length - 1);
  const v = n / Math.pow(1e4, i);
  let s = v >= 1000 ? Math.floor(v).toLocaleString('ko-KR') : v >= 100 ? v.toFixed(1) : v.toFixed(2);
  if (s.includes('.')) s = s.replace(/\.?0+$/, '');
  return s + UNITS[i];
}
function fmtRate(n) { return n < 100 && n % 1 ? n.toFixed(1) : fmt(n); }
const numStr = x => (Math.round(x * 10) / 10).toString();
function fmtTime(sec) {
  sec = Math.floor(sec);
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60);
  return h ? `${h}시간 ${m}분` : m ? `${m}분` : `${sec}초`;
}

/* ------------------------- 상태 / 저장 ------------------------- */
const SAVE_KEY = 'reroll-life-save-v1';

function newRun() {
  return {
    earned: 0, scale: Math.pow(BAL.lifeScale, S ? S.endingTotal : 0),
    trait: null, traitRerolls: 0,
    stage: 0, route: null, mods: [], history: [], fate: null, ended: false,
    gens: {}, ups: [], pending: null, rerolls: 0, freeUsed: false, autoOpened: -1, startedAt: Date.now(),
  };
}
function freshState() {
  return { v: 1, money: 0, life: 1, stones: 0, endings: {}, endingTotal: 0, taps: 0, playSec: 0, lifetime: 0,
    last: Date.now(), sound: true, created: Date.now(), run: null };
}

let S = null;
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) { const d = JSON.parse(raw); if (d && d.v === 1 && d.run) return d; }
  } catch {}
  return null;
}
function save() {
  if (!S) return;
  S.last = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch {}
}

/* ------------------------- 계산 ------------------------- */
const C = { income: 0, all: 1, tap: 1, pct: 0, genInc: {} };
const boost = { income: 1, incomeUntil: 0, tap: 1, tapUntil: 0 };

const R = () => S.run;
const traitDef = () => TRAITS.find(t => t.id === R().trait) || TRAITS[0];
const tEff = () => (R().trait ? traitDef().eff : {});
const owned = id => R().gens[id] || 0;
const hasUp = id => R().ups.includes(id);
const discount = () => tEff().discount || 1;
const prestigeMult = () => 1 + BAL.stonePct * S.stones;

function activeGens() {
  const list = COMMON_GENS.map(g => GENS[g.id]);
  if (R().route && R().stage >= 1) {
    const n = R().stage >= 2 ? 6 : 3;
    for (let i = 1; i <= n; i++) list.push(GENS[R().route + i]);
  }
  return list;
}
function milestoneMult(n) { let m = 1; for (const t of BAL.milestones) if (n >= t) m *= 2; return m; }
const nextMilestone = n => BAL.milestones.find(t => t > n);

function recalc() {
  const t = tEff();
  let all = prestigeMult() * (t.all || 1), tap = t.tap || 1, pct = 0;
  for (const u of GLOBAL_UPS) if (hasUp(u.id)) { if (u.eff.all) all *= u.eff.all; if (u.eff.tap) tap *= u.eff.tap; if (u.eff.pct) pct += u.eff.pct; }
  const genMods = {};
  for (const m of R().mods) { if (m.all) all *= m.all; if (m.tap) tap *= m.tap; if (m.gen) genMods[m.gen] = (genMods[m.gen] || 1) * m.mult; }
  let inc = 0; C.genInc = {};
  for (const g of activeGens()) {
    const n = owned(g.id);
    let m = milestoneMult(n) * (hasUp('u_' + g.id) ? 3 : 1) * (genMods[g.id] || 1);
    if (t.route && g.route === t.route) m *= t.mult;
    const v = g.rate * n * m * all;
    C.genInc[g.id] = v; inc += v;
  }
  C.all = all; C.tap = tap; C.pct = pct; C.income = inc;
}
const now = () => Date.now();
const incomePerSec = () => C.income * (now() < boost.incomeUntil ? boost.income : 1);
const tapValue = () => (BAL.baseTap * C.tap * prestigeMult() + incomePerSec() * C.pct) * (now() < boost.tapUntil ? boost.tap : 1);

function earn(x) { if (!(x > 0)) return; S.money += x; R().earned += x; S.lifetime += x; }

const thresholds = () => [BAL.t1, BAL.t2 * R().scale, BAL.t3 * R().scale];
const goalAmount = () => BAL.goal * R().scale;
function stoneGain() {
  const base = Math.cbrt(R().earned / BAL.stoneDiv);
  const mult = R().ended && R().fate ? RARITY[R().fate.rarity].stone : 1;
  return Math.floor(base * mult);
}

/* 돈벌이 구매 */
function unitCost(g) { return g.cost * Math.pow(BAL.growth, owned(g.id)) * discount(); }
function costFor(g, n) { const c = unitCost(g); return c * (Math.pow(BAL.growth, n) - 1) / (BAL.growth - 1); }
function maxAffordable(g) {
  const c = unitCost(g);
  let n = Math.floor(Math.log(S.money * (BAL.growth - 1) / c + 1) / Math.log(BAL.growth));
  n = Math.max(0, n);
  while (n > 0 && costFor(g, n) > S.money) n--;
  return n;
}
let buyAmt = 1;
function buyCount(g) { return buyAmt === -1 ? Math.max(1, maxAffordable(g)) : buyAmt; }
function buyGen(id) {
  const g = GENS[id], n = buyCount(g), cost = costFor(g, n);
  if (cost > S.money) return false;
  const before = owned(id);
  S.money -= cost; R().gens[id] = before + n;
  const ms = BAL.milestones.filter(t => before < t && before + n >= t);
  recalc();
  sfx('buy');
  if (ms.length) toast(`${g.icon} ${g.name} ${ms[ms.length - 1]}개 달성! 수익 ×${Math.pow(2, ms.length)}`);
  if (before === 0) renderGens(true);
  return true;
}

/* 업그레이드 */
function allUpgrades() {
  const list = GLOBAL_UPS.map(u => ({ ...u, text: upText(u.eff) }));
  for (const g of activeGens()) {
    list.push({ id: 'u_' + g.id, icon: g.icon, name: g.up, cost: g.cost * BAL.genUpCostMul, gen: g.id,
      text: `${g.name} 수익 ×3`, flavor: `${g.name} ${BAL.genUpNeed}개 이상 보유 시 등장`, need: BAL.genUpNeed });
  }
  return list;
}
function upText(e) {
  if (e.all) return `모든 수익 ×${numStr(e.all)}`;
  if (e.tap) return `탭 수익 ×${numStr(e.tap)}`;
  if (e.pct) return `탭할 때 초당 수익의 ${Math.round(e.pct * 100)}% 추가`;
  return '';
}
function availableUps() {
  return allUpgrades().filter(u => !hasUp(u.id) && (!u.gen || owned(u.gen) >= u.need)).sort((a, b) => a.cost - b.cost);
}
function buyUp(id) {
  const u = allUpgrades().find(x => x.id === id);
  if (!u || hasUp(id)) return;
  const cost = u.cost * discount();
  if (cost > S.money) return;
  S.money -= cost; R().ups.push(id); recalc(); sfx('buy');
  toast(`${u.icon} ${u.name}: ${u.text}`);
  renderUps(true);
}

/* ------------------------- 카드 (선택지) ------------------------- */
function rollRarity() {
  const w = tEff().goodCards ? [0, 80, 20] : [70, 25, 5];
  let x = Math.random() * 100;
  if ((x -= w[0]) < 0) return 'common';
  if ((x -= w[1]) < 0) return 'rare';
  return 'legend';
}
function scaledEff(eff, r) {
  const m = RARITY[r].mult, o = { ...eff };
  if (eff.all) o.all = 1 + (eff.all - 1) * m;
  if (eff.tap) o.tap = 1 + (eff.tap - 1) * m;
  if (eff.mult) o.mult = 1 + (eff.mult - 1) * m;
  if (eff.cash) o.cash = eff.cash * m;
  return o;
}
function effText(e) {
  if (!e) return '';
  const p = [];
  if (e.all) p.push(`모든 수익 ×${numStr(e.all)}`);
  if (e.tap) p.push(`탭 수익 ×${numStr(e.tap)}`);
  if (e.gen) p.push(`${GENS[e.gen].name} ×${numStr(e.mult)}`);
  if (e.cash) p.push(`즉시 ${Math.round(e.cash / 60)}분치 수익`);
  return p.join(' · ');
}
const KIND = ['c1', 'c2', 'fate'];
const KIND_NAME = { c1: '진로 선택', c2: '인생의 갈림길', fate: '운명의 선택' };
const normalEndingIds = () => ROUTE_IDS.flatMap(r => [r + '_good', r + '_bad']);
const hiddenUnlocked = () => normalEndingIds().every(id => S.endings[id]);

function drawCards(kind) {
  let pool;
  if (kind === 'c1') pool = ROUTE_IDS.flatMap(rid => ROUTES[rid].c1.map(c => ({ ...c, route: rid })));
  else if (kind === 'c2') pool = ROUTES[R().route].c2.map(c => ({ ...c }));
  else {
    const Rt = ROUTES[R().route];
    pool = [...Rt.fate.good.map(c => ({ ...c, ending: R().route + '_good' })), ...Rt.fate.bad.map(c => ({ ...c, ending: R().route + '_bad' }))];
  }
  let cards = shuffle(pool).slice(0, 3).map(c => ({ ...c, kind, rarity: rollRarity() }));
  if (kind === 'c2') {
    const used = new Set();
    cards = cards.map(c => {
      if (Math.random() < 0.04) {
        const sp = SPECIAL_CARDS.find(s => !used.has(s.title) && Math.random() < 0.7) || SPECIAL_CARDS.find(s => !used.has(s.title));
        if (sp) { used.add(sp.title); return { ...sp, kind, rarity: 'legend', special: true }; }
      }
      return c;
    });
  }
  if (kind === 'fate' && hiddenUnlocked() && !S.endings.hidden) {
    cards[Math.floor(Math.random() * 3)] = { ...HIDDEN_CARD, kind, ending: 'hidden', rarity: 'legend' };
  }
  return cards;
}
function rerollCost() {
  let c = thresholds()[R().stage] * 0.05 * Math.pow(2, R().rerolls);
  if (tEff().reroll) { if (!R().freeUsed) return 0; c /= 2; }
  return c;
}
function rerollCards() {
  const c = rerollCost();
  if (c > S.money) return;
  S.money -= c;
  if (tEff().reroll && !R().freeUsed && c === 0) R().freeUsed = true; else R().rerolls++;
  R().pending = drawCards(KIND[R().stage]);
  sfx('reroll'); save();
  showChoiceModal();
}
function cashAmount(secs) { return Math.max(C.income * secs, thresholds()[Math.min(R().stage, 2)] * secs / 600); }

function pickCard(i) {
  const card = R().pending && R().pending[i];
  if (!card) return;
  const e = card.eff ? scaledEff(card.eff, card.rarity) : null;
  let text = '';
  if (card.kind === 'c1') R().route = card.route;
  if (card.kind === 'fate') { R().fate = { ending: card.ending, rarity: card.rarity }; text = `회귀석 보너스 ×${RARITY[card.rarity].stone}`; }
  if (e) {
    text = effText(e);
    if (e.cash) { const amt = cashAmount(e.cash); earn(amt); text += ` (+${fmt(amt)}원)`; }
    else R().mods.push(e);
  }
  R().history.push({ kind: card.kind, icon: card.icon, title: card.title, rarity: card.rarity, text });
  R().stage++; R().pending = null; R().rerolls = 0; R().freeUsed = false;
  recalc(); closeModal(); sfx('pick');
  renderAll();
  if (card.kind === 'c1') toast(`${ROUTES[card.route].icon} ${ROUTES[card.route].name} 루트 진입! 새로운 돈벌이가 열렸다`);
  else if (card.kind === 'c2') toast('새로운 돈벌이 3개가 열렸다!');
  else toast(`운명이 정해졌다... 엔딩까지 ${fmt(goalAmount())}원을 모으자`);
  save();
}

/* ------------------------- 특성 (인생 시작) ------------------------- */
function rollTrait() {
  const x = Math.random() * 100;
  const r = x < 60 ? 'common' : x < 92 ? 'rare' : 'legend';
  const cand = TRAITS.filter(t => t.r === r && t.id !== R().traitRoll);
  return pick(cand).id;
}
function traitRerollCost() { return R().traitRerolls === 0 ? 0 : Math.max(1, Math.ceil(S.stones * 0.1)); }
function startTraitRoll() {
  R().traitRoll = R().traitRoll || rollTrait();
  showTraitModal();
}
function rerollTrait() {
  const c = traitRerollCost();
  if (c > S.stones) return;
  S.stones -= c; R().traitRerolls++;
  R().traitRoll = rollTrait();
  sfx('reroll'); save(); showTraitModal();
}
function acceptTrait() {
  R().trait = R().traitRoll; delete R().traitRoll;
  const t = traitDef();
  if (t.eff.startCash) S.money += t.eff.startCash;
  recalc(); closeModal(); renderAll(); save();
  toast(`${t.icon} ${t.name}(으)로 태어났다!`);
}

/* ------------------------- 엔딩 / 회귀 ------------------------- */
function endingDef(id) {
  if (id === 'hidden') return HIDDEN_ENDING;
  const [rid, kind] = id.split('_');
  return ROUTES[rid].endings[kind];
}
function checkEnding() {
  if (R().stage < 3 || R().ended || R().earned < goalAmount()) return;
  R().ended = true;
  const id = R().fate.ending;
  const first = !S.endings[id];
  S.endings[id] = (S.endings[id] || 0) + 1; S.endingTotal++;
  save(); sfx('ending');
  const e = endingDef(id);
  openModal({
    title: `${first ? '🆕 ' : ''}엔딩: ${e.title}`,
    body: `<div class="bigicon">${e.icon}</div><div class="endtext">${esc(e.text)}</div>
      <p class="muted">${S.life}회차 · ${fmtTime((now() - R().startedAt) / 1000)} 만에 도달<br>지금 회귀하면 회귀석 <b>${fmt(stoneGain())}</b>개 (운명 카드 보너스 ×${RARITY[R().fate.rarity].stone})</p>`,
    buttons: [
      { label: '🎲 회귀하고 새 인생 굴리기', cls: 'purple', onClick: confirmRebirth },
      { label: '조금 더 살기 (돈 더 모으기)', cls: 'gray' },
    ],
  });
  renderAll();
}
function confirmRebirth() {
  const gain = stoneGain();
  if (gain < 1 && !R().ended) { toast(`회귀석을 얻으려면 이번 생에 ${fmt(BAL.stoneDiv)}원 이상 벌어야 합니다`); return; }
  openModal({
    title: '🚚 트럭이 다가온다',
    body: `<p>트럭에 치이면 회귀합니다.<br>돈, 돈벌이, 업그레이드, 선택한 카드는 <b>전부 사라집니다.</b></p>
      <p>회귀석 <b>+${fmt(gain)}</b>개 → 모든 수익 <b>+${fmt(gain * BAL.stonePct * 100)}%</b> 영구 증가</p>
      ${R().ended ? '' : '<p class="muted">아직 엔딩을 보지 않았습니다. 엔딩을 보고 회귀하면 회귀석 보너스가 붙어요.</p>'}`,
    buttons: [
      { label: '치인다', cls: 'purple', onClick: doRebirth },
      { label: '아직 아니야', cls: 'gray' },
    ],
  });
}
function doRebirth() {
  S.stones += stoneGain();
  S.life++; S.money = 0;
  S.run = newRun();
  boost.incomeUntil = boost.tapUntil = 0;
  recalc(); closeModal(); renderAll(); save();
  sfx('ending');
  setTimeout(startTraitRoll, 250);
}

/* ------------------------- 수상한 택배 ------------------------- */
let parcelEl = null, nextParcelAt = now() + rand(30, 60) * 1000;
function scheduleParcel() { nextParcelAt = now() + rand(45, 110) * 1000 / (tEff().parcel || 1); }
function spawnParcel() {
  const stage = $('stage');
  parcelEl = document.createElement('button');
  parcelEl.className = 'parcel'; parcelEl.textContent = '📦'; parcelEl.setAttribute('aria-label', '수상한 택배 열기');
  parcelEl.style.left = rand(6, 74) + '%'; parcelEl.style.top = rand(10, 55) + '%';
  parcelEl.addEventListener('pointerdown', e => { e.stopPropagation(); openParcel(); });
  stage.appendChild(parcelEl);
  const el = parcelEl;
  setTimeout(() => { if (parcelEl === el) { el.remove(); parcelEl = null; } }, 12000);
  scheduleParcel();
}
function openParcel() {
  if (!parcelEl) return;
  const rect = parcelEl.getBoundingClientRect(), st = $('stage').getBoundingClientRect();
  parcelEl.remove(); parcelEl = null;
  const x = Math.random();
  let msg;
  if (x < 0.4) { boost.income = 7; boost.incomeUntil = now() + 30000; msg = '택배 안에 에너지 드링크가! 30초간 모든 수익 ×7'; }
  else if (x < 0.75) { const amt = Math.max(C.income * 600, tapValue() * 60, 100); earn(amt); msg = `택배 안에 현금 다발이! +${fmt(amt)}원`; }
  else if (x < 0.9) { boost.tap = 10; boost.tapUntil = now() + 20000; msg = '손가락에서 빛이 난다! 20초간 탭 수익 ×10'; }
  else { earn(1); msg = '택배 안에... 뽁뽁이만 가득했다. +1원'; }
  floatText(rect.left - st.left + rect.width / 2, rect.top - st.top, '📦 개봉!', true);
  toast(msg); sfx('parcel');
}

/* ------------------------- 탭 ------------------------- */
let tapsSinceLine = 0, lastTapAt = now(), bubbleTimer = 0;
function onTap(e) {
  if (!S || !R().trait) return;
  const st = $('stage').getBoundingClientRect();
  const v = tapValue();
  earn(v); S.taps++;
  floatText(e.clientX - st.left, e.clientY - st.top, '+' + fmt(v));
  const hero = $('hero');
  hero.classList.remove('bop'); void hero.offsetWidth; hero.classList.add('bop');
  sfx('tap');
  lastTapAt = now();
  $('hint').hidden = true;
  if (++tapsSinceLine >= 14 + Math.floor(Math.random() * 10)) { tapsSinceLine = 0; say(randomLine()); }
}
function randomLine() {
  const extra = R().route ? ROUTES[R().route].lines : [];
  return pick(Math.random() < 0.5 && extra.length ? extra : COMMON_LINES);
}
function say(text) {
  const b = $('bubble'); b.textContent = text; b.classList.add('show');
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => b.classList.remove('show'), 1800);
}
function floatText(x, y, text, big) {
  const stage = $('stage');
  const f = document.createElement('div');
  f.className = 'float' + (big ? ' big' : ''); f.textContent = text;
  f.style.left = x + 'px'; f.style.top = y + 'px';
  stage.appendChild(f);
  const floats = stage.querySelectorAll('.float');
  if (floats.length > 24) floats[0].remove();
  setTimeout(() => f.remove(), 950);
}

/* ------------------------- 사운드 ------------------------- */
let actx = null;
function tone(freq, dur, type = 'square', vol = 0.035, delay = 0) {
  const t0 = actx.currentTime + delay;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
function sfx(kind) {
  if (!S || !S.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    if (kind === 'tap') tone(520 + Math.random() * 160, 0.05, 'square', 0.025);
    else if (kind === 'buy') { tone(660, 0.06); tone(990, 0.08, 'square', 0.03, 0.05); }
    else if (kind === 'reroll') { for (let i = 0; i < 5; i++) tone(300 + i * 90, 0.05, 'triangle', 0.05, i * 0.04); }
    else if (kind === 'pick') { tone(523, 0.1, 'triangle', 0.06); tone(659, 0.1, 'triangle', 0.06, 0.08); tone(784, 0.16, 'triangle', 0.06, 0.16); }
    else if (kind === 'parcel') { tone(880, 0.07, 'sine', 0.06); tone(1320, 0.12, 'sine', 0.06, 0.07); }
    else if (kind === 'ending') { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.06, i * 0.14)); }
  } catch {}
}

/* ------------------------- 모달 / 토스트 ------------------------- */
let modalOpen = false;
function openModal({ title, body, buttons = [], guard = 0 }) {
  $('mTitle').textContent = title;
  $('mBody').innerHTML = body;
  const box = $('mBtns'); box.innerHTML = '';
  buttons.forEach(b => {
    const el = document.createElement('button');
    el.className = 'buy ' + (b.cls || ''); el.textContent = b.label;
    if (b.disabled) el.disabled = true;
    el.addEventListener('click', () => { if (b.onClick) b.onClick(); else closeModal(); });
    box.appendChild(el);
  });
  $('modal').hidden = false; modalOpen = true;
  const d = $('dialog'); d.style.animation = 'none'; void d.offsetWidth; d.style.animation = '';
  if (guard) {   // 마구 탭하던 손가락이 카드를 잘못 누르지 않도록 잠깐 잠금
    const els = $('modal').querySelectorAll('button');
    els.forEach(el => { el.dataset.wasDisabled = el.disabled ? '1' : ''; el.disabled = true; });
    setTimeout(() => els.forEach(el => { if (!el.dataset.wasDisabled) el.disabled = false; }), guard);
  }
}
function closeModal() { $('modal').hidden = true; modalOpen = false; }
function toast(text) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = text;
  const box = $('toasts'); box.appendChild(t);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => t.remove(), 2800);
}

function cardHtml(c, i, routeLabel) {
  const r = RARITY[c.rarity];
  const e = c.eff ? effText(scaledEff(c.eff, c.rarity)) : (c.ending ? (c.ending === 'hidden' ? '???' : `회귀석 보너스 ×${r.stone}`) : '');
  return `<button class="ccard ${c.rarity}" data-card="${i}">
    <span class="rar">${r.name}${c.special ? ' · 특별' : ''}</span>
    <span class="c-ic">${c.icon}</span>
    ${routeLabel && c.route ? `<span class="c-route">${ROUTES[c.route].icon} ${esc(ROUTES[c.route].name)} 루트</span>` : ''}
    <span class="c-title">${esc(c.title)}</span>
    <span class="c-eff">${esc(e)}</span>
  </button>`;
}
function showChoiceModal() {
  const kind = KIND[R().stage];
  const cost = rerollCost();
  const first = R().autoOpened !== R().stage;
  R().autoOpened = R().stage;
  const sub = { c1: '어떤 인생을 살지 고르세요. 마음에 안 들면 다시 굴릴 수 있어요.',
    c2: '인생의 방향을 정하세요.', fate: '이 선택이 엔딩을 결정합니다. 신중하게!' }[kind];
  openModal({
    title: `🎲 ${KIND_NAME[kind]}`,
    body: `<p class="muted">${sub}</p><div class="cards">${R().pending.map((c, i) => cardHtml(c, i, kind === 'c1')).join('')}</div>
      <p class="reroll-note">리롤 비용은 굴릴 때마다 2배가 됩니다${tEff().reroll ? ' (리롤 중독자: 절반 + 1회 무료)' : ''}</p>`,
    buttons: [
      { label: `🎲 다시 굴리기 · ${cost === 0 ? '무료' : fmt(cost) + '원'}`, cls: 'purple', onClick: rerollCards, disabled: cost > S.money },
      { label: '나중에 고르기', cls: 'gray' },
    ],
    guard: first ? 700 : 350,
  });
  $('mBody').querySelectorAll('.ccard').forEach(el => el.addEventListener('click', () => pickCard(+el.dataset.card)));
}
function showTraitModal() {
  const t = TRAITS.find(x => x.id === R().traitRoll);
  const cost = traitRerollCost();
  openModal({
    title: `🎲 ${S.life}회차 인생 굴리기`,
    body: `<p class="muted">이번 생에 타고난 특성입니다.</p>
      <div class="cards single"><div class="ccard ${t.r}"><span class="rar">${RARITY[t.r].name}</span><span class="c-ic">${t.icon}</span>
      <span class="c-title">${esc(t.name)}</span><span class="c-eff">${esc(t.desc)}</span></div></div>
      ${S.life === 1 && R().traitRerolls === 0 ? '<p class="reroll-note">첫 리롤은 무료! 이후엔 회귀석이 필요합니다.</p>' : ''}`,
    buttons: [
      { label: '이 인생으로 시작', onClick: acceptTrait },
      { label: `🎲 다시 굴리기 · ${cost === 0 ? '무료' : '회귀석 ' + cost + '개'}`, cls: 'purple', onClick: rerollTrait, disabled: cost > S.stones },
    ],
    guard: 400,
  });
}

/* ------------------------- 렌더링 ------------------------- */
let genSig = '', upSig = '', lifeSig = '';
function setText(id, v) { const el = $(id); if (el.textContent !== v) el.textContent = v; }

function renderHud() {
  setText('money', fmt(S.money));
  setText('rate', fmtRate(incomePerSec()));
  setText('tapv', fmt(tapValue()));
  const b = [];
  if (now() < boost.incomeUntil) b.push(`수익×${boost.income} ${Math.ceil((boost.incomeUntil - now()) / 1000)}초`);
  if (now() < boost.tapUntil) b.push(`탭×${boost.tap} ${Math.ceil((boost.tapUntil - now()) / 1000)}초`);
  const be = $('boost'); be.hidden = !b.length; if (b.length) setText('boost', ' 🔥' + b.join(' '));

  let label, pct;
  const st = R().stage;
  if (R().pending) { label = '🎲 선택을 기다리는 중!'; pct = 100; }
  else if (st < 3) {
    const t = thresholds()[st], prev = st ? thresholds()[st - 1] : 0;
    pct = Math.min(100, (R().earned - prev) / (t - prev) * 100);
    label = `${['진로 선택', '인생의 갈림길', '운명의 선택'][st]}까지 ${fmt(Math.max(0, t - R().earned))}원`;
  } else if (!R().ended) {
    const t = goalAmount(), prev = thresholds()[2];
    pct = Math.min(100, (R().earned - prev) / (t - prev) * 100);
    label = `엔딩까지 ${fmt(Math.max(0, t - R().earned))}원`;
  } else { label = '엔딩 달성! 인생 탭에서 회귀할 수 있어요'; pct = 100; }
  $('goalFill').style.width = Math.max(0, pct).toFixed(1) + '%';
  setText('goalText', label);
}

function renderTop() {
  setText('lifeNo', `${S.life}회차`);
  const t = R().trait ? traitDef() : null;
  setText('traitPill', t ? `${t.icon} ${t.name}` : '🎲 특성 미정');
  const rp = $('routePill');
  if (R().route) { rp.hidden = false; rp.textContent = `${ROUTES[R().route].icon} ${ROUTES[R().route].name}`; rp.style.background = ROUTES[R().route].color; }
  else rp.hidden = true;
  const hero = $('hero');
  hero.classList.toggle('has-chain', R().stage >= 2);
  hero.classList.toggle('has-shades', R().stage >= 3);
  hero.classList.toggle('has-crown', R().ended);
  hero.classList.toggle('has-halo', !!S.endings.hidden);
  $('prop').textContent = R().route ? ROUTES[R().route].icon : '';
  $('choiceBanner').hidden = !R().pending;
}

function renderGens(force) {
  const gens = activeGens();
  let maxOwnedIdx = -1;
  gens.forEach((g, i) => { if (owned(g.id) > 0) maxOwnedIdx = i; });
  const sig = gens.map(g => g.id).join() + '|' + maxOwnedIdx + '|' + R().stage;
  const ul = $('gens');
  if (force || sig !== genSig) {
    genSig = sig;
    let html = gens.map((g, i) => {
      const groupFirst = g.id === 'c1' || (g.route && (g.tier === 0 || g.tier === 3));   // 새로 열린 묶음의 첫 칸은 항상 공개
      if (i > maxOwnedIdx + 1 && !groupFirst) return `<li class="gen locked"><div class="ic">❓</div><div class="info"><div class="nm">???</div><div class="ds">바로 위의 돈벌이를 하나 사면 공개됩니다</div></div></li>`;
      return `<li class="gen${g.route ? ' route-gen' : ''}" data-id="${g.id}">
        <div class="ic">${g.icon}</div>
        <div class="info"><div class="nm">${esc(g.name)}<span class="cnt"></span></div><div class="ds">${esc(g.desc)}</div><div class="st"></div></div>
        <button class="buy" data-buy="${g.id}"><span class="bq"></span><b class="bc"></b></button></li>`;
    }).join('');
    if (R().stage === 0) html += `<li class="teaser">🎲 <b>진로 선택</b>을 하면 새로운 돈벌이가 열립니다</li>`;
    else if (R().stage === 1) html += `<li class="teaser">🎲 <b>인생의 갈림길</b>을 지나면 돈벌이 3개가 더 열립니다</li>`;
    ul.innerHTML = html;
  }
  ul.querySelectorAll('li[data-id]').forEach(li => {
    const g = GENS[li.dataset.id], n = owned(g.id), cnt = buyCount(g), cost = costFor(g, cnt);
    li.querySelector('.cnt').textContent = n ? ` ${n}` : '';
    const nm = nextMilestone(n);
    li.querySelector('.st').textContent = n
      ? `초당 ${fmtRate(C.genInc[g.id] * (now() < boost.incomeUntil ? boost.income : 1))}원${nm ? ` · ${nm}개 되면 ×2` : ''}`
      : `1개당 초당 ${fmtRate(g.rate * C.all)}원`;
    const btn = li.querySelector('.buy');
    btn.querySelector('.bq').textContent = `×${cnt}`;
    btn.querySelector('.bc').textContent = fmt(cost) + '원';
    btn.disabled = cost > S.money;
  });
}

function renderUps(force) {
  const list = availableUps().slice(0, 10);
  const sig = list.map(u => u.id).join();
  const ul = $('ups');
  if (force || sig !== upSig) {
    upSig = sig;
    ul.innerHTML = list.length ? list.map(u => `<li class="gen" data-up="${u.id}">
        <div class="ic">${u.icon}</div>
        <div class="info"><div class="nm">${esc(u.name)}</div><div class="st">${esc(u.text)}</div><div class="ds">${esc(u.gen ? '' : u.flavor)}</div></div>
        <button class="buy" data-upbuy="${u.id}"><span class="bq">구매</span><b class="bc">${fmt(u.cost * discount())}원</b></button></li>`).join('')
      : `<li class="teaser">지금 살 수 있는 업그레이드가 없습니다.<br>돈벌이를 5개 이상 모으면 전용 업그레이드가 열려요.</li>`;
  }
  let any = false;
  ul.querySelectorAll('[data-upbuy]').forEach(btn => {
    const u = list.find(x => x.id === btn.dataset.upbuy);
    const ok = u && u.cost * discount() <= S.money;
    btn.disabled = !ok; if (ok) any = true;
  });
  $('upsDot').hidden = !any;
}

function renderLife(force) {
  const gain = stoneGain();
  const sig = [S.life, R().stage, R().ended, R().history.length, S.stones, gain, S.endingTotal, R().trait].join('|');
  $('lifeDot').hidden = !(R().ended || R().pending);
  if (!force && sig === lifeSig) return;
  lifeSig = sig;
  const t = R().trait ? traitDef() : null;
  const hist = R().history.map(h => `<li>${h.icon} <b>${esc(h.title)}</b> <span class="muted">[${RARITY[h.rarity].name}]</span><br><span class="muted">${esc(h.text)}</span></li>`).join('')
    || '<li class="muted">아직 아무 선택도 하지 않았다. 방구석이 편하다.</li>';
  const allEnds = [...normalEndingIds(), 'hidden'];
  const ends = allEnds.map(id => {
    const seen = S.endings[id], e = endingDef(id);
    return `<div class="ending${seen ? '' : ' no'}"><span class="e-ic">${seen ? e.icon : '❔'}</span>${seen ? esc(e.title) : (id === 'hidden' ? '히든 엔딩' : '???')}${seen > 1 ? ` ×${seen}` : ''}</div>`;
  }).join('');
  const canRebirth = gain >= 1 || R().ended;
  $('pane-life').innerHTML = `
    <div class="card">
      <h3 class="fun">${S.life}회차 인생</h3>
      <p>${t ? `${t.icon} <b>${esc(t.name)}</b> <span class="muted">— ${esc(t.desc)}</span>` : '특성 미정'}</p>
      <ul class="hist">${hist}</ul>
    </div>
    <div class="card">
      <h3 class="fun">🚚 회귀</h3>
      <p>보유 회귀석 <b>${fmt(S.stones)}</b>개 → 모든 수익 <b>+${fmt(S.stones * BAL.stonePct * 100)}%</b></p>
      <p>지금 회귀하면 <b>${fmt(gain)}</b>개 획득${R().ended ? ` <span class="muted">(엔딩 보너스 ×${RARITY[R().fate.rarity].stone} 포함)</span>` : ''}</p>
      ${canRebirth ? '' : `<p class="muted">이번 생에 ${fmt(BAL.stoneDiv)}원 이상 벌면 회귀석을 얻을 수 있어요.</p>`}
      <button class="buy wide purple" id="rebirthBtn" ${canRebirth ? '' : 'disabled'}>트럭 부르기</button>
    </div>
    <div class="card">
      <h3 class="fun">📖 엔딩 도감 (${allEnds.filter(id => S.endings[id]).length}/${allEnds.length})</h3>
      <div class="endings">${ends}</div>
      ${hiddenUnlocked() && !S.endings.hidden ? '<p class="muted">모든 엔딩을 봤다... 운명의 선택에서 무언가 이상한 카드가 보일지도?</p>' : ''}
    </div>`;
  $('rebirthBtn').addEventListener('click', confirmRebirth);
}

function renderStats() {
  const rows = [
    ['현재 회차', `${S.life}회차`], ['본 엔딩', `${S.endingTotal}번`], ['누적 수익', fmt(S.lifetime) + '원'],
    ['총 탭 횟수', fmt(S.taps) + '번'], ['플레이 시간', fmtTime(S.playSec)], ['이번 생 수익', fmt(R().earned) + '원'],
  ];
  $('stats').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
}

let activePane = 'gens';
function renderPanel(force) {
  renderGens(force && activePane === 'gens');
  renderUps(force);
  renderLife(force);
  if (activePane === 'etc') renderStats();
}
function renderAll() { renderTop(); renderHud(); renderPanel(true); }

/* ------------------------- 메인 루프 ------------------------- */
let lastFrame = now(), lastPanel = 0, lastSave = now();
// 게임 진행은 setInterval(가벼운 고정 주기), 화면 숫자는 requestAnimationFrame 으로 분리
function draw() { renderHud(); requestAnimationFrame(draw); }
function tick() {
  const t = now();
  let dt = (t - lastFrame) / 1000;
  lastFrame = t;
  if (dt > 60) { handleAway(dt); dt = 0; }   // 1분 넘게 자리를 비움 → 오프라인 보상 (짧은 이탈은 그대로 정산)
  if (R().trait && dt > 0) {
    earn(incomePerSec() * dt);
    S.playSec += dt;
  }
  // 선택지 도착
  if (R().trait && !R().pending && R().stage < 3 && R().earned >= thresholds()[R().stage]) {
    R().pending = drawCards(KIND[R().stage]);
    renderTop(); toast('🎲 운명의 선택이 도착했다!'); sfx('parcel');
    if (!modalOpen) showChoiceModal();
    save();
  }
  checkEnding();
  if (!modalOpen && !parcelEl && R().trait && t > nextParcelAt && !document.hidden) spawnParcel();
  if (t - lastTapAt > 9000 && R().trait && !modalOpen) { lastTapAt = t; say(pick(IDLE_LINES)); }
  if (t - lastPanel > 250) { lastPanel = t; renderPanel(false); }
  if (t - lastSave > 5000) { lastSave = t; save(); }
}
function handleAway(sec) {
  if (!R().trait || C.income <= 0 || sec < 60) return;
  const te = tEff();
  const cap = te.offline ? 24 * 3600 : BAL.offlineCap;
  const s = Math.min(sec, cap);
  const amt = C.income * s * BAL.offlineRate * (te.offline || 1);
  earn(amt);
  const line = R().route ? ROUTES[R().route].offline : '엄마가 대신 심부름을 다녀왔습니다. 거스름돈은 엄마가 가졌습니다.';
  openModal({
    title: '😴 자는 동안...',
    body: `<p>${esc(line)}</p><p><b class="fun" style="font-size:26px">+${fmt(amt)}원</b></p>
      <p class="muted">${fmtTime(sec)} 동안 자리를 비웠습니다${sec > cap ? ` (최대 ${fmtTime(cap)}까지만 인정)` : ''}</p>`,
    buttons: [{ label: '좋아, 다시 일하자 (누르자)' }],
    guard: 300,
  });
}

/* ------------------------- 이벤트 연결 ------------------------- */
function bind() {
  $('stage').addEventListener('pointerdown', e => {
    if (e.target.closest('.parcel, .banner')) return;
    onTap(e);
  });
  $('choiceBanner').addEventListener('click', e => { e.stopPropagation(); if (R().pending) showChoiceModal(); });
  $('tabs').addEventListener('click', e => {
    const b = e.target.closest('.tab'); if (!b) return;
    activePane = b.dataset.pane;
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('.pane').forEach(p => { p.hidden = p.id !== 'pane-' + activePane; });
    $('panel').scrollTop = 0;
    renderPanel(true);
  });
  $('buyamt').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    buyAmt = +b.dataset.n;
    $('buyamt').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    renderGens(false);
  });
  $('gens').addEventListener('click', e => { const b = e.target.closest('[data-buy]'); if (b && !b.disabled) { buyGen(b.dataset.buy); renderGens(false); } });
  $('ups').addEventListener('click', e => { const b = e.target.closest('[data-upbuy]'); if (b && !b.disabled) buyUp(b.dataset.upbuy); });
  $('soundToggle').addEventListener('change', e => { S.sound = e.target.checked; save(); });
  $('resetBtn').addEventListener('click', () => openModal({
    title: '정말 처음부터?',
    body: '<p>회귀석, 엔딩 도감까지 <b>모든 기록</b>이 지워집니다.<br>되돌릴 수 없어요.</p>',
    buttons: [
      { label: '전부 지우기', cls: 'gray', onClick: () => { try { localStorage.removeItem(SAVE_KEY); } catch {} location.reload(); } },
      { label: '취소', cls: 'purple' },
    ],
  }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.addEventListener('pagehide', save);
  document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
}

/* ------------------------- 시작 ------------------------- */
function init() {
  const saved = load();
  if (saved) {
    S = saved;
    if (!S.run.scale) S.run.scale = 1;
  } else {
    S = freshState();
    S.run = newRun();
  }
  $('soundToggle').checked = !!S.sound;
  recalc(); bind(); renderAll();
  lastFrame = now();
  if (!R().trait) {
    openModal({
      title: '🎲 Reroll Life',
      body: `<div class="bigicon">🛋️</div><p><b>회귀하면 다른 인생.</b></p>
        <p>당신은 방구석 백수입니다.<br>백수를 마구 눌러 돈을 벌고, 운명의 카드를 골라 인생을 바꾸세요.<br>마음에 안 들면? <b>다시 굴리면 됩니다.</b></p>`,
      buttons: [{ label: '인생 굴리러 가기', cls: 'purple', onClick: startTraitRoll }],
    });
  } else {
    const away = (now() - (S.last || now())) / 1000;
    if (away > 60) handleAway(away);
    else if (R().pending) showChoiceModal();
  }
  setInterval(tick, 100);
  requestAnimationFrame(draw);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}

// 테스트/디버그용 핸들
window.RL = { get S() { return S; }, BAL, GENS, ROUTES, TRAITS, earn, buyGen, buyUp, pickCard, rerollCards, acceptTrait, rerollTrait,
  doRebirth, stoneGain, thresholds, goalAmount, recalc, incomePerSec, tapValue, drawCards, availableUps, setBuyAmt: n => { buyAmt = n; } };

init();
