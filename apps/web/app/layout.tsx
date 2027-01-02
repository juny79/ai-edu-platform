import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "AI 교육 플랫폼", template: "%s | AI 교육 플랫폼" },
  description: "AI를 처음 쓰는 사람부터 모델을 다루는 개발자까지, 단계별로 배우는 AI 교육 플랫폼",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#11161d" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <a className="skip" href="#main">
          본문으로 건너뛰기
        </a>
        <header className="site-header">
          <Link href="/" className="brand">
            AI 교육 플랫폼
          </Link>
          <nav aria-label="주 메뉴">
            <Link href="/courses">코스 지도</Link>
            <Link href="/notes">실무 노트</Link>
          </nav>
        </header>
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
