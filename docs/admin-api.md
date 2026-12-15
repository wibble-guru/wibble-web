# 어드민 API

사이트 어드민(`/admin`)이 테스트·카테고리를 등록·수정할 때 쓰는 Wibble API 서버(`https://api.wibble.guru`)의 어드민 엔드포인트입니다.
백엔드에 구현돼 있고 Swagger에도 있습니다 (호출 코드: [`src/lib/admin/api.ts`](../src/lib/admin/api.ts)).
어드민은 공개 API를 쓰지 않습니다. 사이트 서버의 `WIBBLE_ADMIN_TOKEN`이 없거나 틀려 거부되면(401/403) 어드민 화면은 404를 띄웁니다.

## 공통

- 인증: `Authorization: Bearer <WIBBLE_ADMIN_TOKEN>` — 사이트 서버만 호출합니다 (브라우저에서 직접 부르지 않음, CORS 불필요)
- 토큰이 없거나 틀리면 `401`/`403`
- 등록·수정은 JSON 또는 이미지 첨부용 `multipart/form-data`를 받습니다. 오류 응답의 `ProblemDetail.detail`을 어드민에 그대로 보여줍니다.
- 없는 항목은 `404` → 어드민도 404 화면

## 테스트

| 메서드 · 경로 | 설명 | 응답 |
|---|---|---|
| `GET /api/admin/psychology-tests?size=100` | 비공개 포함 전체 | `{ items: AdminTest[] }` |
| `GET /api/admin/psychology-tests/{slug}` | 하나 | `AdminTest` · 없으면 404 |
| `POST /api/admin/psychology-tests` | 새로 만들기 (본문 `TestInput`) | `201` + `AdminTest` · slug 중복이면 **409** |
| `PUT /api/admin/psychology-tests/{slug}` | 전체 수정 (본문 `TestInput`, slug는 바뀌지 않음) | `AdminTest` |
| `DELETE /api/admin/psychology-tests/{slug}` | 삭제 | `204` |
| `GET /api/admin/psychology-tests/{slug}/artwork/{slot}/{version}` | 비공개 포함 저장 이미지 미리보기 | 이미지 파일 · 없으면 404 |

```ts
type TestInput = {
  slug: string;               // ^[a-z0-9][a-z0-9_-]{0,63}$ (대소문자 무시). 사이트 주소 /t/{slug}
  title: string;
  description: string;
  status: "PUBLISHED" | "DRAFT"; // DRAFT는 공개 API 목록·상세에서 빠짐 (상세 404)
  categorySlugs: string[];    // 순서 = 표시 순서. 공개 응답의 categories/category에 반영
  gameUrl: string | null;     // 게임 주소. 예: https://game.wibble.guru/court/
  thumbnailUrl: string | null;
  // ↓ 꾸밈 값. 공개 API(GET /api/psychology-tests, /{slug}) 응답에도 같은 이름으로 내려주세요
  emoji: string | null;
  thumbnailColor: "sky" | "pink" | "lemon" | "mint" | "lilac" | "peach" | null;
  posterTitle: string | null; // "\n"으로 줄 나눔
  titleFont: string | null;   // src/lib/title-fonts.ts 키
  shadeColor: string | null;  // 카드 "#rrggbb", 자동은 null
  cardGradient?: boolean;
  bannerShadeColor?: string;  // 배너 "#rrggbb" 또는 "auto"
  bannerGradient?: boolean;   // false이면 홈 배너 이미지를 원래 색으로 표시
  durationMinutes: number | null;
  shareImageUrl: string | null;
  warnings: { emoji: string | null; label: string }[];
  featured: boolean;          // 홈 "오늘의 테스트" 배너
};

// 공개 PsychologyTestResponse + 위 꾸밈 값 + status
type AdminTest = PsychologyTestResponse & Omit<TestInput, "categorySlugs" | "bannerGradient" | "cardGradient" | "bannerShadeColor"> & {
  status: "PUBLISHED" | "DRAFT";
  bannerGradient?: boolean | null;
  cardGradient?: boolean | null;
  bannerShadeColor?: string | null;
  cardImagePath: string | null;
  bannerImagePath: string | null;
};
```

`publishedAt`은 서버가 처음 `PUBLISHED`가 될 때 정해 주세요 (사이트는 14일 안이면 NEW 배지).

### 예상 소요 시간

기본 정보의 `durationMinutes`에 분 단위 양수를 입력합니다. 어드민 목록은 `sort=latest|shortest|longest`를 받으며 기본은 등록순입니다. 소요 시간을 비워 두면 짧은순과 긴순 모두 마지막에 표시됩니다.

### 카드·홈 배너 첨부

카드와 배너의 그라데이션은 각각 저장합니다. 스위치를 꺼도 색상은 유지합니다. 설정이 없으면 모든 카드와 프로토콜 제로를 제외한 배너에 그라데이션을 켭니다.

기존 작품의 배너 색이 미설정이면 공통 색과 작품별 왼쪽 색을 그대로 사용합니다. 배너 색을 지정하면 왼쪽에도 그 색을 사용하고, 자동으로 되돌리면 카드와 독립적으로 작품별 기본색을 사용합니다. 수정 요청에서 스위치나 배너 색을 생략하면 저장된 값을 유지합니다.

파일 첨부나 제거가 있는 등록·수정 요청은 `multipart/form-data`를 사용합니다.

- `test` 파트는 `application/json` 형식의 `TestInput`입니다.
- `card`와 `banner`는 각 1 MiB 이하의 JPEG, PNG, 정지 WebP 파일입니다. 한 변의 최대 길이는 4,096px이며, 전체 크기는 1,200만 화소 이하입니다.
- `removeCard`와 `removeBanner`에 각각 `true`를 보내면 해당 첨부를 지웁니다. 같은 슬롯의 파일과 제거 요청을 동시에 보낼 수 없습니다.
- 변경할 슬롯만 보내면 됩니다. JSON 등록·수정 요청은 기존 첨부를 유지합니다.

이미지 경로는 `/api/psychology-tests/{slug}/artwork/{slot}/{version}` 형식입니다. 공개 이미지에는 공개 중인 테스트만 접근할 수 있고, 관리자 미리보기는 로그인 세션이 있는 사이트 서버를 경유합니다.

## 카테고리

| 메서드 · 경로 | 설명 | 응답 |
|---|---|---|
| `GET /api/admin/psychology-categories` | 전체 (표시 순서대로) | `{ slug, name }[]` |
| `POST /api/admin/psychology-categories` | 추가 `{ slug, name, displayOrder }` | `201` · 중복이면 409 |
| `PUT /api/admin/psychology-categories/{slug}` | 수정 `{ slug, name, displayOrder }` | `200` |
| `DELETE /api/admin/psychology-categories/{slug}` | 삭제 (쓰는 테스트가 있으면 409 + detail) | `204` |

## 사이트 쪽

- 어드민에서 저장·삭제하면 사이트 캐시(목록·카테고리·해당 테스트)를 바로 비웁니다.
- 백엔드에서 직접 데이터를 고쳤다면 어드민 편집 화면의 "사이트 캐시 비우기" 또는 `POST /api/revalidate`(docs/api.md)를 쓰면 됩니다.
- 공개 API가 꾸밈 값을 내려주면 [`src/lib/api/wibble.ts`](../src/lib/api/wibble.ts)가 그 값을 먼저 쓰고, 없으면 지금처럼 기본값을 씁니다.

## 대시보드

`/admin/dashboard`에서 공개 게임의 순위와 일별 수치를 조회한다. API #51의 `GET /api/admin/dashboard`가 반환한 한국 날짜를 기준으로 오늘·7일·30일·전체·직접 지정 기간을 선택한다. 표본 데이터는 사용하지 않는다. 그래프는 선택 기간과 직전 동일 일수를 비교하며 전체 기간은 비교하지 않는다. CSV에는 현재 순서와 기간의 네 지표 합계를 담는다.

- 조회수는 상세 방문 수다. 기존 iframe 로드 집계는 시작 수에서 제외한다.
- 웹은 지정한 게임 창과 출처에서 받은 `wibble:metric` 메시지만 처리한다. READY는 연동 여부, START와 COMPLETE는 실제 시작 및 결과 도달, SHARE는 기기 공유 성공 응답이다. 판 ID는 웹에서 생성한다.
- 공유 수에는 기기 공유 API가 성공을 반환한 횟수와 카카오 서버가 확인한 전송을 포함한다. 기기 공유는 실제 수신을 보장하지 않는다. 카카오 집계에는 SDK 키, API의 공유 주소 및 대표 어드민 키, 공유 웹훅 설정이 필요하다. 코드 준비 전에 보낸 카카오 공유는 집계되지 않는다.
- 최초 연동일 전의 시작·완료는 미수집으로 구분한다. 연동 첫날에는 일부 시간만 집계될 수 있다.
