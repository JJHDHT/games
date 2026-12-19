---
paths:
  - "Assets/_Game/Resources/Data/**"
  - "Docs/DataFormat.md"
  - "Tools/validate_data.py"
---

# 게임 데이터 규칙

- 형식은 `Docs/DataFormat.md`가 정답이다. 쓰기 전에 읽는다.
- `Data/Story/`는 story-writer, `Data/Game/`은 unity-dev만 고친다. 상대 쪽에 필요한 게 있으면 메시지로 부탁한다.
- id는 `종류_이름` (소문자, 숫자, 밑줄): `npc_`, `flag_`, `quest_`, `dlg_`, `item_`, `enemy_`.
  한 번 쓴 id는 바꾸지 않는다 (세이브가 id를 기억한다). 꼭 바꿔야 하면 팀장에게.
- 파일은 UTF-8, 주석 없는 JSON. 메모는 `_`로 시작하는 필드에 쓴다 (`"_note": "..."`).
- 고친 뒤 `py -3 Tools/validate_data.py`로 오류 0을 확인한다. 새 id를 만들기 전에 `--ids`로 이미 있는지 본다.
- 형식에 없는 필드·조건·행동이 필요하면 직접 만들지 말고 팀장에게 제안한다.
  팀장이 승인하면 `Docs/DataFormat.md` → `Tools/validate_data.py` → C# 로더 순서로 같이 바꾼다.
