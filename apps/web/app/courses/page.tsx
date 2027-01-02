import type { Metadata } from "next";
import Link from "next/link";
import { getContent } from "../../lib/content.ts";
import { LEVELS } from "../../lib/labels.ts";

export const metadata: Metadata = { title: "코스 지도" };

export default function Courses() {
  const { courses, paths } = getContent();
  const titles = new Map(courses.map((c) => [c.id, c.title]));
  return (
    <>
      <div className="intro">
        <h1>코스 지도</h1>
        <p>다섯 단계, {courses.length}개 코스입니다. 색 표시는 그 코스가 들어 있는 학습 경로입니다.</p>
        <ul className="legend">
          {paths.map((p) => (
            <li key={p.id}>
              <span className={`dot line-${p.id}`} aria-hidden="true" />
              {p.title}
            </li>
          ))}
        </ul>
      </div>
      {LEVELS.map(({ level, name, audience, coding }) => (
        <section key={level} className="level" aria-labelledby={`level-${level}`}>
          <div className="level-head">
            <h2 id={`level-${level}`}>{name}</h2>
            <p>{audience}</p>
            <p>{coding}</p>
          </div>
          <ul>
            {courses
              .filter((c) => c.level === level)
              .map((c) => (
                <li key={c.id}>
                  <h3>
                    <Link href={`/learn/${c.slug}`}>{c.title}</Link>
                    {paths
                      .filter((p) => p.steps.includes(c.id))
                      .map((p) => (
                        <span key={p.id} className={`dot line-${p.id}`} role="img" aria-label={`경로: ${p.title}`} />
                      ))}
                  </h3>
                  <p>{c.summary}</p>
                  <p className="meta">
                    {c.lessons.length ? `레슨 ${c.lessons.length}개 열림` : "준비 중"}
                    {c.prerequisites.length > 0 &&
                      ` · 먼저 들으면 좋은 코스: ${c.prerequisites.map((id) => titles.get(id)).join(", ")}`}
                  </p>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </>
  );
}
