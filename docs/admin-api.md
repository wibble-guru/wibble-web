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
  featured: boolean;          // 추천 표시 여부 (홈 배너 선정과 무관)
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

`/admin/dashboard`에서 전체 현황, 콘텐츠 분석, 사용자 분석을 조회한다. 서버는 관리자 로그인 확인 후 `GET /api/admin/dashboard/growth`에 한국 날짜 `from`과 `to`를 전달한다. 기본 기간은 최근 7일이고 오늘·30일·전체·직접 지정도 지원한다. 일별 시계열에는 직전 같은 길이의 구간이 포함될 수 있으므로 선택 기간과 나눠 집계한다. 전체 기간이나 수집 첫날처럼 비교 구간이 없으면 증감을 생략한다.

- 조회수는 상세 방문 수다. 기존 iframe 로드 집계는 시작 수에서 제외한다.
- 웹은 지정한 게임 창과 출처에서 받은 `wibble:metric` 메시지만 처리한다. READY는 연동 여부, START와 COMPLETE는 실제 시작 및 결과 도달, SHARE는 기기 공유 성공 응답이다. 판 ID는 웹에서 생성한다.
- 공유 수에는 기기 공유 API가 성공을 반환한 횟수와 카카오 서버가 확인한 전송을 포함한다. 기기 공유는 실제 수신을 보장하지 않는다. 카카오 집계에는 SDK 키, API의 공유 주소 및 대표 어드민 키, 공유 웹훅 설정이 필요하다. 코드 준비 전에 보낸 카카오 공유는 집계되지 않는다.
- 2026년 12월 15일 14시 15분 7초(한국 시간)를 기점으로 첫날만 기존 누적 건수를 뺀다. 원본은 유지하며 일별 집계와 비동기 반영으로 시각 경계에 오차가 있을 수 있다. 방문자·세션·단계는 `trackingSince`부터 관측한 데이터만 사용한다.
- `POST /api/analytics/visits`는 사이트, 상세, 결과 방문을 기록한다. 브라우저 식별자는 90일 뒤에 교체하며 미활동 30분 뒤 새 세션을 만든다. 수집 중지 또는 추적 거부 설정이 있으면 보내지 않는다. 서버에서 브라우저와 세션을 연결할 수 있는 기간은 최근 180일이다.
- 게임에서 `STEP`과 `ANSWER`는 각 판의 단계별 첫 도달과 첫 응답만 기록한다. 선택 번호, 정오, 경과 시간, 결과 유형을 사용한다. 이름과 직접 쓴 답변은 보내지 않는다. 미완료는 완료 기록이 없는 판의 마지막 단계로, 진행 중인 판도 포함한다.
- 새 세션의 첫 방문에만 브라우저가 이전 사이트를 분류한 `referrerSource`를 보낸다. 이전 주소와 검색어는 전송하지 않는다. 위블 내부 이동과 출처 누락은 직접 접속·출처 불명, 미분류 외부 도메인은 기타 외부로 묶는다.
- 사용자 분석의 `trafficSources`는 조회 기간에 시작된 세션 중 출처 수집 이후 기록을 사용한다. 위블 공유 링크로 시작한 세션은 제외한다. 경로별 순방문자 수(`visitors`)와 한 번 이상 게임을 시작한 사람 수(`playingVisitors`)는 기간 내 같은 브라우저를 경로마다 한 번씩 센다. 두 필드가 없으면 화면에는 —, CSV에는 빈칸을 표시한다. 경로별 비중은 표 전체 세션 수, 시작률은 해당 경로 세션 수, 완료율은 시작 세션 수, 공유율은 완료 세션 수를 분모로 사용한다. 경로별 CSV도 같은 기준이다.
- `via`와 카카오 `shareCode`로 유입을 연결한다. 원래 공유를 만든 방문자가 같은 브라우저에서 연 경우는 제외한다. 수신 세션마다 같은 게임의 첫 링크를 기준으로 도착 후 시작·완료·재공유를 집계한다. `COPY`는 링크 생성과 유입 경로에만 사용한다.
- 게임별 CSV는 현재 검색·정렬 결과를, 사용자 분석 CSV는 일별 신규·재방문을 내보낸다. 게임 상세에서는 단계별 CSV도 제공한다. 식별자와 공유 코드 원문은 포함하지 않는다.

### 전환과 실험 후보

| 지표 | 분자 | 분모 |
|---|---|---|
| 시작률 | 실제로 시작한 방문 | 게임 준비 또는 실제 시작 신호가 온 상세 방문 |
| 완료율 | 완료한 방문 | 실제로 시작한 방문 |
| 공유율 | 완료한 판에서 공유가 확인된 방문 | 완료한 방문 |
| 결과별 공유율 | 해당 결과에서 공유한 판 | 해당 결과로 완료한 판 |
| D1·D7 | 첫 방문 1일·7일 후 정확히 그 날짜에 다시 온 브라우저 | 해당 날짜가 온전히 지난 기간 내 신규 브라우저 |

건수는 이벤트 발생일 기준이다. 방문 전환은 상세 진입일 기준으로 방문마다 한 번만 센다. 같은 방문에서 여러 판을 플레이할 수 있다. 밈 모의고사는 기존 호스팅의 연동 신호가 들어오기 전까지 미연동으로 남는다. 해당 방문의 조회수는 포함하고 게임 전환에서는 제외한다.

다음 실험은 해당 단계의 게임과 나머지 게임에 각각 20건 이상 쌓였고 전환율이 5%p 이상 낮은 후보를 비교한다. 비율 차이에 해당 게임의 직전 단계 방문 수를 곱해 우선순위를 잡는다. 조회수와 공유율 그래프는 완료 방문 20건 이상인 게임들의 중앙값을 기준선으로 사용한다. 표본 기준은 탐색용이며 인과관계나 통계적 유의성을 뜻하지 않는다.

## 마케팅 분석

경로는 /admin/dashboard/instagram 이다. 관리자 세션과 서버 쪽 WIBBLE_ADMIN_TOKEN을 사용한다. 웹에는 Meta 인증 정보를 설정하지 않는다. API와 DB 마이그레이션을 먼저 배포한다.

- 계정 지표는 선택한 한국 날짜 범위 내 마지막 관측값이다. Meta 기본 기간의 조회·도달·반응·프로필 방문을 여러 시점에 걸쳐 더하지 않는다. 게시물은 게시일로 필터링하며 최신 누적값을 표시한다.
- CSV는 필터를 통과한 게시물의 시각별 관측 기록이다. 최근 1·3시간 증감은 마지막 관측 시각에서 해당 시간만큼 앞선 기록 중 ±10분 이내 가장 가까운 값을 기준으로 계산한다.
- 업로드 분석은 게시 후 지정한 경과 시점에 관측한 값의 중앙값이다. 신규 게시물의 24시간 성과는 24시간이 지나기 전에는 평가하지 않는다. 표본이 3개 미만이면 색상을 표시하지 않는다.
- 게시 전후 비교는 기존 growth/interval을 사용해 게시 시점부터 실제로 경과한 시간만큼 양쪽 기간을 맞춘다. 플레이는 이벤트 수, 유입은 세션 수다. 광고 효과나 인과관계를 추론하지 않는다.
- 추적 링크는 /?ig=코드 또는 /t/게임슬러그?ig=코드 형식이다. 프로필 공통 링크와 게시물 전용 링크에 서로 다른 코드를 사용한다. 추적 거부, 기존 세션, 공유 코드가 붙은 상세 링크는 캠페인 신규 유입에 포함하지 않는다.

## 유튜브 분석

/admin/dashboard/youtube는 관리자 인증 후 GET /api/admin/dashboard/youtube를 조회한다. 최근 공개 영상의 누적 지표와 관측 시점별 증감, YouTube Analytics의 28일 통계, 최근 7일간 위블 유입을 구분한다. 게시 시각과 수집 시각은 한국 시각, 분석 보고서 날짜는 미국 태평양 시각이다. 게시 전후 비교는 기존 growth/interval API의 YOUTUBE 유입을 사용하며 개별 영상과 방문의 인과관계를 확정하지 않는다. 관측하지 않은 경과 시점은 추정하지 않는다.
