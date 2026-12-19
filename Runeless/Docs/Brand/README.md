# Runeless 로고와 아이콘

> 동혁님이 정한 것 (2026-12-16). 팀원은 로고와 아이콘을 다시 그리거나 고치지 않는다.
> 바꿔야 할 것 같으면 팀장에게 말하고, 팀장이 동혁님께 묻는다.

## 정한 것

| 항목 | 정한 것 |
|---|---|
| 로고 | C2 · 깨진 봉인. 금빛 R이 찍힌 붉은 봉랍에 금이 가고 그 틈으로 빛이 샌다. 아래에 RUNELESS, 가는 선과 마름모, 한글 룬리스 |
| 스토어 제목 | `Runeless` (부제 없음, 8자. 구글 플레이 제목은 30자까지) |
| 시안 캔버스 | https://claude.ai/artifact/Cqsr3BWngJYayvcoM1AvNA (동혁님 계정에서만 열린다. A·B·C·C2 네 안이 있다) |

## 파일

| 파일 | 쓰는 곳 |
|---|---|
| `Docs/Brand/Runeless-logo.svg` | 로고 원본. 글자를 모두 선으로 바꿔 둬서 폰트가 없어도 똑같이 보인다 |
| `Docs/Brand/Runeless-logo.png` | 투명 배경, 가로 2560px. 어두운 바탕용. 타이틀 화면, 스크린샷, 홍보 그림 |
| `Docs/Brand/Runeless-play-icon-512.png` | 구글 플레이 콘솔 스토어 등록정보의 앱 아이콘. 512×512, 32비트 PNG, 배경이 꽉 차 있다. 둥근 모서리와 그림자는 구글 플레이가 붙이므로 넣지 않았다 |
| `Assets/_Game/Art/Icon/icon-background-432.png` | Project Settings > Player > Android > Icon > Adaptive Icons의 Background |
| `Assets/_Game/Art/Icon/icon-foreground-432.png` | 같은 곳의 Foreground |
| `Assets/_Game/Art/Icon/icon-monochrome-432.png` | 같은 곳의 Monochrome (테마 아이콘용, 넣지 않아도 된다) |

- 적응형 아이콘은 108dp = 432px. 봉인은 휴대폰마다 다른 모양으로 잘려도 남는 가운데 66dp(264px) 원 안에 있다.
- 크기별 칸이 여러 개 보이면 가장 큰 칸부터 넣는다. 아이콘이 흐리게 나오면 그 텍스처의 압축을 None으로 바꿔 본다.

## 색

| 이름 | 값 | 쓰는 곳 |
|---|---|---|
| 먹 | `#0E0D10` | 바탕 |
| 봉랍 | `#8E1B2E` | 봉인 |
| 불씨 | `#FF8A3D` | 금 간 틈의 빛, 가운데 마름모 |
| 뼈 | `#EFE7DA` | RUNELESS 글자 |
| 재 | `#6B6470` | 가는 선 |
| 금빛 | `#D9B88F` | 봉인 속 R, 한글 룬리스 |

## 글꼴 (둘 다 SIL Open Font License)

- 영문 RUNELESS, 봉인 속 R: Cinzel Bold
- 한글 룬리스: Hahmlet SemiBold

## 쓸 때 지킬 것

- 로고는 어두운 바탕(먹 근처)에 쓴다. 밝은 바탕용은 아직 없다. 필요하면 팀장에게 말한다.
- 늘이거나 눌러서 비율을 바꾸지 않고, 색을 바꾸지 않는다.
- 게임 화면은 2D 픽셀 아트지만 로고는 픽셀이 아닌 그림이다. 타이틀 화면에는 `Runeless-logo.png`를 그대로 쓰고, 픽셀 버전이 필요하면 동혁님께 묻는다.
- 스토어 짧은 설명(80자까지)에는 한글 검색을 위해 '룬리스'와 'RPG'를 넣는다 (제안).
