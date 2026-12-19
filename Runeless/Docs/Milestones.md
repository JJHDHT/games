# 마일스톤

진행 중인 마일스톤은 하나만 둔다. 동혁님 확인이 필요한 완료 조건은 동혁님이 직접 플레이하거나 확인한 뒤에 체크한다.

## M0 기획과 뼈대 — 진행 중

목표: GDD를 확정하고, 팀이 일할 수 있는 Unity 프로젝트 뼈대를 만든다.

| 담당 | 할 일 |
|---|---|
| 동혁님 | GDD 초안의 `(제안)` 항목 확인. 소설 1~5화 원고와 설정기획서를 `Docs/Story/novel/`에 넣기 |
| 팀장 | `(제안)` 항목 정리, 데이터 형식 v2 초안 (단어, 언령 조합, 적 행동 패턴, 던전 방) → 동혁님 확인 |
| story | 원고를 읽고 `world.md`, `characters.md`, `style.md` 초안. 언령 규칙을 정리해 단어 문법 제안 |
| dev | 폴더와 asmdef (`Runeless.Runtime`, `Runeless.Editor`, `Runeless.Tests.EditMode`, `Runeless.Tests.PlayMode`), 패키지 (Newtonsoft Json 추가, Test Framework·Input System·Pipeline 확인), 세로 화면 설정과 Device Simulator, Safe Area, `DataRegistry` (예시 데이터를 다 읽고 참조 확인) |
| qa | EditMode 테스트 틀, DataRegistry로 예시 데이터를 다 읽는 테스트, `Docs/QA/checklist.md` 첫판 |

완료 조건

- [ ] 동혁님이 GDD를 승인했다 (`(제안)` 항목 포함)
- [ ] 데이터 형식 v2가 정해졌다 (DataFormat.md, 검사기, 테스트)
- [ ] 세계관 한 쪽이 있다 (소설 원고 기준)
- [ ] Unity 콘솔 오류 0, EditMode 테스트 통과, 데이터 검사 오류 0
- [ ] 첫 커밋

## M1 그레이박스 — 전투 한 판

목표: 네모와 글자만으로 "언령 조합 → 3개 중 하나 고르기 → 단어장 성장 → 봉인 수호자"가 한 판(3~5분) 돈다. 재미있는지 여기서 판단한다.

- 전투 규칙 (보통 C# 클래스): 손패 5장 뽑기, 조합 판정, 데미지, 적의 다음 행동 표시, 봉인(단어 타일 막기)
- 낙인수 3종 (서로 다른 행동), 봉인 수호자 1
- 방 지도 5~7방 + 수호자, 전투 뒤 3개 중 하나 고르기
- 판 밖 저장 (영구 성장 하나만이라도)
- 에디터 Device Simulator(세로 폰 화면)에서 플레이
- 디버그: 다음 손패 보기, 적 체력 1, 판 바로 끝내기 (출시 빌드에서는 끈다)

완료 조건

- [ ] 동혁님이 5판 해 보고 "한 판만 더" 하고 싶은지 판정했다 (아니면 무엇이 지루한지 적고 M1을 고친다)
- [ ] qa의 자동 시뮬 1,000판: 한 판 턴 수가 3~5분에 맞고 (턴당 6~8초로 계산), 한 가지 조합만 되풀이해서는 잘 못 이긴다
- [ ] 전투 규칙 EditMode 테스트 통과, 콘솔 오류 0

## M2 수직 슬라이스 — 1화 한 조각

목표: 실제 게임처럼 보이는 1화 분량을 동혁님 폰에서 플레이한다.

- 1화 이야기 (대화 장면), 마을 화면, 퀘스트 2개
- 동료 1명 합류 (누구인지는 story가 제안하고 동혁님이 정한다), 동료 레벨업
- 언령 도감, 상점·휴식 방
- 낙인수 4~5종, 수호자 1~2
- 임시 픽셀 아트와 효과음, 타이틀·설정·세이브 화면 (타이틀 로고는 `Docs/Brand/Runeless-logo.png`)
- Android 빌드 (동혁님: Unity Hub에서 Android Build Support 모듈 설치)
- 앱 아이콘: `Assets/_Game/Art/Icon/`의 3장을 Player Settings > Android > Icon > Adaptive Icons에 넣는다

완료 조건

- [ ] 처음부터 1화 수호자까지 막힘 없이 플레이된다 (동혁님 폰에서)
- [ ] craft-game-floors 스킬의 점검표(visual-scorecard)에서 모든 항목 3점 이상 (스킬이 없으면 `Docs/QA/checklist.md`로)
- [ ] 보급형 Android 폰에서 60FPS
- [ ] Android 빌드 파일이 만들어지고, 폰 홈 화면에 Runeless 아이콘이 보인다

## M3 이후

M2를 해 보고 순서를 정한다.

- 보상형 광고 (LevelPlay), 인앱 결제 (Unity IAP): 언령석 묶음, 광고 제거, 꾸미기
- 동료 뽑기: 사기 전에 확률과 천장을 보여 주는 화면까지 같이 만든다 (Google Play 정책)
- 행동력(피로도): GDD 5장의 장치(실패 시 일부 돌려주기, 처음 며칠 무료 등)와 같이 넣고, qa가 하루 플레이 시간으로 밸런스를 본다
- 2~5화 이야기, 동료 추가, 파티 조합
- 비공개 테스트: Google Play는 테스터 12명이 14일 (듀엣 8단계)
- 스토어 등록정보: 제목 `Runeless`, 앱 아이콘 `Docs/Brand/Runeless-play-icon-512.png`. 짧은 설명(80자까지)은 `Docs/Brand/README.md`의 제안을 보고 동혁님이 정한다
