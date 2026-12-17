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

export const jejuSharePreview = {
  gamePath: "/t/jeju-exam",
  gatePath: "/access/jeju-exam",
  imagePath: "/artwork/jeju-exam/share.jpg",
  title: "사투리 고사 - 제주도편",
  description: "감저와 지슬, 어느 쪽이 감자일까요? 제주어 열 문제에 도전해 보세요.",
} as const;

export const sharePreviews = [jejuSharePreview, satooriSharePreview, checkpointSharePreview] as const;
