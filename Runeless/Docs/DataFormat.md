# 게임 데이터 형식 (버전 1)

스토리 팀과 개발 팀이 같이 쓰는 약속이다. 이 문서, `Tools/validate_data.py`, 게임의 C# 로더는 늘 같은 내용이어야 한다.
바꾸는 절차는 맨 아래에 있다. 팀장이 관리한다.

## 어디에 무엇이

```text
Assets/_Game/Resources/Data/
├─ Story/                 story-writer 담당
│  ├─ npcs.json           NPC와 상황별 대사 목록
│  ├─ flags.json          이야기 진행 표시(플래그) 목록
│  ├─ quests.json         퀘스트
│  ├─ dialogue/           대사 하나에 파일 하나 (파일 이름 = 대사 id)
│  └─ text.ko.json        아이템·적의 이름과 설명 (언어마다 파일 하나)
└─ Game/                  unity-dev 담당
   ├─ items.json          아이템 종류, 값, 효과, 능력치
   ├─ enemies.json        적 능력치, 보상, 떨어뜨리는 아이템
   └─ progression.json    시작 능력치, 레벨업 성장, 경험치 곡선
```

## 공통 규칙

- UTF-8, 주석 없는 JSON. 메모는 `_`로 시작하는 필드에 쓴다 (`"_note": "..."`). 게임과 검사기는 이 필드를 무시한다.
- 파일마다 맨 위에 `"version": 1`.
- id는 `종류_이름`, 소문자·숫자·밑줄만: `npc_`, `flag_`, `quest_`, `dlg_`, `item_`, `enemy_`.
- 한 번 쓴 id는 바꾸지 않는다. 세이브가 id를 저장하기 때문이다.
- 파일 안에서만 쓰는 작은 id(대사 노드, 퀘스트 단계)는 소문자·숫자·밑줄이면 되고, 그 파일 안에서만 겹치지 않으면 된다.
- 글 길이 기준 (넘으면 검사기가 경고한다): 대사·설명 80자, 선택지 30자, 퀘스트 제목·단계 글 24자, 이름 16자.
- `dialogue/` 안에는 하위 폴더를 만들지 않는다. 묶고 싶으면 id 앞부분으로 묶는다 (`dlg_ch1_…`).

## Story/npcs.json

```json
{
  "version": 1,
  "npcs": [
    {
      "id": "npc_elder",
      "name": "촌장 보람",
      "dialogues": [
        { "id": "dlg_elder_thanks", "if": { "quest": "quest_slime_field", "state": "done" } },
        { "id": "dlg_elder_intro" }
      ]
    }
  ]
}
```

| 필드 | 필수 | 뜻 |
|---|---|---|
| `id` | O | `npc_…` |
| `name` | O | 화면에 보이는 이름 |
| `dialogues` | O | 말을 걸 때 고를 대사 목록. 위에서부터 `if`가 맞는 첫 번째가 나온다. `if`가 없으면 늘 맞으니 맨 아래에 둔다 |
| `portrait` | | 얼굴 그림 이름 (개발 팀이 정한 스프라이트 이름) |

NPC를 어느 맵 어디에 둘지는 개발 팀이 씬에서 정한다 (NPC 프리팹에 npc id를 넣는다).

## Story/flags.json

```json
{ "version": 1, "flags": [ { "id": "flag_met_elder", "desc": "촌장과 처음 이야기했다" } ] }
```

플래그는 "그 일이 있었나"를 기억하는 켜짐/꺼짐 값이다. 처음엔 모두 꺼져 있다. 쓰기 전에 여기에 적는다 (오타를 잡기 위해).

## Story/quests.json

```json
{
  "version": 1,
  "quests": [
    {
      "id": "quest_slime_field",
      "title": "들판의 슬라임",
      "summary": "마을 밖 들판에 슬라임이 늘었다. 촌장의 부탁으로 정리한다.",
      "giver": "npc_elder",
      "steps": [
        { "id": "hunt", "type": "defeat", "enemy": "enemy_slime", "count": 3, "text": "슬라임 물리치기" },
        { "id": "report", "type": "talk", "npc": "npc_elder", "text": "촌장에게 알리기" }
      ],
      "rewards": { "exp": 30, "gold": 50, "items": [ { "item": "item_potion_small", "count": 2 } ] }
    }
  ]
}
```

| 필드 | 필수 | 뜻 |
|---|---|---|
| `id`, `title`, `summary` | O | `summary`는 퀘스트 목록에 보이는 한두 문장 |
| `giver` | O | 퀘스트를 주는 NPC |
| `steps` | O | 순서대로 하는 단계 (하나 이상) |
| `requires` | | 시작 조건 (아래 "조건"). 맞지 않으면 `startQuest`가 실행돼도 시작하지 않는다 |
| `rewards` | | `exp`, `gold`, `items: [{item, count}]`, `flags: [플래그 id]` — 마지막 단계가 끝나면 자동으로 준다 |

단계 종류:

| `type` | 더 필요한 필드 | 끝나는 때 |
|---|---|---|
| `talk` | `npc` | 이 단계일 때 그 NPC와 대화가 끝나면 |
| `defeat` | `enemy`, `count` | 이 단계가 된 뒤부터 그 적을 `count`마리 물리치면 |
| `collect` | `item`, `count` | 가방에 그 아이템이 `count`개 이상이면 (가져가지 않는다. 가져가려면 대사에서 `takeItem`) |
| `flag` | `flag` | 그 플래그가 켜지면 |

단계마다 `id`(퀘스트 안에서 겹치지 않게)와 `text`(할 일 한 줄. 개수 "(1/3)"는 게임이 붙인다)가 필수다.

## Story/dialogue/<대사 id>.json

```json
{
  "version": 1,
  "id": "dlg_elder_intro",
  "start": "hello",
  "nodes": [
    { "id": "hello", "speaker": "npc_elder", "text": "처음 보는 얼굴이군.",
      "actions": [ { "type": "setFlag", "flag": "flag_met_elder" } ], "next": "ask" },
    { "id": "ask", "speaker": "npc_elder", "text": "들판의 슬라임 좀 쫓아 주겠나?",
      "choices": [
        { "text": "맡겨 주세요.", "next": "thanks", "actions": [ { "type": "startQuest", "quest": "quest_slime_field" } ] },
        { "text": "지금은 바빠요.", "next": null }
      ] },
    { "id": "thanks", "speaker": "npc_elder", "text": "고맙네!" }
  ]
}
```

| 필드 | 필수 | 뜻 |
|---|---|---|
| `id` | O | `dlg_…`, 파일 이름과 같아야 한다 |
| `start` | O | 처음 보일 노드 |
| `nodes[].id`, `speaker`, `text` | O | `speaker`는 NPC id, `"player"`, `"narrator"` 중 하나 |
| `nodes[].next` | | 다음 노드. `null`이거나 없으면 대화가 끝난다 |
| `nodes[].choices` | | 선택지 (최대 4개). `next`와 같이 쓰지 않는다 |
| `nodes[].actions` | | 이 노드가 보일 때 실행할 행동 |
| `choices[].text`, `next` | O | `next`가 `null`이면 고른 뒤 대화가 끝난다 |
| `choices[].if` | | 맞지 않으면 그 선택지는 안 보인다 |
| `choices[].actions` | | 그 선택지를 고르면 실행할 행동 |

## 조건

| 모양 | 참인 때 |
|---|---|
| `{ "quest": "quest_x", "state": "notStarted" \| "active" \| "done" }` | 퀘스트가 그 상태일 때 |
| `{ "quest": "quest_x", "step": "report" }` | 퀘스트가 진행 중이고 지금 단계가 `report`일 때 |
| `{ "flag": "flag_x" }`, `{ "flag": "flag_x", "is": false }` | 플래그가 켜져 있을 때 (`is: false`면 꺼져 있을 때) |
| `{ "item": "item_x", "atLeast": 2 }` | 가방에 2개 이상 있을 때 (`atLeast`를 빼면 1) |
| `{ "all": [조건, …] }`, `{ "any": [조건, …] }`, `{ "not": 조건 }` | 모두 / 하나라도 / 아닐 때 |

## 행동

| `type` | 필드 | 하는 일 |
|---|---|---|
| `setFlag`, `clearFlag` | `flag` | 플래그 켜기 / 끄기 |
| `startQuest` | `quest` | 퀘스트 시작 (이미 시작했거나 끝났으면 아무 일 없음) |
| `giveItem`, `takeItem` | `item`, `count`(빼면 1) | 아이템 주기 / 가져가기 (모자라면 있는 만큼만. 미리 조건으로 확인) |
| `giveGold` | `amount` | 골드 주기 |
| `healParty` | — | 모두 HP 가득 (여관 등) |
| `startBattle` | `enemies: [적 id, …]` | 그 적들과 전투 시작. 전투가 끝나면 대화로 돌아오지 않는다 |

## Story/text.ko.json

```json
{
  "version": 1,
  "lang": "ko",
  "entries": {
    "item_potion_small.name": "작은 물약",
    "item_potion_small.desc": "체력을 {amount} 회복한다.",
    "enemy_slime.name": "슬라임"
  }
}
```

- 키는 `<아이템 또는 적 id>.name` 또는 `.desc`. 아이템과 적마다 `.name`이 있어야 한다 (없으면 경고).
- 설명에 숫자를 직접 쓰지 않는다. `{amount}`, `{atk}`처럼 그 아이템의 `effect`·`stats` 필드 이름을 쓰면 게임이 채운다 (`{price}`도 된다).
- 다른 언어는 `text.en.json`처럼 파일을 하나 더 만든다. NPC 이름은 `npcs.json`에 있다.

## Game/items.json

```json
{
  "version": 1,
  "items": [
    { "id": "item_potion_small", "type": "consumable", "price": 10, "effect": { "type": "heal", "amount": 30 } },
    { "id": "item_wood_sword", "type": "weapon", "price": 50, "stats": { "atk": 3 } }
  ]
}
```

| `type` | 더 필요한 필드 |
|---|---|
| `consumable` | `effect` — 지금은 `{ "type": "heal", "amount": 회복량 }` 하나 |
| `weapon`, `armor`, `accessory` | `stats` — `hp`, `atk`, `def`, `spd` 중 필요한 것 (장착하면 더한다) |
| `key` | 없음 (이야기용. `price`는 보통 0) |

`price`는 사는 값, 0 이상의 정수.

## Game/enemies.json

```json
{
  "version": 1,
  "enemies": [
    { "id": "enemy_slime", "hp": 12, "atk": 4, "def": 1, "spd": 3, "exp": 5, "gold": 3,
      "drops": [ { "item": "item_potion_small", "chance": 0.2 } ] }
  ]
}
```

`hp`는 1 이상, `atk`·`def`·`spd`·`exp`·`gold`는 0 이상의 정수. `drops[].chance`는 0보다 크고 1 이하 (0.2 = 20%).
전투는 언령 조합 턴제로 정해졌다 (GDD 4장). 단어, 언령 조합, 적의 행동 패턴, 던전 방은 M0~M1에서 형식 v2로 더한다 (아래 절차).

## Game/progression.json

```json
{
  "version": 1,
  "levelCap": 20,
  "start": { "hp": 30, "atk": 5, "def": 3, "spd": 5 },
  "growth": { "hp": 6, "atk": 2, "def": 1, "spd": 1 },
  "xpCurve": { "mode": "pow", "base": 20, "pow": 1.5 }
}
```

- 레벨 L의 능력치 = `start` + `growth` × (L − 1) + 장비.
- 레벨 L에서 L+1까지 필요한 경험치 (듀엣 6단계 곡선과 같은 식, C#에서는 `Mathf.RoundToInt`로 반올림):

| `mode` | 식 | 필요한 필드 |
|---|---|---|
| `pow` | base × L^pow | `base`, `pow` |
| `exp` | base × mul^(L−1) | `base`, `mul` (1보다 큼) |
| `lin` | base + inc × (L−1) | `base`, `inc` |

## 게임이 데이터를 쓰는 방식 (개발 팀이 이대로 만든다)

1. NPC에게 말을 걸면 `dialogues`를 위에서부터 보고 `if`가 맞는 첫 번째 대사를 튼다.
2. 대사는 `start` 노드부터. 노드가 보일 때 그 노드의 `actions`를 실행한다. `next`가 있으면 확인 키로 넘어가고,
   `choices`가 있으면 조건이 맞는 선택지만 보여 주고, 고른 선택지의 `actions`를 실행한 뒤 그 `next`로 간다.
3. 퀘스트는 `startQuest`로 진행 중이 된다. 지금 단계만 센다. 마지막 단계가 끝나면 끝남이 되고 `rewards`를 자동으로 준다.
4. 적을 물리치면 그 적의 `exp`, `gold`를 주고 `drops`를 확률대로 준다.
5. 플래그·퀘스트 상태·가방·레벨·위치는 세이브에 id로 저장한다.

## 개발 팀 참고

- 읽기: `Resources.Load<TextAsset>("Data/Story/npcs")`, 대사는 `Resources.LoadAll<TextAsset>("Data/Story/dialogue")`.
- Newtonsoft Json (`com.unity.nuget.newtonsoft-json`)으로 읽는다. 조건과 행동은 들어 있는 키(`quest`, `flag`, `all`…)나 `type`을 보고 종류를 정한다.
- `_`로 시작하는 필드와 모르는 필드는 무시한다. 다 읽은 뒤 id 참조를 확인하고, 틀린 것은 파일과 id를 넣어 오류 로그로 남긴다.

## 형식을 바꾸는 절차

1. 필요한 사람이 팀장에게 제안한다: 무엇을, 왜, 데이터 예시.
2. 팀장이 (큰 변경이면 동혁님 확인 후) 이 문서를 고치고 아래 변경 기록에 적는다. 예전 데이터가 깨지는 변경이면 `version`을 올린다.
3. qa-tester가 `Tools/validate_data.py`와 그 테스트를 고친다.
4. unity-dev가 C# 로더와 게임 동작을 고친다.
5. 각 데이터 담당이 기존 데이터를 새 형식으로 고친다.
6. 검사 오류 0, 테스트 통과를 확인하고 팀장이 한 커밋으로 묶는다.

## 변경 기록

| 날짜 | 버전 | 바뀐 것 |
|---|---|---|
| 2026-12-16 | 1 | 처음 만듦 |
