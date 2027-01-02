import Link from "next/link";
import type { Course, LearningPath } from "../lib/content.ts";
import { levelName } from "../lib/labels.ts";

/** 학습 경로 하나를 지하철 노선처럼 보여 줍니다. */
export function PathLine({ path, courses }: { path: LearningPath; courses: Course[] }) {
  const byId = new Map(courses.map((c) => [c.id, c]));
  return (
    <section className={`line line-${path.id}`} aria-labelledby={`path-${path.id}`}>
      <h2 id={`path-${path.id}`}>{path.title}</h2>
      <p className="line-audience">{path.audience}</p>
      <ol>
        {path.steps.map((id) => {
          const course = byId.get(id)!;
          const open = course.lessons.length > 0;
          return (
            <li key={id} className={open ? "station open" : "station"}>
              <Link href={`/learn/${course.slug}`}>
                <span className="station-name">{course.title}</span>
                <span className="station-meta">
                  {levelName(course.level)} · {open ? "레슨 열림" : "준비 중"}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
