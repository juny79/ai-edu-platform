import Link from "next/link";

export default function NotFound() {
  return (
    <div className="reading">
      <h1>찾는 페이지가 없습니다</h1>
      <p className="lead">
        주소가 바뀌었을 수 있습니다. <Link href="/courses">코스 지도</Link>에서 다시 찾아보세요.
      </p>
    </div>
  );
}
