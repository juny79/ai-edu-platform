import { spawnSync } from "node:child_process";
import type { Lesson } from "./content.ts";

export type Example = { where: string; code: string; expected: string };

/** 바로 뒤에 ```output 블록이 있는 ```python 예제를 찾습니다. */
export function findExamples(where: string, markdown: string): Example[] {
  const pattern = /```python\n([\s\S]*?)```\n+```output\n([\s\S]*?)```/g;
  return [...markdown.replaceAll("\r\n", "\n").matchAll(pattern)].map((m, i) => ({
    where: `${where} 예제 ${i + 1}`,
    code: m[1],
    expected: m[2],
  }));
}

export function lessonExamples(lesson: Lesson): Example[] {
  return [
    ...findExamples(lesson.file, lesson.body),
    ...findExamples(`${lesson.file} 실습 풀이`, lesson.exercise.solution),
  ];
}

/** 예제를 실행해 적힌 출력과 비교합니다. 문제가 없으면 null입니다. */
export function runExample(example: Example, python = process.env.PYTHON ?? "python"): string | null {
  const result = spawnSync(python, ["-I", "-X", "utf8", "-c", example.code], {
    encoding: "utf8",
    timeout: 10_000,
  });
  if (result.error) return `${example.where}: 실행하지 못했습니다 (${result.error.message})`;
  if (result.status !== 0) return `${example.where}: 오류로 끝났습니다\n${result.stderr.trim()}`;
  const actual = result.stdout.replaceAll("\r\n", "\n").trimEnd();
  if (actual === example.expected.trimEnd()) return null;
  return `${example.where}: 출력이 다릅니다\n--- 적힌 출력\n${example.expected.trimEnd()}\n--- 실제 출력\n${actual}`;
}
