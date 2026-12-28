# 🚀 AI Edu Platform (Blog-based Interactive Learning)

> **블로그 콘텐츠 기반 1:1 대화형 AI 교육 플랫폼 및 Upstage Supervisor 관리감독 시스템**  
> 로컬 PC (Qwen 7B 4-bit)부터 엔터프라이즈 DGX Spark 클러스터까지 유연하게 확장 가능한 Model-Agnostic 아키텍처.

---

## 🌟 핵심 기능 및 아키텍처

```
[ 크리에이터 블로그 (Markdown) ]
       │ git push
       ▼
[ GitHub Actions GitOps CI/CD ] ──► [ 벡터 DB 자동 인덱싱 (ChromaDB) ]
                                           │
                                           ▼
[ 수강생 1:1 AI 튜터 ] ◄────────► [ Upstage Supervisor Agent ]
 (Tier 1: Qwen 7B 로컬)             (Groundedness Check 99% 무환각 감사)
 (Tier 3: DGX Spark 70B+)
```

1. **하드웨어 티어링 (Hardware-Tiering Support)**
   - **Tier 1 (현재 로컬 PC)**: VRAM 8~16GB에서 Qwen2.5-7B (4-bit GPTQ/GGUF/AWQ) 구동.
   - **Tier 2 (GPU 서버)**: VRAM 24~48GB에서 Qwen-32B/72B, Llama-3.3-70B 구동.
   - **Tier 3 (DGX Spark / 고성능 클러스터)**: H100/H200 분산 환경에서 DeepSeek-R1, Solar Pro On-prem 구동.
   - 런타임에 코드 변경 없이 환경변수 및 API 설정만으로 즉시 모델 전환 지원.

2. **Upstage Supervisor & Evaluator Agent**
   - **Groundedness Check API**: AI 튜터의 답변이 블로그 원문에 근거하는지 확인. API 키가 없거나 호출에 실패하면 "검증 안 됨"으로 표시.
   - **Document AI / Layout Analysis**: 마크다운, 표, 다이어그램을 원형 그대로 보존하는 청킹 지원.

3. **GitOps 기반 사이트화 & CI/CD**
   - `content/posts/` 폴더에 새 마크다운 글을 커밋/푸시하면 GitHub Actions가 자동으로 문법 검증 및 벡터 DB 인덱싱을 수행하고 웹 플랫폼에 배포.

---

## 🛠️ 빠른 시작 가이드 (Quick Start)

### 1. 환경 변수 설정
`.env.example`을 복사하여 `.env` 파일을 생성합니다.
```bash
cp .env.example .env
```
필요에 따라 `HARDWARE_TIER` (`local_7b`, `mid_gpu`, `dgx_spark`) 및 `UPSTAGE_API_KEY`를 설정합니다.

### 2. 가상환경 및 패키지 설치
```bash
cd backend
python -m venv venv
# Windows
.\venv\Scripts\activate
# 의존성 설치
pip install -r requirements.txt
```

### 3. 플랫폼 서버 실행
```bash
uvicorn app.main:app --reload --port 8000
```
브라우저에서 `http://localhost:8000`으로 접속하면 블로그 뷰어, 1:1 대화형 튜터 챗봇, 실시간 Upstage Supervisor HUD를 바로 확인할 수 있습니다.

---

## 📦 GitHub 저장소 연동 방법

본 프로젝트는 로컬 Git 저장소(`master`)로 초기화되어 있습니다. 원격 GitHub 리포지토리에 푸시하려면:

```bash
# 1. GitHub에서 신규 리포지토리 생성 후 URL 복사
# 2. 원격 저장소 추가 및 푸시
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/ai-edu-platform.git
git branch -M main
git push -u origin main
```

GitHub Secrets에 `UPSTAGE_API_KEY`를 등록하면, 블로그 포스트를 push할 때마다 GitHub Actions GitOps 파이프라인이 자동으로 가동됩니다.
