import argparse
import glob
import json
import os
import re
import sys
from typing import List, Dict, Any

class MarkdownBlogChunker:
    """
    블로그 마크다운 포스팅을 헤딩(H1, H2, H3)과 단락 단위로
    시맨틱 청킹하여 메타데이터(제목, 섹션, 원본 URL)를 보존합니다.
    """
    @staticmethod
    def parse_markdown_file(file_path: str) -> List[Dict[str, Any]]:
        if not os.path.exists(file_path):
            return []

        with open(file_path, "r", encoding="utf-8") as f:
            raw_text = f.read()

        filename = os.path.basename(file_path)
        title = filename.replace(".md", "").replace("_", " ").title()
        
        # 간단한 Frontmatter 추출 (존재 시)
        url_match = re.search(r"url:\s*(https?://[^\s]+)", raw_text)
        post_url = url_match.group(1) if url_match else f"https://mytechblog.com/posts/{filename.replace('.md', '')}"

        # 헤딩 단위로 분할
        sections = re.split(r"(?m)^(?=#{1,3}\s)", raw_text)
        chunks = []

        for idx, sec in enumerate(sections):
            content = sec.strip()
            if not content:
                continue

            lines = content.split("\n")
            heading = lines[0] if lines[0].startswith("#") else f"Introduction (Section {idx+1})"

            chunks.append({
                "id": f"{filename}#sec-{idx}",
                "doc_title": title,
                "section_heading": heading,
                "content": content,
                "source_url": post_url,
                "file_path": file_path
            })

        return chunks


def build_index(input_dir: str, dest_dir: str) -> int:
    """
    input_dir의 모든 마크다운 글을 청킹해 dest_dir/chunks.json으로 저장하고 청크 수를 반환합니다.
    글이 없거나 청크가 나오지 않는 글이 있으면 ValueError를 발생시킵니다.
    """
    files = sorted(glob.glob(os.path.join(input_dir, "*.md")))
    if not files:
        raise ValueError(f"No markdown files found in {input_dir}")

    chunks = []
    for path in files:
        file_chunks = MarkdownBlogChunker.parse_markdown_file(path)
        if not file_chunks:
            raise ValueError(f"No chunks produced from {path}")
        print(f"  {os.path.basename(path)}: {len(file_chunks)} chunks")
        chunks.extend(file_chunks)

    os.makedirs(dest_dir, exist_ok=True)
    with open(os.path.join(dest_dir, "chunks.json"), "w", encoding="utf-8") as f:
        json.dump(chunks, f, ensure_ascii=False, indent=2)
    return len(chunks)


def main() -> None:
    parser = argparse.ArgumentParser(description="Chunk blog posts into a JSON index")
    parser.add_argument("--input", default="content/notes", help="Directory of markdown posts")
    parser.add_argument("--dest", default="data/chroma", help="Directory to write chunks.json to")
    args = parser.parse_args()

    try:
        count = build_index(args.input, args.dest)
    except (OSError, ValueError) as e:
        sys.exit(f"[Error] Indexing failed: {e}")
    print(f"[Success] Indexed {count} chunks into {args.dest}")


if __name__ == "__main__":
    main()
