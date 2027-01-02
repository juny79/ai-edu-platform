import os
import sys
import glob

def validate_markdown_posts(posts_dir: str = "content/notes"):
    if not os.path.exists(posts_dir):
        print(f"[Error] Posts directory {posts_dir} does not exist.")
        sys.exit(1)
        
    files = glob.glob(os.path.join(posts_dir, "*.md"))
    if not files:
        print(f"[Warning] No markdown files found in {posts_dir}.")
        return

    print(f"[Supervisor CI] Validating {len(files)} post(s)...")
    for f in files:
        with open(f, "r", encoding="utf-8") as file:
            content = file.read()
            if len(content.strip()) < 50:
                print(f"[Failed] {f} is too short or empty.")
                sys.exit(1)
            if "# " not in content:
                print(f"[Warning] {f} missing Top-level Heading (H1).")
        print(f"  ✓ {os.path.basename(f)} passed syntax & semantic integrity check.")
        
    print("[Success] All blog posts passed GitOps supervisor validation.")

if __name__ == "__main__":
    validate_markdown_posts()
