// 선택 방식과 결과를 미리 비교할 수 있도록 공개 게임에만 붙이는 안내 문구
export const psychologyTests = new Map([
  ["mind-mart", "성격 테스트 · 나만의 영수증"],
  ["love-gem", "연애 심리테스트 · 원석 궁합"],
  ["life-shop", "가치관 테스트 · 100억 쓰기"],
  ["excuse-test", "상황별 심리테스트 · 핑계 유형"],
]);

export const topics = [
  {
    slug: "personality", title: "성격·연애 심리테스트 모음",
    question: "어떤 심리테스트부터 해 볼까요?",
    answer: "평소 성격이 궁금하면 편의점에서 야식을 고르고, 연애 유형이 궁금하면 좋아하는 사람과의 이야기를 시작해 보세요. 각자 받은 영수증이나 원석을 친구와 비교해 볼 수 있어요.",
    games: [...psychologyTests.keys()],
  },
  {
    slug: "taste", title: "취향 테스트",
    question: "글을 많이 읽지 않고 해 볼 수 있는 테스트가 있나요?",
    answer: "음악 취향은 두 곡 중 한 곡을 여섯 번 골라 앨범으로, 추구미는 사진을 아홉 번 골라 고양이 카드로 확인해요. 친구와 같은 테스트를 하고 서로의 결과를 맞혀 보세요.",
    games: ["music-taste", "chugumi", "year-guess"],
  },
  {
    slug: "quiz", title: "상식 퀴즈와 IQ 테스트",
    question: "상식 퀴즈와 IQ 테스트는 어떤 차이가 있나요?",
    answer: "상식 퀴즈는 다섯 분야에서 20문제를 풀어요. IQ 테스트는 도형과 암호 등 12문제에서 규칙을 찾아요. 둘 다 해설이 있어 틀린 문제를 다시 짚어 볼 수 있어요. IQ 테스트는 재미로 즐기는 퍼즐이에요.",
    games: ["common-sense-quiz", "iq-test", "meme-second-half-2026"],
  },
  {
    slug: "dialect", title: "사투리 능력고사",
    question: "경상도 사투리와 제주어는 어떤 문제로 비교할 수 있나요?",
    answer: "경상도편에서는 시장에서 들은 손님의 부탁을, 제주도편에서는 귤밭에서 들은 인사말을 해석해요. 각 지역마다 열 문제씩 풀고 어느 쪽 표현이 더 익숙한지 점수를 비교해 보세요.",
    games: ["satoori-exam", "jeju-exam"],
  },
  {
    slug: "fortune", title: "오늘의 운세와 타로",
    question: "생년월일을 입력하지 않고 운세를 볼 수 있나요?",
    answer: "해질녘 타로에서는 궁금한 일 하나를 떠올리고 세 장을 고르면 과거와 현재, 미래 순서로 카드를 읽을 수 있어요. 생일로 오늘의 운세를 보고 싶다면 별자리 우체국에서 편지를 받아 보세요.",
    games: ["velvet-tarot", "constellation-post-office", "saju-mountain", "past-life-vending"],
  },
  {
    slug: "new-year-2027", title: "2027 신년 운세 뽑기",
    question: "새해에 친구와 함께 나눌 만한 운세가 있나요?",
    answer: "포춘쿠키를 구워 깨면 새해 운세를 읽고 반쪽을 친구에게 건넬 수 있어요. 올해의 소원을 간직하고 싶다면 복주머니를 열어 나만의 새해 부적을 뽑아 보세요.",
    games: ["fortune-cookie", "new-year-2027"],
  },
  {
    slug: "horror", title: "공포 웹게임",
    question: "괴담을 읽는 게임과 시간 안에 탈출하는 게임 중 무엇을 고를까요?",
    answer: "낯선 근무 수칙을 읽고 단서를 찾고 싶다면 심야 편의점을, 물이 차오르는 골목에서 5분 안에 등대를 찾고 싶다면 만조를 골라 보세요. 시작 전 각 게임의 공포 요소 안내를 확인해 주세요.",
    games: ["midnight-store", "manjo"],
  },
  {
    slug: "choices", title: "선택형 스토리 게임",
    question: "추리와 생존 중 어떤 이야기를 먼저 해 볼까요?",
    answer: "사건의 시간 순서를 따져 판결하고 싶다면 12분 앞선 자백을 추천해요. 제한된 자원을 어디에 쓸지 고민하고 싶다면 프로토콜 제로에서 우주선의 다섯 구역 중 두 곳을 선택해 보세요.",
    games: ["12-minute-confession", "protocol-zero", "checkpoint-17", "quit"],
  },
];

export const topicPath = (slug: string) => `/topics/${slug}`;
export const findTopic = (slug: string) => topics.find((topic) => topic.slug === slug);
