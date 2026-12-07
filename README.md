# 루틴 타이머

스케줄 + 뽀모도로. React + Vite + Tailwind + shadcn/ui, PWA.

    npm install
    npm run dev       # 개발 서버
    npm run build     # dist/ 생성

- 요일별 루틴은 앱의 "기록 · 설정 → 요일별 루틴"에서 편집합니다 (앱 안에 저장).
- `public/routine.csv`는 처음 실행할 때만 쓰이는 기본 루틴입니다. 이미 앱에 저장된 루틴은 덮어쓰지 않아요.
- 배포: main 브랜치에 push하면 `.github/workflows/deploy.yml`이 GitHub Pages에 자동 배포
