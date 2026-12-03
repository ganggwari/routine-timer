# 루틴 타이머

스케줄 + 뽀모도로. React + Vite + Tailwind + shadcn/ui, PWA.

    npm install
    npm run dev       # 개발 서버
    npm run build     # dist/ 생성

- 요일별 기본 루틴: `public/routine.csv` 수정 → 앱 기록 화면의 "루틴 파일 다시 불러오기"
- 데모 속도(작업 10초/휴식 5초): 앱 기록 화면 설정에서 켜고 끌 수 있음
- 배포: main 브랜치에 push하면 `.github/workflows/deploy.yml`이 GitHub Pages에 자동 배포
