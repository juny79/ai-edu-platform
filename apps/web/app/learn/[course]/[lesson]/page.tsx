import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InlineMarkdown, Markdown } from "../../../../components/Markdown.tsx";
import { getContent } from "../../../../lib/content.ts";

type Props = { params: Promise<{ course: string; lesson: string }> };

export const dynamicParams = false;
export const generateStaticParams = () =>
  getContent().courses.flatMap((c) => c.lessons.map((l) => ({ course: c.slug, lesson: l.slug })));

async function find(params: Props["params"]) {
  const { course: courseSlug, lesson: lessonSlug } = await params;
  const { courses, notes } = getContent();
  const course = courses.find((c) => c.slug === courseSlug);
  const index = course?.lessons.findIndex((l) => l.slug === lessonSlug) ?? -1;
  if (!course || index < 0) notFound();
  return { course, index, lesson: course.lessons[index], notes };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lesson } = await find(params);
  return { title: lesson.title, description: lesson.objective };
}

export default async function LessonPage({ params }: Props) {
  const { course, index, lesson, notes } = await find(params);
  const previous = course.lessons[index - 1];
  const next = course.lessons[index + 1];
  const related = notes.filter((n) => lesson.related_notes.includes(n.slug));

  return (
    <article className="reading">
      <p className="crumb">
        <Link href={`/learn/${course.slug}`}>{course.title}</Link> / 레슨 {Number(lesson.slug.slice(0, 2))}
      </p>
      <h1>{lesson.title}</h1>
      <div className="objective">
        <p>
          <strong>이 레슨의 목표</strong>
          {lesson.objective}
        </p>
        <p className="meta">약 {lesson.minutes}분</p>
      </div>
      {lesson.status === "review" && (
        <p className="notice">AI로 초안을 쓴 레슨이며, 아직 사람의 검토를 마치지 않았습니다.</p>
      )}

      <Markdown>{lesson.body}</Markdown>

      <section aria-labelledby="exercise">
        <h2 id="exercise">실습</h2>
        <Markdown>{lesson.exercise.prompt}</Markdown>
        {lesson.exercise.hints.map((hint, i) => (
          <details key={i}>
            <summary>힌트 {i + 1}</summary>
            <Markdown>{hint}</Markdown>
          </details>
        ))}
        <details>
          <summary>풀이 보기</summary>
          <Markdown>{lesson.exercise.solution}</Markdown>
        </details>
      </section>

      <section aria-labelledby="quiz">
        <h2 id="quiz">확인 문제</h2>
        <p>답을 먼저 고른 뒤 해설을 열어 보세요.</p>
        <ol className="quiz">
          {lesson.quiz.map((q) => (
            <li key={q.id}>
              <div className="question">
                <InlineMarkdown>{q.question}</InlineMarkdown>
              </div>
              <ol>
                {q.options.map((option) => (
                  <li key={option}>
                    <InlineMarkdown>{option}</InlineMarkdown>
                  </li>
                ))}
              </ol>
              <details>
                <summary>정답과 해설</summary>
                <Markdown>{`**정답 ${q.answer}번.** ${q.explanation}`}</Markdown>
              </details>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="more">
        <h2 id="more">더 보기</h2>
        <ul className="more">
          {related.map((n) => (
            <li key={n.slug}>
              <Link href={`/notes/${n.slug}`}>{n.title}</Link> <span className="tag">실무 노트</span>
            </li>
          ))}
          {lesson.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <nav className="pager" aria-label="레슨 이동">
        {previous && <Link href={`/learn/${course.slug}/${previous.slug}`}>이전: {previous.title}</Link>}
        {next ? (
          <Link href={`/learn/${course.slug}/${next.slug}`}>다음: {next.title}</Link>
        ) : (
          <Link href={`/learn/${course.slug}`}>코스로 돌아가기</Link>
        )}
      </nav>
    </article>
  );
}
