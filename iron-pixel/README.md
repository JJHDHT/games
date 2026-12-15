# 아이언 픽셀 (Iron Pixel)

도트 그래픽 근력운동 게임 (Unity). 목표는 **3대 500**: 벤치·스쿼트·데드 1RM 합계 500kg.

## 실행 방법

1. Unity Hub → **Add → Add project from disk** → 이 `iron-pixel` 폴더 선택
   (에디터 버전을 물으면 설치된 2022.3 이상 / Unity 6 아무거나 선택)
2. 열리면 빈 씬 그대로 **Play ▶**. 씬에 아무것도 배치할 필요 없음
   (`GymGame`이 자동 생성됨).

다른 프로젝트에 넣고 싶으면 `Assets/Scripts` 폴더만 복사해도 된다.

## 조작

| 키 | 동작 |
|---|---|
| 1~4 | 운동 선택 |
| ← → | 무게 ±2.5kg |
| ↑ ↓ | 목표 반복 수 |
| Space / 클릭 | 시작 · 들어올리기 · 확인 |
| 화면 터치 (폰) | 들어올리기 (세트 중 화면 어디든, 손대는 순간) · 나머지는 화면 버튼 |
| Esc | 뒤로 / 세트 그만하기 |

## 규칙

- 게이지 바늘이 **초록**에 올 때 누르면 1회 성공. 가운데일수록 PERFECT.
  **주황** = 자세 무너짐(성공하지만 부상 위험↑), 바깥 = 실패.
- 무거울수록(내 1RM 대비) 초록이 좁아지고 바늘이 빨라짐. 가능 횟수(Epley 공식)를 넘기면 더 좁아짐.
- **부상 확률**이 올라가는 조건: 1RM 초과 무게, 자세 붕괴, 실패, 짜내기 반복, 과피로, 워밍업 없이 고중량.
  부상당하면 그 부위를 쓰는 운동은 며칠 못 하고, 심하면 근력이 줄어든다.
- 근육(가슴/등/하체/팔)은 **잠잘 때** 자란다. 식사(하루 3번)를 할수록 성장 효율 ↑.
- 피로가 쌓이면 힘이 떨어진다. 운동 안 한 날은 피로가 크게 풀린다.
- 스탯이 오르면 캐릭터의 팔·몸통·다리가 실제로 굵어진다.

## 웹 빌드 (GitHub Pages)

`play/` 폴더가 https://jjhdht.github.io/games/iron-pixel/play/ 에 올라간다.

1. Unity에서 **File → Build Profiles**(또는 Build Settings) → **Web** 선택 → **Build**
2. 빌드 폴더의 `index.html`, `Build/`, `TemplateData/`, `StreamingAssets/` 를 `play/` 에 덮어쓰기
3. 커밋·푸시하면 1~2분 뒤 반영

아이폰 사파리 터치 멈춤(`SuspendError`) 우회 스크립트는 `Assets/Editor/WebGLSafariFix.cs` 가
빌드 직후 `index.html` 에 자동으로 넣는다. 빌드 콘솔에 "[IronPixel] 아이폰 터치 우회 스크립트를…" 이 뜨면 된 것.

## 파일

- `GameData.cs`: 밸런스 상수, 운동 정의, 세이브 데이터
- `PixelCanvas.cs`: 160×90 픽셀 버퍼
- `PixelArt.cs`: 헬스장 배경 + 캐릭터/바벨 도트 렌더 (이미지 에셋 없이 코드로 그림)
- `GymGame.cs`: 게임 로직 + UI (IMGUI)
- `Assets/Editor/WebGLSafariFix.cs`: 웹 빌드 후 index.html 에 아이폰 사파리 우회 스크립트 추가

밸런스는 `Balance` 클래스와 `GymGame.Press()` 안의 숫자를 바꾸면 된다.
세이브는 PlayerPrefs (`IronPixel.Save.v1`), 도움말 화면의 "처음부터"로 초기화.
