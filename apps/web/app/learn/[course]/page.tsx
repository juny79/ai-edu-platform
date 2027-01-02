import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getContent } from "../../../lib/content.ts";
import { levelName } from "../../../lib/labels.ts";

type Props = { params: Promise<{ course: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => getContent().courses.map((c) => ({ course: c.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { course: slug } = await params;
  const course = getContent().courses.find((c) => c.slug === slug);
  return { title: course?.title, description: course?.summary };
}

export default async function CoursePage({ params }: Props) {
  const { course: slug } = await params;
  const { courses } = getContent();
  const course = courses.find((c) => c.slug === slug);
  if (!course) notFound();
  const before = course.prerequisites.map((id) => courses.find((c) => c.id === id)!);
  // 아직 쓰지 않은 레슨은 제목만 보여 줍니다.
  const written = new Set(course.lessons.map((l) => Number(l.slug.slice(0, 2))));
  const planned = course.outline.map((title, i) => ({ title, number: i + 1 })).filter((o) => !written.has(o.number));
  const items = [
    ...course.lessons.map((l) => ({ number: Number(l.slug.slice(0, 2)), title: l.title, lesson: l })),
    ...planned.map((p) => ({ ...p, lesson: null })),
  ].sort((a, b) => a.number - b.number);

  return (
    <article className="reading">
      <p className="crumb">
        <Link href="/courses">코스 지도</Link> / {levelName(course.level)}
      </p>
      <h1>{course.title}</h1>
      <p className="lead">{course.summary}</p>
      <dl className="facts">
        <div>
          <dt>마치면 남는 것</dt>
          <dd>{course.outcome}</dd>
        </div>
        <div>
          <dt>먼저 들으면 좋은 코스</dt>
          <dd>
            {before.length
              ? before.map((c, i) => (
                  <span key={c.id}>
                    {i > 0 && ", "}
                    <Link href={`/learn/${c.slug}`}>{c.title}</Link>
                  </span>
                ))
              : "없음"}
          </dd>
        </div>
      </dl>
      <h2>레슨</h2>
      {items.length ? (
        <ol className="lessons">
          {items.map(({ number, title, lesson }) => (
            <li key={number}>
              <span className="lesson-number">{number}</span>
              {lesson ? <Link href={`/learn/${course.slug}/${lesson.slug}`}>{title}</Link> : <span>{title}</span>}
              <span className="meta">{lesson ? `${lesson.minutes}분` : "준비 중"}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p>아직 준비 중인 코스입니다. 지금 읽을 수 있는 레슨은 <Link href="/">첫 화면</Link>에 있습니다.</p>
      )}
    </article>
  );
}
