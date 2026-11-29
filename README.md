# 이때만나

분당올림픽스포츠센터의 2026년 5월 공개 강좌를 종목 카드에서 찾고 시작 시간으로 조회합니다. 원하는 강좌는 센터 공식 수강신청으로 연결하고, 원하는 시간이 없으면 희망 시간을 남길 수 있습니다. 현재 등록 가능 인원은 센터의 실시간 등록현황에서 확인합니다.

```bash
npm ci
npm run dev
```

[분당스포츠센터 강좌정보](https://www.data.go.kr/data/15118652/fileData.do)의 공공데이터포털 일반 인증키를 `.env.local`의 `DATA_GO_KR_SERVICE_KEY`에 설정하면 서버에서 해당 월의 강좌를 조회합니다. 키가 없거나 API에 연결하지 못하면 배포에 포함된 같은 달의 공개 자료 사본 228개를 사용합니다.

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
