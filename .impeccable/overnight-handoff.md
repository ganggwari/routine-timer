# 루틴 타이머 작업 인수인계

작업 하나를 마칠 때마다 맨 아래에 한 단위씩 덧붙인다. 다음 실행은 이 파일을 먼저 읽고, 끝난 단계는 건너뛰고 이어서 한다.

형식:

```
## YYYY-MM-DD HH:MM · <단계> · <작업 이름>
- 작업: 무엇을 왜 바꿨는지 한두 줄
- 수정한 파일: 경로 (무엇을 바꿨는지 짧게)
- 확인: 빌드 / 브라우저에서 본 것
- 남은 것·위험: 없으면 "없음"
- 상태: 완료 | 진행 중(어디까지)
```

## 단계 체크리스트
- [x] 1단계: 임페커블 남은 수정 (F18, F6·F29 재확인)
- [x] 2단계: 처음 접속하는 사람을 위한 안내 화면
- [x] 3단계: /impeccable polish

---

## 2026-12-14 21:00 · 준비 · 이 세션에서 끝낸 작업 (커밋 안 됨, 사용자가 직접 커밋)
- 작업: 색연필 손그림 C안 디자인 적용, 임페커블 F7·F16·F21·F22·F24·F25·F26·F27 처리
- 수정한 파일:
  - src/index.css (크림 종이 팔레트, 고운돋움, 종이 결, `.water`·`.water-faint`·`.pencil-edge` 유틸)
  - src/components/PencilDefs.tsx (새 파일: 연필 SVG 필터 #pencil-wob, #pencil-grain), src/App.tsx (PencilDefs 마운트)
  - src/components/FishArt.tsx (색연필 물고기, 바깥 윤곽만, 못 만난 종은 점선 실루엣)
  - src/components/Aquarium.tsx (둥근 수조·연필 테두리·사선 물·모래·수초)
  - src/views/MainView.tsx (날짜 "12월 14일 (월)", 요약 줄 축약, 끝낸 일정 1줄 유지, 건너뛰기 버튼, Space 단축키, 물고기 고르기 버튼을 수조 안으로)
  - src/useApp.ts (작업·휴식 프리셋 PACES/setPace, skipBreak, 알림 거부 안내 토스트, theme-color)
  - src/lib/notify.ts, src/lib/storage.ts (routine.pace), src/views/HistoryView.tsx (프리셋 토글), src/views/DexView.tsx, src/components/FishPickSheet.tsx (`.water`)
  - index.html, public/manifest.webmanifest (theme color #F6EFE4), package.json (@fontsource/gowun-dodum 추가, pretendard 제거)
- 확인: npm run build 통과, 375px 브라우저 확인
- 남은 것·위험: 휴대폰에서 물고기 필터 성능 미확인. F18 남음.
- 상태: 완료

## 2026-12-14 21:20 · 1단계 · F18 내 수조
- 작업: 대기 화면 수조에 도감에 담은 물고기 중 최근 6종이 늘 헤엄치게 했다(세션 중에는 지금처럼 새 손님 물고기). 내 물고기가 있으면 "집중하는 동안…" 안내 문구는 숨긴다. F6(구분선은 preview 기준)·F29(작업 중 강조 카드 = 대기와 같은 카드 + 연필 테두리)는 코드로 이미 처리된 것 확인.
- 수정한 파일: src/views/MainView.tsx (`mine`, `tankFish` 계산, caption 조건, Aquarium species={tankFish})
- 확인: tsc 통과. 브라우저 375px: 도감 5종 → 대기 수조 "물고기 5마리", 시작 → "물고기 1마리"(세션 손님). localStorage 되돌림.
- 남은 것·위험: 없음 (데이터 키 변경 없음)
- 상태: 완료

## 2026-12-14 21:45 · 2단계 · 처음 접속 안내 화면
- 작업: 처음 여는 사람에게 한 번만 3장짜리 안내를 띄운다(① 할 일을 시각과 함께 → 시각 순 진행 ② 시작 = 50분 집중·10분 휴식, 설정에서 25/45분 ③ 물고기가 찾아오고 휴식 때 도감에 담기). 건너뛰기(1·2장), Esc로 닫기, 마지막 "시작하기". 조건: routine.onboarded·routine.sessions·routine.dex 가 모두 없을 때만.
- 수정한 파일:
  - src/components/Onboarding.tsx (새 파일: 안내 3장, 진행 점, 다음/시작하기 버튼 포커스)
  - src/App.tsx (표시 조건 계산, 끝내면 routine.onboarded=1 저장, Onboarding 마운트)
  - src/lib/storage.ts (K.onboarded 키 추가)
- 확인: tsc 통과. 브라우저 375px: 저장소 비운 상태에서 1/3→3/3 넘김, 버튼 포커스 유지, "시작하기" 후 닫히고 routine.onboarded="1". 세션 기록이 있는 상태에서는 안 뜸. (테스트 브라우저에는 routine.onboarded=1 을 남겨 둠)
- 남은 것·위험: 세션을 한 번도 끝내지 않았고 도감도 없는 기존 사용자에게는 한 번 뜬다(의도된 범위로 둠).
- 상태: 완료

## 2026-12-14 22:10 · 3단계 · impeccable polish (메인 + 안내 화면)
- 작업: impeccable shot(390·1440)과 375px 화면으로 점검해 고친 것
  1) 넓은 버튼·카드의 연필 테두리가 군데군데 끊겨 보임 → 테두리 전용 완만한 필터 #pencil-edge 를 따로 두고(물고기·수초는 기존 #pencil-wob 유지) 선 굵기 1.75px로
  2) 안내 화면을 열자마자 "다음" 버튼에 굵은 포커스 링 → 처음엔 대화상자 자체에 포커스, 장을 넘길 때만 버튼에 포커스
  3) 빈 수조(대기) 물색이 크림 바탕과 섞여 회색으로 보임 → `.water-faint` 하늘색 채도 올림
  4) 텍스트 선택 색을 브라우저 기본 파랑 → 팔레트 분홍으로(::selection)
  확인만 하고 둔 것: 고운돋움 숫자 폭이 일정해 타이머가 흔들리지 않음(11:11·00:00·47:58 모두 같은 폭), 보조 글자 대비 약 4.8:1.
- 수정한 파일: src/components/PencilDefs.tsx (#pencil-edge 필터 추가), src/index.css (.pencil-edge 필터·굵기, .water-faint, ::selection), src/components/Onboarding.tsx (첫 포커스 위치)
- 확인: npm run build 통과, oxlint 새 경고 없음(남은 7건은 기존 ui 컴포넌트·FishPickSheet·useApp refs). shot 390/1440에서 테두리 끊김·포커스 링 사라짐 확인.
- 남은 것·위험: 휴대폰 실기기에서 필터 성능 미확인. 이전 critique 스냅샷은 현재 파일과 달라져 닫지 않음(critique-storage latest 결과 없음).
- 상태: 완료
