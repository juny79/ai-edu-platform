import os
import re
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
