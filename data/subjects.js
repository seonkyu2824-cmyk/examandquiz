// 과목 목록. 세트가 접수되면 sets에 더한다.
// examDate는 확인된 것만 "YYYY-MM-DD"로 적는다. 확인 전이면 null.
window.EXAM_SUBJECTS = [
  { id: "physchem", name: "공업물리화학입문", examDate: null, sets: [] },
  { id: "thermofluid", name: "열유체역학개론", examDate: null, sets: [] },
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
    { id: "mock-01", title: "기말 대비 모의고사 1회", group: "모의고사",
      count: 20, verified: true, note: "범위 5~10장. 11장은 들어 있지 않습니다." },
    { id: "mock-02", title: "기말 대비 모의고사 2회", group: "모의고사",
      count: 20, verified: true, note: "범위 5~10장. 11장은 들어 있지 않습니다." }
  ] },
  { id: "circuits", name: "전자전기공학실험", examDate: null, sets: [] },
  { id: "dataai", name: "데이터분석과AI기초", examDate: "2026-12-12", sets: [] },
  { id: "psat", name: "자료해석과상황판단", examDate: null, sets: [] }
];
