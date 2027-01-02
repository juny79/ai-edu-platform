import { readContent } from "../lib/content.ts";
import { lessonExamples, runExample } from "../lib/examples.ts";

const { content, errors } = readContent();
const lessons = content.courses.flatMap((c) => c.lessons);
const examples = lessons.flatMap(lessonExamples);
for (const example of examples) {
  const problem = runExample(example);
  if (problem) errors.push(problem);
}

// 날짜가 지났다고 상관없는 변경까지 막지 않도록 경고만 합니다.
const today = new Date().toISOString().slice(0, 10);
for (const lesson of lessons)
  if (lesson.review_due < today) {
    const message = `${lesson.file}: 다시 확인할 날짜(${lesson.review_due})가 지났습니다`;
    console.warn(process.env.GITHUB_ACTIONS ? `::warning::${message}` : `[경고] ${message}`);
  }

if (errors.length) {
  console.error(`콘텐츠 오류 ${errors.length}개`);
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}
console.log(
  `통과: 코스 ${content.courses.length}개, 레슨 ${lessons.length}개, 실무 노트 ${content.notes.length}개, 실행한 예제 ${examples.length}개`,
);
