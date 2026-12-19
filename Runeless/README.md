# Runeless (룬리스) 팀 시작 파일

Claude Code **에이전트 팀**(팀장 + 스토리·개발·테스터)으로 Unity RPG를 만드는 설정이에요.
새 Unity 프로젝트 폴더에 그대로 넣어 쓰면 돼요.

## 처음 한 번 (Windows PC)

1. **Unity 프로젝트 만들기** — Unity Hub → New project → Unity 6.7 → **Universal 2D** 템플릿.
   프로젝트 이름은 `Runeless`, 위치는 `games` 저장소 안.
2. **이 파일 넣기** — `runeless-starter` 폴더 **안의 내용 전부**를 프로젝트 폴더(`Assets`가 있는 곳)에 복사해요.
   `.claude`, `.gitignore`처럼 점으로 시작하는 것도 같이요. `Assets/_Game`은 기존 `Assets`와 합쳐져요.
3. **필요한 프로그램** (PowerShell에서, 이미 있으면 건너뛰기)
   ```powershell
   irm https://claude.ai/install.ps1 | iex      # Claude Code
   irm https://unity.com/install.ps1 | iex      # Unity CLI
   winget install Python.Python.3.13            # 데이터 검사용 (py --version 이 되면 건너뛰기)
   ```
   Git for Windows도 있어야 해요 (커밋, 그리고 Claude Code가 bash를 쓰려고). 없으면 git-scm.com에서 설치.
4. **Editor 연결** — 새 PowerShell 창을 열고 프로젝트 폴더에서:
   ```powershell
   unity pipeline install    # 팀원이 열린 Editor에서 컴파일·테스트·플레이를 돌릴 수 있게 해 줘요
   unity setup claude        # (권장) Claude Code에 Unity 공식 플러그인과 스킬 설치
   ```
   Unity Editor로 프로젝트를 열고 창을 한 번 클릭한 뒤 `unity status`에 ready가 보이면 끝이에요.
   Unity 로그인을 물으면 평소 계정으로 로그인하면 돼요.
5. **소설 원고 넣기** — 「내가 만든 봉인에 내가 갇혔다」 1~5화 원고와 설정기획서를 `Docs/Story/novel/`에 넣어 주세요.
   스토리 팀이 이걸 기준으로 써요. 이 폴더는 `.gitignore`에 들어 있어서 저장소에는 올라가지 않아요.
6. **첫 커밋** — `git add .` → `git commit -m "Runeless: 프로젝트와 팀 설정"`

## 매번 하는 순서

1. Unity Editor로 프로젝트를 열어 둬요.
2. 프로젝트 폴더에서 `claude` 실행.
3. `/start-team` 입력 (처음엔 `/start-team M0`). 팀장이 계획을 10줄로 보여 주면 확인해 주세요.
   M0에서는 팀장이 GDD 초안의 `(제안)` 항목부터 확인해 달라고 할 거예요.
4. 지켜보기: 입력창 아래 팀원 목록에서 ↑↓로 고르고 Enter로 그 팀원 화면을 보거나 직접 말을 걸어요.
   Esc로 돌아오고, Ctrl+T로 작업 목록을 열고 닫아요.
5. 끝낼 때 `/wrap-up` 입력. 진행 상황을 `Docs/Progress.md`에 적고 커밋한 뒤 팀원을 종료해요.
   다음에는 `/start-team`만 입력하면 거기서 이어서 해요.

## 들어 있는 것

| 파일 | 하는 일 |
|---|---|
| `CLAUDE.md` | 모두가 매번 읽는 공통 규칙: 역할, 파일 담당, 작업 흐름, Git·Unity 규칙 |
| `.claude/agents/` | 역할 3개: `story-writer`, `unity-dev`, `qa-tester` |
| `.claude/skills/` | `/start-team`, `/wrap-up` 명령 |
| `.claude/rules/` | C# 파일이나 데이터 파일을 열 때만 읽히는 세부 규칙 |
| `.claude/settings.json` | 에이전트 팀 켜기, 자주 쓰는 명령 허용, 위험한 명령 막기, 데이터 검사 훅 |
| `Docs/GDD.md` | 기획서 초안 (듀엣 1단계 순서). `(제안)` 줄은 M0에서 확인해 주세요 |
| `Docs/DataFormat.md` | 스토리 팀과 개발 팀이 같이 쓰는 데이터 약속 (퀘스트, 대사, 아이템, 적) |
| `Docs/Milestones.md` | M0 기획과 뼈대 → M1 전투 한 판 → M2 1화 한 조각 → M3 광고·결제 |
| `Docs/Progress.md` | 세션 기록. 다음 세션의 팀장이 여기서 이어받아요 |
| `Docs/Story/`, `Docs/QA/` | 스토리 팀, 테스터가 쓰는 문서 |
| `Docs/Brand/` | 로고(SVG·PNG), 구글 플레이 아이콘, 로고 쓰는 규칙 |
| `Assets/_Game/Art/Icon/` | Android 앱 아이콘 3장 (Unity Player Settings에 넣는 것) |
| `Assets/_Game/Resources/Data/` | 예시 데이터 (촌장과 슬라임 퀘스트). 형식을 보여 주는 예시라 바꿔도 돼요 |
| `Tools/validate_data.py` | 데이터 검사기. 오류가 있으면 팀원이 작업을 끝냄으로 표시하지 못해요 |

## 알아둘 점

- 에이전트 팀은 Claude Code의 실험 기능이에요. 세션을 닫았다 열면 팀원이 이어지지 않아서, `/wrap-up`으로 파일에 남기고 다음에 새로 띄워요.
- 팀원 한 명이 Claude 세션 하나라 사용량을 인원수만큼 써요.
- 파일 수정은 묻지 않고 하게 해 뒀어요 (`.claude/settings.json`의 `defaultMode`). 매번 확인하고 싶으면 그 줄을 지우세요.
  커밋, 삭제, 설치 같은 명령은 그대로 물어봐요.
- 직접 파일을 고칠 때도 `CLAUDE.md`의 파일 담당 표를 지키면 팀원과 서로 덮어쓰지 않아요.
