export const LEVELS = [
  { level: 1, name: "입문", audience: "AI를 처음 쓰는 사람", coding: "코딩 없음" },
  { level: 2, name: "활용", audience: "업무와 공부에 쓰려는 사람", coding: "코딩 없음" },
  { level: 3, name: "개발 기초", audience: "개발을 시작하는 사람", coding: "코딩을 처음부터" },
  { level: 4, name: "개발 실전", audience: "AI 서비스를 만드는 사람", coding: "코딩 필요" },
  { level: 5, name: "고급", audience: "모델과 시스템을 다루는 사람", coding: "코딩 능숙" },
] as const;

export const levelName = (level: number) => LEVELS[level - 1].name;
