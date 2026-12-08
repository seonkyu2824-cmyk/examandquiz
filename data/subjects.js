// 과목 목록. 세트가 접수되면 sets에 더한다.
// examDate는 확인된 것만 "YYYY-MM-DD"로 적는다. 확인 전이면 null.
window.EXAM_SUBJECTS = [
  { id: "physchem", name: "공업물리화학입문", examDate: "2026-12-14", sets: [
    { id: "final-v2", title: "기말 대비 예상 문제 v2 — 17문항 (열화학 1 · 3장 6 · 3·4장 연결 3 · 4장 3 · 5장 4)", group: "기말 대비",
      count: 17, verified: true,
      note: "물리화학팀이 출제한 예상 문제입니다. 각 20점, 범위 10/26~12/2 강의(12/7 강의분 없음). 70분 모의용 10문항: N16 · N04 · N02 · N01 · N17 · N09 · N10 · N12 · N13 · N14. 스스로 푼 뒤 풀이를 펼쳐 봅니다." }
  ] },
  { id: "thermofluid", name: "열유체역학개론", examDate: null, sets: [
    { id: "fluid31", title: "유체 31문항 (기출 11 + 교재 지정 20)", group: "기말 대비",
      count: 31, verified: true,
      note: "White 유체역학 1장 7문항, 3장 24문항. 2023~2025 기말 기출 11문항 포함. 문제는 영어 원문이고, 한국어 번역은 풀이를 열면 보입니다. 계산형이라 스스로 푼 뒤 풀이를 펼쳐 봅니다." },
    { id: "fluid5-hw4", title: "유체 5장 차원해석 8문항 (숙제4 7 + 2025 기출 1)", group: "기말 대비",
      count: 8, verified: true,
      note: "White 유체역학 5장 숙제4 지정 7문항과 2025 기말 #4. P5.29는 2025 기말 #5와 같은 문제입니다. 문제는 영어 원문이고, 한국어 번역은 풀이를 열면 보입니다. 계산형이라 스스로 푼 뒤 풀이를 펼쳐 봅니다." }
  ] },
  { id: "materials", name: "재료첨단분석법", examDate: "2026-12-14", sets: [
    { id: "quiz-05", title: "5장 퀴즈 (주사 탐침 현미경)", group: "장별 퀴즈",
      count: 12, verified: true, note: "" },
    { id: "quiz-06", title: "6장 퀴즈 (X선 분광법)", group: "장별 퀴즈",
      count: 12, verified: true, note: "" },
    { id: "quiz-07", title: "7장 퀴즈 (전자 분광법)", group: "장별 퀴즈",
      count: 12, verified: true, note: "" },
    { id: "quiz-08", title: "8장 퀴즈 (2차 이온 질량 분석법)", group: "장별 퀴즈",
      count: 12, verified: true, note: "" },
    { id: "quiz-09", title: "9장 퀴즈 (진동 분광법)", group: "장별 퀴즈",
      count: 12, verified: true, note: "" },
    { id: "quiz-10", title: "10장 퀴즈 (열분석)", group: "장별 퀴즈",
      count: 12, verified: true, note: "2026-11-30 강의까지의 범위(10장 앞부분)만 다룹니다." },
    { id: "quiz-10b", title: "10장 보강 퀴즈 (열분석: 엔탈피, 실험 변수, 장비, 측정)", group: "장별 퀴즈",
      count: 13, verified: true, note: "12/2 강의 분량(10장 후반)입니다." },
    { id: "mc-extra", title: "객관식 추가 (상황·데이터·원인·비교형)", group: "객관식 추가",
      count: 40, verified: true, note: "범위 5~10장. 어느 문항이든 정답이 없을 수 있습니다. 해당하는 것이 없으면 '없음'을 고릅니다." },
    { id: "essay-mix", title: "주관식 묶음 (여러 장을 섞은 서술형)", group: "주관식",
      count: 15, verified: true, note: "범위 5~10장, 각 10점. 스스로 쓴 뒤 모범답안과 채점 요소를 펼쳐 봅니다." },
    { id: "mock-01", title: "기말 대비 모의고사 1회", group: "모의고사",
      count: 20, verified: true, note: "범위 5~10장. 11장은 들어 있지 않습니다." },
    { id: "mock-02", title: "기말 대비 모의고사 2회", group: "모의고사",
      count: 20, verified: true, note: "범위 5~10장. 11장은 들어 있지 않습니다." }
  ] },
  { id: "circuits", name: "전자전기공학실험", examDate: null, sets: [] },
  { id: "dataai", name: "데이터분석과AI기초", examDate: "2026-12-12", sets: [
    { id: "mock-01", title: "1회 모의고사 (범위: 1~11주차)", group: "모의고사",
      count: 24, verified: true, note: "시간 50분, 100점. T/F 12, 모두 고르기 4, 빈칸·실행 결과·계산 8문항." },
    { id: "mock-02", title: "2회 모의고사 (범위: 1~13주차)", group: "모의고사",
      count: 24, verified: true, note: "시간 50분, 100점. T/F 12, 모두 고르기 4, 빈칸·실행 결과·계산 8문항." },
    { id: "calc", title: "계산 연습 18문제 (혼동행렬 10, 회귀 5, IQR 3)", group: "유형별 연습",
      count: 18, verified: true, note: "스스로 푼 뒤 정답과 해설을 펼쳐 봅니다." },
    { id: "output", title: "실행 결과 연습 30문제", group: "유형별 연습",
      count: 30, verified: true, note: "코드의 출력을 스스로 적은 뒤 정답과 해설을 펼쳐 봅니다." }
  ] }
];
