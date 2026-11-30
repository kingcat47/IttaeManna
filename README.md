# 이때만나

분당올림픽스포츠센터 공개 강좌 자료에서 조회 기준일이 시작일과 종료일 사이인 강좌를 찾습니다. 기본 조회 기준일은 2026년 12월 1일이며 화면에서 변경할 수 있습니다. 특강과 학교단체 프로그램은 별도 공개 목록에서 확인할 수 있습니다. 실제 수강신청 가능 여부는 센터 실시간 등록현황에서 확인합니다.

```bash
npm ci
npm run dev
```

[분당스포츠센터 강좌정보](https://www.data.go.kr/data/15118652/fileData.do) 2026-11-23 공개본을 사용합니다. `DATA_GO_KR_SERVICE_KEY`를 `.env.local`에 설정하면 서버가 해당 버전의 API 자료를 읽습니다. 키가 없거나 API가 실패하면 배포에 포함된 JSON을 같은 조회 기준일로 필터링합니다.

Node.js 22.18 이상에서 `node scripts/importBundangCourses.mjs "원본.csv" "제외목록.csv" 2026-12-01`을 실행하면 배포용 JSON과 날짜별 제외 목록을 다시 생성합니다. 같은 기준일에 동일 강좌번호가 중복되면 시작일, 시작월일, 일련번호 순으로 최신 행을 사용합니다. 종목별 강좌와 희망 시간 분포는 공개하며 편성 비교에는 정규 시간표를 사용합니다.

## 구글 로그인 설정

1. Firebase 프로젝트에 웹 앱을 추가하고 Authentication의 로그인 제공업체에서 Google을 켭니다.
2. `.env.example`을 `.env.local`로 복사하고 웹 앱 설정의 `apiKey`, `authDomain`, `projectId`, `appId`를 채웁니다.
3. Authentication 설정의 승인된 도메인에 개발 주소의 호스트(예를 들어 `localhost`)와 배포 도메인을 추가합니다. 설정을 저장한 뒤 개발 서버를 다시 시작합니다.

[Firebase 웹 구글 로그인 안내](https://firebase.google.com/docs/auth/web/google-signin)

강좌표와 집계는 공개됩니다. 희망 시간을 남기거나 취소할 때 서버에서 Firebase 토큰을 검증합니다. `.bansanghoe/demand-accounts.json`에는 프로젝트별 Firebase 계정 ID와 희망 시간만 저장하며, 같은 계정의 같은 종목·요일 조합·시작 시각은 한 건으로 집계됩니다.

`npm run build` 후 `npm run preview`에서도 저장 API를 사용할 수 있습니다. 정적 파일만 배포하면 의견 저장 API는 함께 배포되지 않습니다.

## 가상 응답으로 화면 확인

`npm run dev:mock`으로 실행하면 `server/mocks/demand.ts`의 시연용 응답이 실제 집계 로직을 거쳐 표시됩니다. 이 모드에서 새로 등록한 희망 시간은 `.bansanghoe/mock`에 저장됩니다.

## 사용한 React 템플릿

백엔드 개발자가 협업 전 프론트엔드 구조에 익숙해질 수 있도록 만든 템플릿.

프론트엔드에 익숙하지 않다면 [GUIDE_FOR_BACKEND.md](./GUIDE_FOR_BACKEND.md)를 참고하세요.

## 사용 방법

```bash
npx create-oj-react my-project
cd my-project
npm run dev
```

## 기술 스택

- Vite 7 + React 19 + TypeScript
- SCSS Modules
- react-router-dom v7
- lucide-react
- Pretendard

## 프로젝트 구조

```
src/
  components/
    ui/          # 재사용 가능한 UI 컴포넌트 (Button, Input 등)
    layout/      # 페이지 레이아웃
    only-page/   # 특정 페이지에서만 쓰는 컴포넌트
  pages/         # 페이지 컴포넌트
  hooks/         # 커스텀 훅
  styles/        # 전역 스타일, 디자인 토큰
  types/         # 타입 정의
  utils/         # 유틸리티 함수
  router.tsx     # 라우트 정의
  main.tsx       # 앱 진입점
```
