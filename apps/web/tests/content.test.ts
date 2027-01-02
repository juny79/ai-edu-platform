import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, beforeEach, test } from "node:test";
import { CONTENT_DIR, readContent } from "../lib/content.ts";
import { findExamples, runExample } from "../lib/examples.ts";

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "ai-edu-content-"));
let dir: string;
let count = 0;

// 실제 콘텐츠를 복사한 뒤 한 곳씩 망가뜨려, 검사가 그 문제를 잡는지 봅니다.
beforeEach(() => {
  dir = path.join(temp, String(count++));
  fs.cpSync(CONTENT_DIR, dir, { recursive: true });
});
after(() => fs.rmSync(temp, { recursive: true, force: true }));

const LESSON = "courses/c401-rag/lessons/01-why-rag";

function edit(file: string, from: string | RegExp, to: string) {
  const full = path.join(dir, file);
  const before = fs.readFileSync(full, "utf8").replaceAll("\r\n", "\n");
  const changed = before.replace(from, to);
  assert.notEqual(changed, before, "바꿀 내용을 찾지 못했습니다");
  fs.writeFileSync(full, changed);
}
function expectError(pattern: RegExp) {
  const { errors } = readContent(dir);
  assert.equal(errors.length, 1, errors.join("\n"));
  assert.match(errors[0], pattern);
}

test("저장소의 콘텐츠에는 오류가 없다", () => {
  assert.deepEqual(readContent(dir).errors, []);
});

test("필수 항목이 빠지면 막는다", () => {
  edit(`${LESSON}/lesson.md`, /objective: .*\n/, "");
  expectError(/lesson\.md \[objective\]/);
});

test("검토한 사람 없이 published로 바꾸면 막는다", () => {
  edit(`${LESSON}/lesson.md`, "status: review", "status: published");
  expectError(/reviewed_by/);
});

test("정답 번호가 보기에 없으면 막는다", () => {
  edit(`${LESSON}/quiz.yaml`, "answer: 2", "answer: 4");
  expectError(/quiz\.yaml.*보기 개수/);
});

test("정답이 없으면 막는다", () => {
  edit(`${LESSON}/quiz.yaml`, /\n  answer: 2/, "");
  expectError(/quiz\.yaml \[0\.answer\]/);
});

test("없는 선수 코스를 가리키면 막는다", () => {
  edit("courses/c503-security/course.yaml", "c402, c403", "c402, c499");
  expectError(/선수 코스 c499가 없습니다/);
});

test("선수 코스가 서로 맞물리면 막는다", () => {
  edit("courses/c102-safe-use/course.yaml", "prerequisites: []", "prerequisites: [c102]");
  const { errors } = readContent(dir);
  assert.ok(errors.some((e) => e.includes("c102 → c102")), errors.join("\n"));
});

test("코스 ID가 겹치면 막는다", () => {
  fs.cpSync(path.join(dir, "courses/c503-security"), path.join(dir, "courses/c503-copy"), { recursive: true });
  expectError(/c503가 겹칩니다/);
});

test("없는 실무 노트를 연결하면 막는다", () => {
  fs.rmSync(path.join(dir, "notes/rag-architecture.md"));
  expectError(/실무 노트 rag-architecture가 없습니다/);
});

test("경로에서 선수 코스가 뒤에 오면 막는다", () => {
  edit("paths.yaml", "[c301, c303, c401,", "[c303, c301, c401,");
  expectError(/c303 앞에 선수 코스 c301/);
});

test("레슨 파일이 빠지면 막는다", () => {
  fs.rmSync(path.join(dir, LESSON, "quiz.yaml"));
  expectError(/quiz\.yaml: 읽을 수 없습니다/);
});

test("예제의 출력이 다르거나 오류가 나면 알린다", () => {
  const [right, wrong, broken] = findExamples(
    "t",
    "```python\nprint('가')\n```\n\n```output\n가\n```\n" +
      "```python\nprint(1)\n```\n```output\n2\n```\n" +
      "```python\n1/0\n```\n```output\n0\n```\n",
  );
  assert.equal(runExample(right), null);
  assert.match(runExample(wrong)!, /출력이 다릅니다/);
  assert.match(runExample(broken)!, /ZeroDivisionError/);
});
