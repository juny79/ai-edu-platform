# AI 교육 플랫폼

AI를 처음 쓰는 사람부터 모델을 다루는 개발자까지, 단계별로 배우는 교육 플랫폼입니다. 웹을 먼저 공개하고 Android와 iOS 앱으로 넓힐 계획입니다.

**지금 상태:** 로드맵 1단계(플랫폼 뼈대)를 만드는 중이며 아직 공개 전입니다. 코스 15개의 지도와 첫 레슨 3개를 볼 수 있습니다.

## 구성

| 폴더 | 내용 |
|---|---|
| `apps/web/` | 학습 화면 (Next.js, 정적 파일로 내보냄) |
| `apps/mobile/` | Android 앱 (Capacitor). 웹 화면을 담은 시험 단계 |
| `content/courses/` | 코스와 레슨 |
| `content/notes/` | 실무 노트. 레슨을 보충하는 블로그 글 |
| `content/paths.yaml` | 목표별 학습 경로 |
| `backend/` | API 서버와 AI 튜터 시제품 (FastAPI) |
| `frontend/` | 이전 튜터 시제품 화면. 3단계에서 `apps/web`으로 대체 |
| `docs/` | [조사, 설계, 로드맵, 진행 보고서](docs/README.md) |

## 학습 화면 실행

Node.js 24 이상이 필요합니다.

```bash
cd apps/web
npm install
npm run dev
```

브라우저에서 `http://localhost:3000`을 엽니다.

| 명령 | 하는 일 |
|---|---|
| `npm run validate` | 콘텐츠를 검사하고 레슨의 Python 예제를 실행 (Python 필요) |
| `npm test` | 콘텐츠 검사기 테스트 |
| `npm run typecheck` | 타입 검사 |
| `npm run build` | `apps/web/out`에 정적 파일 생성 |

## 레슨 추가

`content/courses/코스/lessons/01-이름/`에 세 파일을 만듭니다. 기존 레슨을 복사해 시작하면 편합니다.

| 파일 | 내용 |
|---|---|
| `lesson.md` | 맨 위 정보(목표, 시간, 상태, 출처)와 본문 |
| `exercise.yaml` | 실습 문제, 단계별 힌트, 풀이 |
| `quiz.yaml` | 확인 문제 3~5개, 정답 번호, 해설 |

- `status`가 `review`나 `published`인 레슨만 화면에 나옵니다. `published`에는 검토한 사람(`reviewed_by`)이 필요합니다.
- ` ```python ` 블록 바로 뒤에 ` ```output ` 블록을 두면 CI가 코드를 실행해 출력이 같은지 확인합니다.

## AI 튜터 시제품 실행

기본 설정은 로컬 Ollama의 Qwen2.5 7B를 사용합니다. 학습 화면과는 아직 연결되지 않았습니다.

1. `.env.example`을 복사해 `.env`를 만듭니다. 답변 검증을 쓰려면 `UPSTAGE_API_KEY`를 넣습니다. 키가 없으면 답변이 "검증 안 됨"으로 표시됩니다.
2. 서버를 실행합니다.

```bash
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

브라우저에서 `http://localhost:8000`을 엽니다. `HARDWARE_TIER`로 다른 모델 서버를 고를 수 있으며, 값은 `.env.example`에 있습니다.

`.env`는 Git에 올라가지 않습니다. API 키를 다른 파일에 적지 마세요.
