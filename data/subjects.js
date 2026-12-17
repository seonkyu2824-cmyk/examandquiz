// 과목 목록. 세트가 접수되면 sets에 더한다.
// examDate는 확인된 것만 "YYYY-MM-DD"로 적는다. 확인 전이면 null.
window.EXAM_SUBJECTS = [
  { id: "physchem", name: "공업물리화학입문", examDate: "2026-12-14", sets: [
    { id: "final-v2", title: "기말 대비 예상 문제 v2 — 19문항 (열화학 1 · 3장 6 · 3·4장 연결 3 · 4장 3 · 5장 6)", group: "기말 대비",
      count: 19, verified: true,
      note: "물리화학팀이 출제한 예상 문제입니다. 각 20점, 범위 10/26 열화학~12/7 강의(5장). 6장 화학 평형은 문항이 없습니다. 70분 모의용 10문항: N16 · N04 · N02 · N01 · N17 · N09 · N10 · N12 · N13 · N18. 스스로 푼 뒤 풀이를 펼쳐 봅니다." }
  ] },
  { id: "thermofluid", name: "열유체역학개론", examDate: "2026-12-16", sets: [
    { id: "fluid31", title: "유체 31문항 (기출 11 + 교재 지정 20)", group: "기말 대비",
      count: 31, verified: true,
      note: "White 유체역학 1장 7문항, 3장 24문항. 2023~2025 기말 기출 11문항 포함. 문제는 영어 원문이고, 한국어 번역은 풀이를 열면 보입니다. 계산형이라 스스로 푼 뒤 풀이를 펼쳐 봅니다." },
    { id: "fluid5-hw4", title: "유체 5장 차원해석 8문항 (숙제4 7 + 2025 기출 1)", group: "기말 대비",
      count: 8, verified: true,
      note: "White 유체역학 5장 숙제4 지정 7문항과 2025 기말 #4. P5.29는 2025 기말 #5와 같은 문제입니다. 문제는 영어 원문이고, 한국어 번역은 풀이를 열면 보입니다. 계산형이라 스스로 푼 뒤 풀이를 펼쳐 봅니다." }
  ] },
  { id: "materials", name: "재료첨단분석법", examDate: "2026-12-14", sets: [
    { id: "a-mc-05", title: "A급 객관식 — 5장 주사 탐침 현미경", group: "A급 객관식",
      count: 16, verified: true, note: "A급: 교안에 있고 강의에서 말로 다룬 내용과 지난 기말 주제(주력)." },
    { id: "a-mc-06", title: "A급 객관식 — 6장 X선 분광법", group: "A급 객관식",
      count: 16, verified: true, note: "A급: 교안에 있고 강의에서 말로 다룬 내용과 지난 기말 주제(주력)." },
    { id: "a-mc-07", title: "A급 객관식 — 7장 전자 분광법", group: "A급 객관식",
      count: 17, verified: true, note: "A급: 교안에 있고 강의에서 말로 다룬 내용과 지난 기말 주제(주력)." },
    { id: "a-mc-08", title: "A급 객관식 — 8장 2차 이온 질량 분석법", group: "A급 객관식",
      count: 13, verified: true, note: "A급: 교안에 있고 강의에서 말로 다룬 내용과 지난 기말 주제(주력)." },
    { id: "a-mc-09", title: "A급 객관식 — 9장 진동 분광법", group: "A급 객관식",
      count: 13, verified: true, note: "A급: 교안에 있고 강의에서 말로 다룬 내용과 지난 기말 주제(주력)." },
    { id: "a-mc-10", title: "A급 객관식 — 10장 열분석", group: "A급 객관식",
      count: 24, verified: true, note: "A급: 교안에 있고 강의에서 말로 다룬 내용과 지난 기말 주제(주력)." },
    { id: "a-mc-mix", title: "A급 객관식 — 여러 장 통합", group: "A급 객관식",
      count: 8, verified: true, note: "A급: 교안에 있고 강의에서 말로 다룬 내용과 지난 기말 주제(주력). 두 장 이상에 걸친 문항." },
    { id: "a-essay", title: "A급 주관식", group: "A급 주관식",
      count: 39, verified: true, note: "A급: 교안에 있고 강의에서 말로 다룬 내용과 지난 기말 주제(주력). 서술형, 각 10점. 앞 11문항은 여러 장을 섞은 문항이고 이어서 장 순서입니다. 스스로 쓴 뒤 모범답안을 펼쳐 봅니다." },
    { id: "b-mc", title: "B급 객관식", group: "B급 객관식",
      count: 33, verified: true, note: "B급: 교안에는 있으나 강의에서 말로 다루지 않은 내용(중요도 낮음). 범위 5~10장." }
  ] },
  { id: "circuits", name: "전자전기공학실험", examDate: "2026-12-18", sets: [
    { id: "mock2-f1", title: "기말 모의 1회 (3문항, 50분)", group: "기말 모의 (BJT·MOSFET 앰프)",
      count: 3, verified: true,
      note: "푸는 순서: 1회 → 2회 → 보충 → 3회. 값을 주고 이득과 저항만 묻는 형식: CS(2020 Fall 시험 원본), CE, 소오스 팔로워. 문항당 20점이고 소문항 배점은 추정입니다. 외울 식 표가 문항 위에 있습니다. 계산형이라 스스로 푼 뒤 풀이를 펼쳐 봅니다." },
    { id: "mock2-f2", title: "기말 모의 2회 (3문항, 50분)", group: "기말 모의 (BJT·MOSFET 앰프)",
      count: 3, verified: true,
      note: "푸는 순서: 1회 → 2회 → 보충 → 3회. 동작점부터 구하는 형식: 분압 바이어스 CE, 소오스 저항이 있는 CS, 소오스 팔로워 설계. 문항당 20점이고 소문항 배점은 추정입니다. 외울 식 표가 문항 위에 있습니다. 계산형이라 스스로 푼 뒤 풀이를 펼쳐 봅니다." },
    { id: "mock2-f4", title: "보충 (4문항)", group: "기말 모의 (BJT·MOSFET 앰프)",
      count: 4, verified: true,
      note: "푸는 순서: 1회 → 2회 → 보충 → 3회. 실험하지 않은 구성: CG, 에미터 저항이 있는 CE, CB와 에미터 팔로워. pnp 양전원의 DC. 문항당 20점이고 소문항 배점은 추정입니다. 외울 식 표가 문항 위에 있습니다. 계산형이라 스스로 푼 뒤 풀이를 펼쳐 봅니다." },
    { id: "mock2-f3", title: "기말 모의 3회 (3문항, 50분)", group: "기말 모의 (BJT·MOSFET 앰프)",
      count: 3, verified: true,
      note: "푸는 순서: 1회 → 2회 → 보충 → 3회. 실험 이론: CS 전달 특성, CE 전달 특성, 개념 단답. 문항당 20점이고 소문항 배점은 추정입니다. 외울 식 표가 문항 위에 있습니다. 계산형이라 스스로 푼 뒤 풀이를 펼쳐 봅니다." },
    { id: "past-f2020", title: "기말 2020 봄 원본 (5문항)", group: "기출 원본",
      count: 5, verified: true,
      note: "기말 범위(BJT·MOSFET 앰프) 문항: 5번. 시험지 원본 그림과 한국어 번역, 주어진 값 표가 함께 나옵니다. 5문항, 각 20점. 계산형이라 스스로 푼 뒤 풀이를 펼쳐 봅니다." },
    { id: "past-f2021", title: "기말 2021 봄 원본 (5문항)", group: "기출 원본",
      count: 5, verified: true,
      note: "기말 범위(BJT·MOSFET 앰프) 문항: 2번, 3번, 4번. 시험지 원본 그림과 한국어 번역, 주어진 값 표가 함께 나옵니다. 5문항, 각 20점. 계산형이라 스스로 푼 뒤 풀이를 펼쳐 봅니다." },
    { id: "past-m2021", title: "중간 2021 봄 원본 (5문항)", group: "기출 원본",
      count: 5, verified: true,
      note: "기말 범위(BJT·MOSFET 앰프) 문항 없음. 시험지 원본 그림과 한국어 번역, 주어진 값 표가 함께 나옵니다. 5문항, 각 20점. 계산형이라 스스로 푼 뒤 풀이를 펼쳐 봅니다." },
    { id: "past-m2023", title: "중간 2023 여름 원본 (소재부품융합공학과, 한글 시험지) (5문항)", group: "기출 원본",
      count: 5, verified: true,
      note: "기말 범위(BJT·MOSFET 앰프) 문항 없음. 시험지 원본 그림과 한국어 번역, 주어진 값 표가 함께 나옵니다. 5문항, 각 20점. 계산형이라 스스로 푼 뒤 풀이를 펼쳐 봅니다." }
  ] },
  { id: "dataai", name: "데이터분석과AI기초", examDate: "2026-12-12", sets: [
    { id: "mock-01", title: "1회 모의고사 (범위: 1~11주차)", group: "모의고사",
      count: 24, verified: true, note: "시간 50분, 100점. T/F 12, 모두 고르기 4, 빈칸·실행 결과·계산 8문항." },
    { id: "mock-02", title: "2회 모의고사 (범위: 1~13주차)", group: "모의고사",
      count: 24, verified: true, note: "시간 50분, 100점. T/F 12, 모두 고르기 4, 빈칸·실행 결과·계산 8문항." },
    { id: "mock-03", title: "3회 모의고사 (범위: 1~14주차)", group: "모의고사",
      count: 24, verified: true, note: "시간 50분, 100점. T/F 12, 모두 고르기 4, 빈칸·실행 결과·계산 8문항." },
    { id: "mock-04", title: "4회 모의고사 (범위: 1~14주차)", group: "모의고사",
      count: 24, verified: true, note: "시간 50분, 100점. T/F 12, 모두 고르기 4, 빈칸·실행 결과·계산 8문항." },
    { id: "calc", title: "계산 연습 18문제 (혼동행렬 10, 회귀 5, IQR 3)", group: "유형별 연습",
      count: 18, verified: true, note: "스스로 푼 뒤 정답과 해설을 펼쳐 봅니다." },
    { id: "output", title: "실행 결과 연습 30문제", group: "유형별 연습",
      count: 30, verified: true, note: "코드의 출력을 스스로 적은 뒤 정답과 해설을 펼쳐 봅니다." }
  ] }
];
