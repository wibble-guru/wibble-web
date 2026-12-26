/** 입장 전에 공개할 사투리 고사 공유 제목과 대표 이미지. */
export const satooriSharePreview = {
  gamePath: "/t/satoori-exam",
  gatePath: "/access/satoori-exam",
  imagePath: "/artwork/satoori-exam/share.jpg",
  title: "사투리 고사 - 경상도편",
  description: "경상도 사투리 열 문제, 니는 몇 점이고?",
} as const;

export const checkpointSharePreview = {
  gamePath: "/t/checkpoint-17",
  gatePath: "/access/checkpoint-17",
  imagePath: "/artwork/checkpoint-17/share.jpg",
  title: "마지막 도장 · 제17검문소",
  description: "전쟁 23일째, 마지막 대피로가 닫히기까지 두 시간. 당신은 누구를 통과시키겠습니까?",
} as const;

export const yearGuessSharePreview = {
  gamePath: "/t/year-guess",
  gatePath: "/access/year-guess",
  imagePath: "/artwork/year-guess/share.jpg",
  title: "너 몇 년생인지 알겠다!",
  description: "학교에서 따라 부르던 노래부터 친구들과 하던 게임까지, 추억만으로 네가 몇 년생인지 맞혀 볼게!",
} as const;

export const jejuSharePreview = {
  gamePath: "/t/jeju-exam",
  gatePath: "/access/jeju-exam",
  imagePath: "/artwork/jeju-exam/share.jpg",
  title: "사투리 고사 - 제주도편",
  description: "감저와 지슬, 어느 쪽이 감자일까요? 제주어 열 문제에 도전해 보세요.",
} as const;

export const loveGemSharePreview = {
  gamePath: "/t/love-gem",
  gatePath: "/access/love-gem",
  imagePath: "/artwork/love-gem/share.jpg",
  title: "내 사랑의 원석 찾기",
  description: "사랑에 빠진 나는 어떤 빛을 낼까? 열두 번의 선택으로 나의 원석과 잘 어울리는 원석을 찾아보세요.",
} as const;

export const lifeShopSharePreview = {
  gamePath: "/t/life-shop",
  gatePath: "/access/life-shop",
  imagePath: "/artwork/life-shop/share.jpg",
  title: "인생 상점",
  description: "100억 원으로 어떤 인생을 살래요? 스무 번의 선택을 마치면 나만의 인생 포스터와 영수증이 나와요.",
} as const;

export const fortuneCookieSharePreview = {
  gamePath: "/t/fortune-cookie",
  gatePath: "/access/fortune-cookie",
  imagePath: "/artwork/fortune-cookie/share.jpg",
  title: "2027 행운의 포춘쿠키",
  description: "여섯 가지 선택으로 쿠키를 굽고 친구에게 행운을 반쪽 선물해 보세요.",
} as const;

export const firstBiteExamSharePreview = {
  gamePath: "/t/first-bite-exam",
  gatePath: "/access/first-bite-exam",
  imagePath: "/artwork/first-bite-exam/share.jpg",
  title: "첫끼 특급 감각고사",
  description: "빵은 정확히 반으로, 음료는 넘치기 직전까지! 네 가지 감각으로 도전하는 400점 만점의 요리 시험. 나는 몇 급 조리사일까?",
} as const;

export const iqTestSharePreview = {
  gamePath: "/t/iq-test",
  gatePath: "/access/iq-test",
  imagePath: "/artwork/iq-test/share.jpg",
  title: "위블 IQ 테스트",
  description: "도형부터 비밀번호까지, 구루가 준비한 열두 문제. 전부 맞히면 다음 출제자는 나일지도?",
} as const;

export const commonSenseQuizSharePreview = {
  gamePath: "/t/common-sense-quiz",
  gatePath: "/access/common-sense-quiz",
  imagePath: "/artwork/common-sense-quiz/share.jpg",
  title: "이 정도는 기본 상식이지?",
  description: "‘사흘’은 며칠이고 호주의 수도는 어디일까? 다섯 분야에서 고른 상식 20문제, 나는 몇 개나 맞힐 수 있을까?",
} as const;

export const sharePreviews = [commonSenseQuizSharePreview, iqTestSharePreview, firstBiteExamSharePreview, fortuneCookieSharePreview, lifeShopSharePreview, loveGemSharePreview, jejuSharePreview, satooriSharePreview, checkpointSharePreview, yearGuessSharePreview] as const;
