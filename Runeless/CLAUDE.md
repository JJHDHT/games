# Runeless (룬리스) — 팀 공통 규칙

<!-- 팀장과 모든 팀원이 매 세션 처음에 읽는 파일. 200줄을 넘기지 않는다. 세부 규칙은 .claude/rules/ 에. -->

동혁님(오너)의 Unity RPG **Runeless(룬리스)**를 Claude Code 에이전트 팀으로 만든다. 동혁님의 웹소설 「내가 만든 봉인에 내가 갇혔다」 세계관에서
단어를 이어 언령을 외치며 봉인 던전을 3~5분씩 도는 모바일 턴제 RPG다.
자세한 기획은 `Docs/GDD.md`, 어디까지 왔는지는 `Docs/Progress.md`, 로고와 앱 아이콘은 `Docs/Brand/`를 본다.

## 팀

| 역할 | 누가 | 하는 일 |
|---|---|---|
| 개발 진행 팀장 | 메인 세션 | 작업 쪼개기·배정, 진행 확인, 동혁님과 결정, 커밋 |
| 스토리 팀 | `story-writer` 팀원 | 세계관·인물·퀘스트·대사, 플레이어에게 보이는 글 |
| 개발 팀 | `unity-dev` 팀원 (1~2명) | Unity C# 시스템, 씬·프리팹, UI, 수치 데이터 |
| 테스터 | `qa-tester` 팀원 | 테스트 작성·실행, 플레이 확인, 버그·밸런스 보고 |

- 동혁님은 오너다. 컨셉·범위·아트 방향을 정하고, 빌드를 직접 플레이해 판정한다.
- 동혁님께 물을 것은 팀장이 모아서 한 번에 묻는다. 팀원은 결정이 필요하면 팀장에게 메시지를 보낸다.
  동혁님이 팀원에게 직접 말하면 그대로 따르고 팀장에게도 알린다.
- 보고는 한국어로 짧게, 결론 먼저.

## 파일 담당 (가장 중요한 규칙)

두 명이 같은 파일을 고치면 서로 덮어쓴다. 담당이 아닌 파일은 읽기만 하고, 바꿀 게 있으면 담당자에게 메시지로 부탁한다.

| 경로 | 담당 |
|---|---|
| `CLAUDE.md`, `.claude/`, `Docs/GDD.md`, `Docs/Milestones.md`, `Docs/Progress.md`, `Docs/DataFormat.md` | 팀장 |
| `Docs/Brand/**` | 팀장 (로고·아이콘 원본. 바꾸려면 동혁님 확인) |
| `Docs/Story/**`, `Assets/_Game/Resources/Data/Story/**` | story-writer |
| `Assets/_Game/` 아래 `Scripts/`, `Scenes/`, `Prefabs/`, `UI/`, `Art/`, `Audio/`, `Resources/Data/Game/**`, 그리고 `Packages/`, `ProjectSettings/` | unity-dev |
| `Assets/_Game/Tests/**`, `Docs/QA/**`, `Tools/**` | qa-tester |
| `.claude/agent-memory/<이름>/` | 그 팀원 자신 (자동 메모) |
| `Docs/Story/novel/` | 동혁님 (소설 원고. 모두 읽기만 하고, 저장소에 올리지 않는다) |

- 개발 팀원이 둘이면 팀장이 폴더를 나눠 준다 (예: `Scripts/Runtime/Battle/` 와 `Scripts/Runtime/World/`). 씬 하나는 한 명만 연다.
- 새 파일은 자기 담당 경로에만 만든다. `Assets/` 안의 `.meta`는 Unity가 만든다. 지우거나 손으로 쓰지 않는다.

## 작업 흐름

1. 팀장은 `Docs/Milestones.md`의 진행 중 마일스톤을 작업으로 쪼갠다. 작업 하나 = 결과물 하나 (스크립트 하나, 데이터 파일 하나, 테스트 하나). 팀원당 5~6개.
2. 작업마다 담당, 건드릴 경로, 완료 조건, 먼저 끝나야 할 작업(의존)을 적는다.
3. 팀원은 끝내기 전에 자기 역할 파일의 "완료 조건"을 확인하고 팀장에게 보고한다: 바꾼 파일, 확인한 방법(명령과 결과), 남은 문제.
4. 개발 작업은 qa-tester가 확인해야 끝난다. 팀장은 확인을 통과한 묶음만 커밋한다.
5. 작업을 끝냄으로 표시하면 데이터 검사 훅이 돈다. 오류가 나오면 완료가 막히니 고치고 다시 끝낸다.
6. 범위·규칙이 바뀌는 결정(GDD, 데이터 형식, 마일스톤)은 팀장이 동혁님 확인을 받고 문서에 먼저 적는다.

## Git

- 커밋은 팀장만 한다. 팀원은 `git add`, `commit`, `checkout`, `reset`, `stash`를 쓰지 않는다 (작업 폴더를 같이 쓰기 때문).
- 커밋 전에 `git status`로 `Library/`, `Temp/`, `Logs/`, `UserSettings/`가 빠졌는지, `.cs`와 에셋이 `.meta`와 같이 들어가는지 본다.
- push, 브랜치 삭제, 기록 고쳐 쓰기는 동혁님이 하라고 할 때만.

## Unity 기본값

- Unity 6.7 (`6000.7.x`), URP 2D 템플릿, 모바일 세로 화면 (Android 먼저), 2D 픽셀 아트. 바뀌면 `Docs/GDD.md`의 기술 결정 표부터 고친다.
- 우리 파일은 모두 `Assets/_Game/` 아래. C#·UI·씬 규칙은 `.claude/rules/unity-code.md`, 데이터 규칙은 `.claude/rules/game-data.md` (그 파일들을 열면 자동으로 읽힌다).
- 게임 글(이름, 대사, 설명)은 코드에 쓰지 않고 `Data/Story/`에서, 수치는 `Data/Game/`에서 읽는다.
- Unity 스킬(unity-cli, unity-pipeline, craft-game-floors, ui-uitk 등)이 있으면 그 작업 전에 읽는다.
  없으면 직접 설치하지 말고 팀장에게 알린다. 팀장은 동혁님께 `unity setup claude`를 부탁할지 묻는다.
- 게임플레이·느낌·소리·화면 구성을 만들 때는 craft-game-floors 스킬을 따른다.

## 열려 있는 Editor 쓰기

동혁님 PC에 Unity Editor가 열려 있으면 `unity command`로 컴파일·테스트·플레이를 돌린다 (Pipeline 패키지 `com.unity.pipeline` 필요).
명령 이름은 패키지 버전마다 다를 수 있으니 처음 한 번 `unity command`로 목록을 확인한다.

```bash
unity status                                         # ready인지. Safe Mode면 컴파일 오류부터 고친다
unity command editor set_auto_tick --enabled true    # 창이 뒤에 있어도 Editor가 멈추지 않게
unity command script recompile                       # C#을 저장한 뒤
unity command script recompile_status                # completed 또는 up_to_date가 될 때까지
unity command console status                         # 콘솔 오류 수 (0이어야 함)
unity command test run --mode editor                 # EditMode 테스트 (playmode도 있음)
```

- Editor는 하나라 동시에 쓰면 꼬인다. 테스트·플레이 모드를 돌리기 전에 qa-tester가 개발 팀원에게 알리고, 끝나면 다시 알린다.
  그동안 개발 팀원은 C# 저장과 recompile을 멈춘다.
- `console clear`는 쓰지 않는다 (동혁님 콘솔 기록까지 지운다). 시작할 때 `console status`의 cursor를 적어 두고 그 뒤 것만 읽는다.
- `editor status`의 playMode가 stopped가 아니면 동혁님이 플레이 중이다. 건드리지 말고 팀장에게 알린다.
- 씬·프리팹·에셋은 파일을 손으로 고치지 않고 Editor를 통해 바꾼다.
- Editor가 닫혀 있으면 `unity test . --mode EditMode`로 배치 실행한다 (Editor가 열려 있으면 이 명령은 거부된다).
- 확인하려고 넣은 로그나 임시 코드는 끝나면 지운다.

## 데이터 검사

```bash
py -3 Tools/validate_data.py         # 안 되면 python 또는 python3
py -3 Tools/validate_data.py --ids   # 지금 쓸 수 있는 id, 조건, 행동 목록
```

오류 0이어야 한다. 경고는 보고에 적는다. 형식은 `Docs/DataFormat.md`.

## 게임 디자인 원칙 (동혁님이 정한 것)

- 복잡하면 안 한다. 조작은 탭 몇 번, 규칙은 한 화면에서 이해되게. 간단하지만 한 판 더 하고 싶게.
- 설명은 첫 화면에 몰아넣지 않는다. 플레이하다가 필요한 순간에 한두 줄로 알려 준다.
- 같은 적이 같은 방식으로 계속 나오면 지루하다. 적의 종류·행동 패턴·등장 리듬에 변화를 준다.
- 소설이 정답이다. 설정은 `Docs/Story/novel/`의 원고를 따르고, 큰 비밀은 소설보다 먼저 밝히지 않는다.
- 코어 루프가 재미있는지 네모 도형으로 먼저 확인하고, 그다음에 콘텐츠와 아트를 붙인다.

## 하지 말 것

- 담당이 아닌 파일 고치기, 데이터 형식을 혼자 바꾸기
- 로고·앱 아이콘을 다시 그리거나 고치기 (`Docs/Brand/`와 `Assets/_Game/Art/Icon/`이 기준. 바꾸려면 동혁님 확인)
- 파일·폴더 지우기 (필요하면 팀장에게 말한다), `Library/` 지우기
- Unity·스킬·플러그인 설치. 패키지 추가·업그레이드는 개발 팀이 팀장 승인을 받고만 한다.
- 동혁님 확인 없는 push, 배포, 외부 서비스 가입·업로드
