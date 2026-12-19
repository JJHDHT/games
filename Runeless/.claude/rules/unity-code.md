---
paths:
  - "Assets/**/*.cs"
  - "Assets/**/*.asmdef"
  - "Assets/**/*.uxml"
  - "Assets/**/*.uss"
  - "Assets/**/*.unity"
  - "Assets/**/*.prefab"
  - "Assets/**/*.inputactions"
---

# Unity 코드 규칙

## 폴더와 어셈블리

| 폴더 | asmdef | 네임스페이스 |
|---|---|---|
| `Assets/_Game/Scripts/Runtime/` | `Runeless.Runtime` | `Runeless.<영역>` (예: `Runeless.Battle`, `Runeless.Quest`, `Runeless.Data`) |
| `Assets/_Game/Scripts/Editor/` | `Runeless.Editor` (Editor 전용) | `Runeless.EditorTools` |
| `Assets/_Game/Tests/EditMode/` | `Runeless.Tests.EditMode` | `Runeless.Tests` |
| `Assets/_Game/Tests/PlayMode/` | `Runeless.Tests.PlayMode` | `Runeless.Tests` |

- asmdef를 쓰면 쓰는 패키지의 어셈블리(`Unity.InputSystem` 등)를 references에 직접 넣어야 한다.
  Newtonsoft Json처럼 DLL로 오는 패키지가 안 잡히면 `overrideReferences`와 `precompiledReferences`(`Newtonsoft.Json.dll`)로 넣는다.
- 테스트 asmdef는 `Runeless.Runtime`을 참조하고, Test Framework 설정(`UNITY_INCLUDE_TESTS`, `nunit.framework.dll`, TestRunner 어셈블리)을 갖춘다.

## 구조

- 규칙과 계산(데미지, 경험치, 인벤토리, 퀘스트 진행, 대화 조건, 세이브 변환)은 MonoBehaviour가 아닌 보통 C# 클래스로 만든다.
  그래야 EditMode 테스트로 확인할 수 있다. MonoBehaviour는 입력·화면·연결만 맡는다.
- 상태는 상태 머신으로 나눈다 (게임: 타이틀/마을/방 지도/전투/결과/대화, 전투: 손패 받기 → 고르기 → 외치기 → 적 행동). if문을 겹겹이 쌓지 않는다.
- 전투 규칙은 화면 없이 돌아가게 만든다 (난수 시드를 넣을 수 있게). 그래야 qa가 자동으로 수천 판을 시뮬할 수 있다.
- 데이터는 `Runeless.Data.DataRegistry` 한 곳에서 읽는다: `Resources.LoadAll<TextAsset>("Data/...")` + Newtonsoft Json
  (`com.unity.nuget.newtonsoft-json`). JsonUtility는 Dictionary와 조건·행동 같은 여러 모양의 필드를 못 읽는다.
  읽은 뒤 id 참조가 다 이어지는지 확인하고, 틀리면 어느 파일 어느 id인지 오류로 남긴다.
- `_`로 시작하는 필드(메모)와 모르는 필드는 무시한다.
- 게임 글은 데이터의 텍스트를 쓴다. 코드에 한국어 문장을 쓰지 않는다 (디버그 로그는 예외).
- 세이브는 `Application.persistentDataPath`의 JSON. 처음부터 `version`을 넣고, 형식이 바뀌면 올리고 변환 코드를 둔다. 세이브에는 id를 저장한다.
- 움직임에는 `Time.deltaTime`을 곱한다. `Update`에서 `new`, LINQ, 문자열 합치기로 쓰레기를 만들지 않는다. 자주 생기고 없어지는 것은 풀로 돌려 쓴다.
- 싱글턴은 `GameState`처럼 꼭 하나여야 하는 것에만. 나머지는 이벤트나 참조 주입으로 잇는다.

## 입력과 UI (모바일 세로)

- 입력은 터치. UI Toolkit의 포인터 이벤트(탭, 길게 누르기)로 받는다. 에디터에서는 마우스가 같은 이벤트를 낸다.
  키보드·패드가 필요하면 Input System의 Input Actions로 (행동 이름: `Confirm`, `Cancel`, `Navigate`). 키를 직접 읽지 않는다.
- Android 뒤로 키는 Cancel과 같이 처리한다.
- 게임 UI는 UI Toolkit (UXML/USS를 `Assets/_Game/UI/`에). OnGUI(IMGUI)는 디버그 화면에만 쓴다. ui-uitk 스킬이 있으면 따른다.
- 화면은 세로. `Screen.safeArea` 안에 UI를 두고 (노치, 둥근 모서리), 누르는 것은 손가락 크기(최소 약 9mm)로, 자주 누르는 것은 화면 아래쪽에.
- 에디터에서는 Device Simulator(세로 폰)로 확인한다.
- 한글이 보이려면 한글 글꼴로 만든 Font Asset이 필요하다. 글꼴은 라이선스(OFL 등)를 먼저 확인하고
  `Assets/_Game/Art/Fonts/`에 라이선스 파일과 같이 둔다.

## 2D 픽셀

- Pixel Perfect Camera를 쓴다. 스프라이트는 Filter Mode = Point, Compression = None, PPU와 기준 해상도는 GDD 기술 결정 표의 값. 2d-pixel-perfect 스킬이 있으면 따른다.
- 아트가 없을 때는 네모·원·글자 같은 임시 그림으로 먼저 만든다. 임시 그림은 이름 앞에 `tmp_`를 붙인다.

## 확인

- 저장할 때마다 recompile 하고 `console status` 오류 0을 확인한다 (명령은 CLAUDE.md).
- 새 규칙·계산에는 EditMode 테스트를 붙인다. 테스트 이름은 `<클래스>Tests`, 메서드는 `Damage_IsAtLeastOne_WhenDefenseIsHigher`처럼 조건과 결과가 보이게.
