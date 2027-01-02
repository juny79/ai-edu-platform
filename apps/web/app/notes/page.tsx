import type { Metadata } from "next";
import Link from "next/link";
import { getContent } from "../../lib/content.ts";

export const metadata: Metadata = { title: "실무 노트" };

export default function Notes() {
  const { notes } = getContent();
  return (
    <div className="reading">
      <h1>실무 노트</h1>
      <p className="lead">
        실제로 만들면서 배운 내용을 정리한 글입니다. 레슨을 보충하는 자료이며, 읽지 않아도 코스를 마칠 수 있습니다.
      </p>
      <ul className="note-list">
        {notes.map((n) => (
          <li key={n.slug}>
            <Link href={`/notes/${n.slug}`}>{n.title}</Link>
            <span className="meta">{n.updated ? `${n.updated} 고침` : n.date}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
