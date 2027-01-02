import Link from "next/link";
import { PathLine } from "../components/PathLine.tsx";
import { getContent } from "../lib/content.ts";
import { levelName } from "../lib/labels.ts";

export default function Home() {
  const { courses, paths } = getContent();
  const first = courses.flatMap((c) => c.lessons.slice(0, 1).map((lesson) => ({ course: c, lesson })));
  return (
    <>
      <div className="intro">
        <h1>AI, 내 자리에서 출발해 필요한 곳까지</h1>
        <p>
          처음 쓰는 사람도, 서비스를 만드는 개발자도 목표에 맞는 노선을 고르면 됩니다. 순서는 추천일 뿐이고
          어느 레슨이든 바로 읽을 수 있습니다.
        </p>
      </div>
      <section className="start" aria-labelledby="start">
        <h2 id="start">지금 읽을 수 있는 레슨</h2>
        <ul>
          {first.map(({ course, lesson }) => (
            <li key={lesson.id}>
              <Link href={`/learn/${course.slug}/${lesson.slug}`}>
                <span className="start-level">{levelName(course.level)}</span>
                <span className="start-title">{lesson.title}</span>
                <span className="start-time">{lesson.minutes}분</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      {paths.map((p) => (
        <PathLine key={p.id} path={p} courses={courses} />
      ))}
    </>
  );
}
