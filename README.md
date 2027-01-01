# Wibble

가볍게 즐기는 1분 심리테스트. Next.js 16 (App Router, Cache Components) + Tailwind v4 + pnpm.
테스트 화면에서 **따로 호스팅된 게임을 iframe으로** 띄우고, 게임이 끝나면 결과 페이지로 이동해 카카오톡·인스타 스토리로 공유합니다.
모바일 우선이고, 768px 이상에서 PC 레이아웃(16:9 게임 + 전체화면)으로 넓어집니다.

## 시작하기

```bash
pnpm install
cp .env.example .env.local   # WIBBLE_API_URL 등 채우기
pnpm dev
```

앱 안에 목업 데이터는 없습니다. 모든 콘텐츠는 `WIBBLE_API_URL`의 서버에서 가져오며,
서버가 구현할 엔드포인트와 응답 형식은 **[docs/api.md](docs/api.md)** 에 정리되어 있습니다.

홈과 테스트는 바로 열리고 어드민은 별도 로그인이 필요합니다. 서버 인증용 `WIBBLE_ADMIN_TOKEN`은 API와 웹에 같은 값으로 설정하고 로컬 개발에는 별도 값을 사용합니다. 지정된 iframe이 요청하면 웹 서버가 게임별로 60초간 한 번만 쓸 수 있는 실행권을 받습니다.

## 환경 변수

| 이름 | 필수 | 설명 |
|---|---|---|
| `WIBBLE_API_URL` | ✓ | 콘텐츠 API 주소 |
| `WIBBLE_API_TOKEN` | | API가 인증을 요구할 때 Bearer 토큰 |
| `WIBBLE_API_TIMEOUT_MS` | | 요청 타임아웃 (기본 8000) |
| `WIBBLE_IMAGE_HOSTS` | | 썸네일 이미지가 API와 다른 도메인이면 쉼표로 나열 |
| `REVALIDATE_SECRET` | ✓(운영) | 캐시 무효화 웹훅 인증값 |
| `NEXT_PUBLIC_SITE_URL` | ✓(운영) | 배포 도메인 — 공유 링크·OG 이미지 절대 주소 |
| `NEXT_PUBLIC_KAKAO_JS_KEY` | | 카카오 JavaScript 키 (Kakao Developers에 도메인 등록 필요) |
| `ADMIN_PASSWORD` | | 어드민(`/admin`) 로그인 비밀번호. 비우면 어드민 꺼짐 |
| `ADMIN_SESSION_SECRET` | | 어드민 로그인 쿠키 서명 키 (기본: 비밀번호에서 생성) |
| `WIBBLE_ADMIN_TOKEN` | ✓ | 서버 인증용 키를 파생하는 서버 비밀값 겸 어드민 API 토큰 ([docs/admin-api.md](docs/admin-api.md)) |

## 화면

| 경로 | 내용 |
|---|---|
| `/` | 오늘의 테스트 · 이번 주·역대 인기 순위 · 주제별 테스트 · 위블 이용 안내 |
| `/topics/[slug]` | 주제별 선택 방법과 공개 게임 목록 |
| `/tests?category=&sort=new\|popular` | 전체/인기 테스트 목록 |
| `/search?q=` | 검색 |
| `/t/[slug]` | 테스트 플레이 (모바일 전체 높이 / PC 16:9 · 처음부터 · 전체화면). 공포 테스트는 시작 전 경고 |
| `/t/[slug]/result/[playId]?r=…` | 결과 카드(공포 테마는 어두운 톤) · 공유 · 추천. 결과 내용은 쿼리로 받음 (서버 저장 없음) |
| `POST /api/revalidate` | 콘텐츠 변경 시 캐시 즉시 갱신 (docs/api.md) |
| `/admin` | 어드민: 테스트 등록·수정(게임 주소·꾸밈 값·게임 미리보기), 카테고리 관리. 저장은 백엔드 어드민 API 필요 ([docs/admin-api.md](docs/admin-api.md)) |

## Google 검색 확인

`node scripts/check-google.mjs`로 운영 사이트맵에 포함된 모든 페이지의 초기 HTML을 검사한다.
로컬에서는 `NEXT_PUBLIC_SITE_URL=https://www.wibble.guru`로 빌드한 뒤 실행 중인 서버 주소를 인자로 전달한다.
예를 들어 `node scripts/check-google.mjs http://127.0.0.1:3000`을 사용한다.

실제 색인 여부는 [Search Console](https://search.google.com/search-console?resource_id=https%3A%2F%2Fwww.wibble.guru%2F)의 URL 검사에서 확인한다.
홈과 `/topics/personality`의 사용자 선언 표준 URL과 Google이 선택한 표준 URL을 비교한다.
검색 실적은 국내 웹 검색에서 정확한 검색어 `심리테스트`와 브랜드 검색어 `위블`, `wibble`을 분리해
노출수·클릭수·CTR·평균 게재순위를 같은 기간 단위로 비교한다. 데이터가 없는 기간을 0위로 기록하지 않는다.

## 구조

```
src/
  lib/api/
    schemas.ts     서버 응답 계약 (zod). 필수 값은 엄격, 꾸밈 값은 기본값으로 대체
    client.ts      fetch + 인증 헤더 + 타임아웃 + 응답 검증, 오류 종류 구분
    queries.ts     페이지가 쓰는 데이터 함수 ("use cache" + cacheLife + cacheTag)
  lib/game-bridge.ts  iframe 게임 ↔ 사이트 postMessage 규약
  lib/shared-result.ts 게임 결과 ↔ 결과 페이지 쿼리 변환
  app/(site)/      PC 상단 내비 + 푸터가 붙는 일반 화면
    (browse)/      홈·목록·검색 (모바일 상단바 + 하단 탭바)
    t/             테스트·결과 화면
  app/not-found.tsx 404 (내비·푸터 없이 단독 화면, Figma "07 404")
  components/
    GamePlayer.tsx 게임 iframe · 16:9 · 전체화면 · 처음부터 · 공포 경고
    TestBits.tsx   썸네일 · 카드 · 랭킹 행 · 배지
    ResultCard.tsx 결과 카드 (기본 / 공포)
    ShareButtons.tsx 카카오톡 · 인스타 스토리 · 링크 복사
```

데이터를 다른 곳(DB, CMS 등)에서 가져오고 싶다면 `src/lib/api/queries.ts`의 함수 안쪽만 바꾸면 됩니다.
페이지는 이 함수들과 `schemas.ts`의 타입에만 의존합니다.

## 디자인

- Figma: Wibble 화면·컴포넌트·공포 테마 예시
- 토큰(색·둥글기·폰트)은 `src/app/globals.css`의 `@theme`에 Figma 스타일 가이드와 같은 값으로 정의
- 폰트: SUIT Variable (`src/app/fonts`, SIL OFL)
