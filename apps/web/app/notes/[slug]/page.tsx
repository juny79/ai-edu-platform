import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "../../../components/Markdown.tsx";
import { getContent } from "../../../lib/content.ts";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => getContent().notes.map((n) => ({ slug: n.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: getContent().notes.find((n) => n.slug === slug)?.title };
}

export default async function NotePage({ params }: Props) {
  const { slug } = await params;
  const { notes, courses } = getContent();
  const note = notes.find((n) => n.slug === slug);
  if (!note) notFound();
  const lessons = courses.flatMap((c) =>
    c.lessons.filter((l) => l.related_notes.includes(slug)).map((l) => ({ ...l, href: `/learn/${c.slug}/${l.slug}` })),
  );
  return (
    <article className="reading">
      <p className="crumb">
        <Link href="/notes">실무 노트</Link>
      </p>
      <h1>{note.title}</h1>
      <p className="meta">
        {note.date} 작성{note.updated && ` · ${note.updated} 고침`}
      </p>
      {/* 제목은 위에서 보여 주므로 본문의 첫 제목은 뺍니다. */}
      <Markdown>{note.body.replace(/^# .*\n/, "")}</Markdown>
      {note.sources.length + lessons.length > 0 && (
        <section aria-labelledby="more">
          <h2 id="more">더 보기</h2>
          <ul className="more">
            {lessons.map((l) => (
              <li key={l.id}>
                <Link href={l.href}>{l.title}</Link> <span className="tag">레슨</span>
              </li>
            ))}
            {note.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
