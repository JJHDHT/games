#!/usr/bin/env python3
"""게임 데이터(JSON) 검사기 — Docs/DataFormat.md 형식 버전 1

Assets/_Game/Resources/Data 아래 JSON이 형식을 지키는지, id 참조가 다 이어지는지 본다.
표준 라이브러리만 쓴다 (Python 3.8 이상).

  py -3 Tools/validate_data.py           검사 (오류가 있으면 종료 코드 1)
  py -3 Tools/validate_data.py --ids     지금 쓸 수 있는 id, 조건, 행동 목록
  py -3 Tools/validate_data.py --quiet   경고는 개수만 보여 준다
  py -3 Tools/validate_data.py --strict  경고도 실패로 친다

종료 코드: 0 통과 · 1 데이터 오류 · 2 실행 문제(폴더 없음 등) · 3 검사기 자체 오류
형식을 바꾸면 이 파일과 Tools/test_validate_data.py를 같이 고친다.
"""

import argparse
import difflib
import json
import re
import sys
from pathlib import Path

FORMAT_VERSION = 1
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DATA_DIR = PROJECT_ROOT / "Assets" / "_Game" / "Resources" / "Data"
PRIMARY_LANG = "ko"
MAX_TEXT_CHARS = 80   # 한 번에 보이는 글 길이. 넘으면 경고
MAX_CHOICES = 4

KINDS = {  # 종류: (id 접두어, 이름)
    "npc": ("npc_", "NPC"),
    "flag": ("flag_", "플래그"),
    "quest": ("quest_", "퀘스트"),
    "dlg": ("dlg_", "대사"),
    "item": ("item_", "아이템"),
    "enemy": ("enemy_", "적"),
}
ID_RE = re.compile(r"^[a-z][a-z0-9]*(?:_[a-z0-9]+)+$")
LOCAL_ID_RE = re.compile(r"^[a-z0-9]+(?:_[a-z0-9]+)*$")  # 대사 노드, 퀘스트 단계
TEXT_KEY_RE = re.compile(r"^([a-z][a-z0-9_]*)\.(name|desc)$")
PLACEHOLDER_RE = re.compile(r"\{([A-Za-z_][A-Za-z0-9_]*)\}")

QUEST_STATES = ("notStarted", "active", "done")
STEP_TYPES = {
    "talk": {"npc": "npc"},
    "defeat": {"enemy": "enemy", "count": "count"},
    "collect": {"item": "item", "count": "count"},
    "flag": {"flag": "flag"},
}
ACTIONS = {  # 필드 이름 끝의 ?는 생략 가능
    "setFlag": {"flag": "flag"},
    "clearFlag": {"flag": "flag"},
    "startQuest": {"quest": "quest"},
    "giveItem": {"item": "item", "count?": "count"},
    "takeItem": {"item": "item", "count?": "count"},
    "giveGold": {"amount": "count"},
    "healParty": {},
    "startBattle": {"enemies": "enemies"},
}
SPEAKERS = ("player", "narrator")
ITEM_TYPES = ("consumable", "weapon", "armor", "accessory", "key")
EQUIP_TYPES = ("weapon", "armor", "accessory")
EFFECTS = {"heal": ("amount",)}
STATS = ("hp", "atk", "def", "spd")
CURVES = {"pow": ("base", "pow"), "exp": ("base", "mul"), "lin": ("base", "inc")}

CORE_FILES = {  # 파일: (목록 키, 종류)
    "Story/npcs.json": ("npcs", "npc"),
    "Story/flags.json": ("flags", "flag"),
    "Story/quests.json": ("quests", "quest"),
    "Game/items.json": ("items", "item"),
    "Game/enemies.json": ("enemies", "enemy"),
}
PROGRESSION_FILE = "Game/progression.json"
PRIMARY_TEXT_FILE = f"Story/text.{PRIMARY_LANG}.json"
DIALOGUE_DIR = "Story/dialogue/"
TEXT_FILE_RE = re.compile(r"^Story/text\.([a-z]{2}(?:-[A-Za-z]{2,4})?)\.json$")

JSON_HINTS = (  # 파이썬 JSON 오류 메시지 → 흔한 원인 (버전마다 문구가 조금 다르다)
    ("Illegal trailing comma", "마지막 항목 뒤에 쉼표가 남았는지"),
    ("Expecting ',' delimiter", "쉼표(,)가 빠졌는지"),
    ("Expecting ':' delimiter", "키 뒤에 콜론(:)이 빠졌는지"),
    ("Expecting property name enclosed in double quotes",
     "마지막 항목 뒤에 쉼표가 남았거나 키에 큰따옴표가 없는지"),
    ("Expecting value", "값이 비었거나, 쉼표가 남았거나, 주석(//)을 썼는지"),
    ("Extra data", "JSON이 끝난 뒤에 글이 더 있는지"),
    ("Unterminated string", "따옴표가 닫혔는지"),
    ("Invalid control character", "문자열 안에서 줄을 바꿨는지 (줄바꿈은 \\n)"),
    ("Invalid \\escape", "역슬래시(\\)를 두 번 썼는지"),
)


# ---------------------------------------------------------------- 보고

class Report:
    def __init__(self):
        self.errors = []
        self.warnings = []


class Loc:
    """오류 위치: 파일 + 파일 안의 경로 (예: quest_slime_field.steps[1].npc)."""

    def __init__(self, rep, file, where=""):
        self.rep, self.file, self.where = rep, file, where

    def at(self, part):
        if not self.where:
            return Loc(self.rep, self.file, part)
        sep = "" if part.startswith("[") else "."
        return Loc(self.rep, self.file, self.where + sep + part)

    def _line(self, msg):
        return f"{self.file} · {self.where}: {msg}" if self.where else f"{self.file}: {msg}"

    def err(self, msg):
        self.rep.errors.append(self._line(msg))

    def warn(self, msg):
        self.rep.warnings.append(self._line(msg))


def show(v):
    s = json.dumps(v, ensure_ascii=False)
    return s if len(s) <= 40 else s[:37] + "..."


def is_int(v):
    return isinstance(v, int) and not isinstance(v, bool)


def is_num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


# ---------------------------------------------------------------- 모은 데이터

class Data:
    def __init__(self):
        self.ids = {kind: {} for kind in KINDS}   # 종류 → {id: 객체}
        self.quest_steps = {}                     # 퀘스트 id → [단계 id]
        self.flags_set = set()                    # setFlag·보상으로 켜는 플래그
        self.flags_read = set()                   # 조건·단계에서 보는 플래그
        self.flags_cleared = set()
        self.quests_started = set()               # startQuest가 있는 퀘스트
        self.dialogues_used = set()               # NPC가 쓰는 대사


# ---------------------------------------------------------------- 작은 검사들

def check_keys(loc, obj, required, optional=()):
    """객체인지, 필수 필드가 있는지(오류), 모르는 필드가 있는지(경고) 본다."""
    if not isinstance(obj, dict):
        loc.err(f"객체({{ }})여야 함 (지금: {show(obj)})")
        return False
    for key in required:
        if key not in obj:
            loc.err(f"'{key}' 필드가 없음")
    known = set(required) | set(optional)
    for key in obj:
        if key not in known and not key.startswith("_"):
            loc.warn(f"모르는 필드 '{key}' — 오타인지 확인 (메모는 '_'로 시작하는 필드에)")
    return True


def check_text(loc, value, limit=MAX_TEXT_CHARS):
    if not isinstance(value, str) or not value.strip():
        loc.err("비어 있지 않은 글자여야 함")
        return
    if limit and len(value) > limit:
        loc.warn(f"{len(value)}자 — 한 번에 보이는 글은 {limit}자 이하로 (나눠서 두 노드로)")


def check_int(loc, value, minimum=0):
    if not is_int(value):
        loc.err(f"정수여야 함 (지금: {show(value)})")
        return False
    if value < minimum:
        loc.err(f"{minimum} 이상이어야 함 (지금: {value})")
        return False
    return True


def suggest(value, choices):
    if not isinstance(value, str):
        return None
    close = difflib.get_close_matches(value, list(choices), n=1, cutoff=0.6)
    return close[0] if close else None


def ref(loc, data, kind, value):
    """다른 데이터를 가리키는 id가 실제로 있는지 본다."""
    name = KINDS[kind][1]
    if not isinstance(value, str):
        loc.err(f"{name} id(글자)여야 함 (지금: {show(value)})")
        return False
    if value not in data.ids[kind]:
        hint = suggest(value, data.ids[kind])
        loc.err(f"없는 {name} id '{value}'" + (f" — '{hint}'인가요?" if hint else ""))
        return False
    return True


def check_value(loc, data, kind, value):
    if kind == "count":
        return check_int(loc, value, 1)
    if kind == "enemies":
        if not isinstance(value, list) or not value:
            loc.err("적 id 목록([ ])이어야 하고 비어 있으면 안 됨")
            return False
        ok = True
        for i, v in enumerate(value):
            ok = ref(loc.at(f"[{i}]"), data, "enemy", v) and ok
        return ok
    return ref(loc, data, kind, value)


def check_id(loc, kind, value):
    prefix, name = KINDS[kind]
    if not isinstance(value, str) or not value:
        loc.err("'id'가 없거나 글자가 아님")
        return False
    if not value.startswith(prefix):
        loc.err(f"{name} id는 '{prefix}'로 시작해야 함 (지금: '{value}')")
        return False
    if not ID_RE.match(value):
        loc.err(f"id는 소문자·숫자·밑줄만 쓴다 (지금: '{value}')")
        return False
    return True


def check_header(loc, obj):
    """파일 맨 위가 객체이고 version이 맞는지."""
    if not isinstance(obj, dict):
        loc.err("파일 전체가 객체({ })여야 함")
        return False
    if "version" not in obj:
        loc.err("'version' 필드가 없음")
    elif obj["version"] != FORMAT_VERSION:
        loc.err(f"형식 버전은 {FORMAT_VERSION}이어야 함 (지금: {show(obj['version'])})")
    return True


# ---------------------------------------------------------------- 조건과 행동

def check_cond(loc, data, cond, depth=0):
    if depth > 8:
        loc.err("조건이 너무 깊게 겹쳐 있음")
        return
    if not isinstance(cond, dict):
        loc.err(f"조건은 객체({{ }})여야 함 (지금: {show(cond)})")
        return
    keys = [k for k in cond if not k.startswith("_")]
    if "all" in cond or "any" in cond:
        key = "all" if "all" in cond else "any"
        if len(keys) != 1:
            loc.err(f"'{key}' 조건에는 다른 키를 같이 쓰지 않는다")
        subs = cond[key]
        if not isinstance(subs, list) or not subs:
            loc.at(key).err("조건 목록([ ])이어야 하고 비어 있으면 안 됨")
            return
        for i, sub in enumerate(subs):
            check_cond(loc.at(f"{key}[{i}]"), data, sub, depth + 1)
    elif "not" in cond:
        if len(keys) != 1:
            loc.err("'not' 조건에는 다른 키를 같이 쓰지 않는다")
        check_cond(loc.at("not"), data, cond["not"], depth + 1)
    elif "quest" in cond:
        check_keys(loc, cond, ["quest"], ["state", "step"])
        if not ref(loc.at("quest"), data, "quest", cond["quest"]):
            return
        has_state, has_step = "state" in cond, "step" in cond
        if has_state == has_step:
            loc.err("퀘스트 조건에는 'state'와 'step' 중 하나만 쓴다")
        elif has_state and cond["state"] not in QUEST_STATES:
            loc.at("state").err(f"{' / '.join(QUEST_STATES)} 중 하나 (지금: {show(cond['state'])})")
        elif has_step:
            steps = data.quest_steps.get(cond["quest"], [])
            if cond["step"] not in steps:
                loc.at("step").err(f"'{cond['quest']}'에 없는 단계 {show(cond['step'])} "
                                   f"(있는 단계: {', '.join(steps) or '없음'})")
    elif "flag" in cond:
        check_keys(loc, cond, ["flag"], ["is"])
        if ref(loc.at("flag"), data, "flag", cond["flag"]):
            data.flags_read.add(cond["flag"])
        if "is" in cond and not isinstance(cond["is"], bool):
            loc.at("is").err("true 또는 false")
    elif "item" in cond:
        check_keys(loc, cond, ["item"], ["atLeast"])
        ref(loc.at("item"), data, "item", cond["item"])
        if "atLeast" in cond:
            check_int(loc.at("atLeast"), cond["atLeast"], 1)
    else:
        loc.err(f"알 수 없는 조건 {show(cond)} — quest / flag / item / all / any / not 중 하나")


def check_actions(loc, data, actions):
    if not isinstance(actions, list):
        loc.err("행동 목록([ ])이어야 함")
        return
    for i, act in enumerate(actions):
        aloc = loc.at(f"[{i}]")
        if not isinstance(act, dict) or "type" not in act:
            aloc.err("행동은 'type'이 있는 객체여야 함")
            continue
        spec = ACTIONS.get(act["type"])
        if spec is None:
            hint = suggest(act["type"], ACTIONS)
            aloc.at("type").err(f"알 수 없는 행동 {show(act['type'])}"
                                + (f" — '{hint}'인가요?" if hint else f" ({', '.join(ACTIONS)})"))
            continue
        required = [k for k in spec if not k.endswith("?")]
        optional = [k[:-1] for k in spec if k.endswith("?")]
        check_keys(aloc, act, ["type"] + required, optional)
        ok = {}
        for key, kind in spec.items():
            name = key.rstrip("?")
            if name in act:
                ok[name] = check_value(aloc.at(name), data, kind, act[name])
        kind_of = act["type"]
        if kind_of == "setFlag" and ok.get("flag"):
            data.flags_set.add(act["flag"])
        elif kind_of == "clearFlag" and ok.get("flag"):
            data.flags_cleared.add(act["flag"])
        elif kind_of == "startQuest" and ok.get("quest"):
            data.quests_started.add(act["quest"])


# ---------------------------------------------------------------- 파일별 검사

def collect_list(loc, data, kind, obj, list_key):
    """1단계: 목록 파일에서 id를 모은다. (위치, 항목) 목록을 돌려준다."""
    if list_key not in obj:
        loc.err(f"'{list_key}' 목록이 없음")
        return []
    entries = obj[list_key]
    if not isinstance(entries, list):
        loc.at(list_key).err("목록([ ])이어야 함")
        return []
    out = []
    for i, entry in enumerate(entries):
        eloc = loc.at(f"{list_key}[{i}]")
        if not isinstance(entry, dict):
            eloc.err("객체({ })여야 함")
            continue
        value = entry.get("id")
        if not check_id(eloc.at("id"), kind, value):
            continue
        if value in data.ids[kind]:
            eloc.err(f"id가 겹침: '{value}'")
            continue
        data.ids[kind][value] = entry
        out.append((loc.at(value), entry))
    return out


def collect_steps(loc, data, quest):
    steps = quest.get("steps")
    found = []
    if isinstance(steps, list):
        for i, step in enumerate(steps):
            if not isinstance(step, dict):
                continue
            sid = step.get("id")
            sloc = loc.at(f"steps[{i}].id")
            if not isinstance(sid, str) or not LOCAL_ID_RE.match(sid):
                sloc.err(f"단계 id는 소문자·숫자·밑줄 (지금: {show(sid)})")
            elif sid in found:
                sloc.err(f"단계 id가 겹침: '{sid}'")
            else:
                found.append(sid)
    data.quest_steps[quest["id"]] = found


def check_npc(loc, data, npc):
    check_keys(loc, npc, ["id", "name", "dialogues"], ["portrait"])
    if "name" in npc:
        check_text(loc.at("name"), npc["name"], limit=16)
    if "portrait" in npc and not isinstance(npc["portrait"], str):
        loc.at("portrait").err("그림 이름(글자)이어야 함")
    lines = npc.get("dialogues")
    if lines is None:
        return
    if not isinstance(lines, list):
        loc.at("dialogues").err("목록([ ])이어야 함")
        return
    if not lines:
        loc.warn("대사가 하나도 없는 NPC")
        return
    fallback = None
    for i, line in enumerate(lines):
        dloc = loc.at(f"dialogues[{i}]")
        if not check_keys(dloc, line, ["id"], ["if"]):
            continue
        if fallback is not None:
            dloc.warn(f"조건 없는 dialogues[{fallback}] 아래에 있어서 나오지 않음 (조건 없는 대사는 맨 아래로)")
        if "id" in line and ref(dloc.at("id"), data, "dlg", line["id"]):
            data.dialogues_used.add(line["id"])
        if "if" in line:
            check_cond(dloc.at("if"), data, line["if"])
        elif fallback is None:
            fallback = i
    if fallback is None:
        loc.warn("조건 없는 기본 대사가 없음 — 어떤 조건도 안 맞으면 아무 말도 안 함")


def check_flag(loc, data, flag):
    check_keys(loc, flag, ["id", "desc"])
    if "desc" in flag:
        check_text(loc.at("desc"), flag["desc"], limit=0)


def check_quest(loc, data, quest):
    check_keys(loc, quest, ["id", "title", "summary", "giver", "steps"], ["requires", "rewards"])
    if "title" in quest:
        check_text(loc.at("title"), quest["title"], limit=24)
    if "summary" in quest:
        check_text(loc.at("summary"), quest["summary"])
    if "giver" in quest:
        ref(loc.at("giver"), data, "npc", quest["giver"])
    if "requires" in quest:
        check_cond(loc.at("requires"), data, quest["requires"])
    steps = quest.get("steps")
    if "steps" in quest:
        if not isinstance(steps, list) or not steps:
            loc.at("steps").err("단계가 하나 이상 있는 목록이어야 함")
        else:
            for i, step in enumerate(steps):
                check_step(loc.at(f"steps[{i}]"), data, step)
    if "rewards" in quest:
        check_rewards(loc.at("rewards"), data, quest["rewards"])


def check_step(loc, data, step):
    if not isinstance(step, dict):
        loc.err("객체({ })여야 함")
        return
    spec = STEP_TYPES.get(step.get("type"))
    if spec is None:
        loc.at("type").err(f"단계 종류는 {' / '.join(STEP_TYPES)} 중 하나 (지금: {show(step.get('type'))})")
        return
    check_keys(loc, step, ["id", "type", "text"] + list(spec))
    for key, kind in spec.items():
        if key in step:
            ok = check_value(loc.at(key), data, kind, step[key])
            if ok and key == "flag":
                data.flags_read.add(step[key])
    if "text" in step:
        check_text(loc.at("text"), step["text"], limit=24)


def check_rewards(loc, data, rewards):
    if not check_keys(loc, rewards, [], ["exp", "gold", "items", "flags"]):
        return
    for key in ("exp", "gold"):
        if key in rewards:
            check_int(loc.at(key), rewards[key], 0)
    if "items" in rewards:
        items = rewards["items"]
        if not isinstance(items, list):
            loc.at("items").err("목록([ ])이어야 함")
        else:
            for i, entry in enumerate(items):
                iloc = loc.at(f"items[{i}]")
                if check_keys(iloc, entry, ["item", "count"]):
                    if "item" in entry:
                        ref(iloc.at("item"), data, "item", entry["item"])
                    if "count" in entry:
                        check_int(iloc.at("count"), entry["count"], 1)
    if "flags" in rewards:
        flags = rewards["flags"]
        if not isinstance(flags, list):
            loc.at("flags").err("플래그 id 목록([ ])이어야 함")
        else:
            for i, flag in enumerate(flags):
                if ref(loc.at(f"flags[{i}]"), data, "flag", flag):
                    data.flags_set.add(flag)


def check_dialogue(loc, data, dlg):
    check_keys(loc, dlg, ["version", "id", "start", "nodes"])
    nodes = dlg.get("nodes")
    if not isinstance(nodes, list) or not nodes:
        if "nodes" in dlg:
            loc.at("nodes").err("노드가 하나 이상 있는 목록이어야 함")
        return
    by_id, order = {}, []
    for i, node in enumerate(nodes):
        nloc = loc.at(f"nodes[{i}]")
        if not isinstance(node, dict):
            nloc.err("객체({ })여야 함")
            continue
        nid = node.get("id")
        if not isinstance(nid, str) or not LOCAL_ID_RE.match(nid):
            nloc.at("id").err(f"노드 id는 소문자·숫자·밑줄 (지금: {show(nid)})")
            continue
        if nid in by_id:
            nloc.err(f"노드 id가 겹침: '{nid}'")
            continue
        by_id[nid] = node
        order.append(nid)

    start = dlg.get("start")
    if "start" in dlg and start not in by_id:
        loc.at("start").err(f"없는 노드 {show(start)} (있는 노드: {', '.join(order) or '없음'})")

    def target(tloc, value, edges):
        if value is None:
            return
        if not isinstance(value, str) or value not in by_id:
            hint = suggest(value, by_id)
            tloc.err(f"없는 노드 {show(value)}" + (f" — '{hint}'인가요?" if hint else ""))
        else:
            edges.append(value)

    graph = {}
    for nid in order:
        node = by_id[nid]
        nloc = loc.at(f"nodes[{nid}]")
        check_keys(nloc, node, ["id", "speaker", "text"], ["next", "choices", "actions"])
        if "speaker" in node:
            sp = node["speaker"]
            if sp not in SPEAKERS:
                if not isinstance(sp, str) or sp not in data.ids["npc"]:
                    hint = suggest(sp, data.ids["npc"])
                    nloc.at("speaker").err(f"NPC id 또는 'player'·'narrator'여야 함 (지금: {show(sp)})"
                                           + (f" — '{hint}'인가요?" if hint else ""))
        if "text" in node:
            check_text(nloc.at("text"), node["text"])
        if "actions" in node:
            check_actions(nloc.at("actions"), data, node["actions"])
        edges = []
        if "next" in node and "choices" in node:
            nloc.err("'next'와 'choices'는 같이 쓰지 않는다")
        if "next" in node:
            target(nloc.at("next"), node["next"], edges)
        if "choices" in node:
            choices = node["choices"]
            if not isinstance(choices, list) or not choices:
                nloc.at("choices").err("선택지가 하나 이상 있는 목록이어야 함")
            else:
                if len(choices) > MAX_CHOICES:
                    nloc.at("choices").warn(f"선택지 {len(choices)}개 — {MAX_CHOICES}개 이하로")
                all_conditional = True
                for j, choice in enumerate(choices):
                    cloc = nloc.at(f"choices[{j}]")
                    if not check_keys(cloc, choice, ["text", "next"], ["if", "actions"]):
                        continue
                    if "text" in choice:
                        check_text(cloc.at("text"), choice["text"], limit=30)
                    if "next" in choice:
                        target(cloc.at("next"), choice["next"], edges)
                    if "if" in choice:
                        check_cond(cloc.at("if"), data, choice["if"])
                    else:
                        all_conditional = False
                    if "actions" in choice:
                        check_actions(cloc.at("actions"), data, choice["actions"])
                if all_conditional:
                    nloc.warn("모든 선택지에 조건이 있음 — 하나도 안 보이면 대화가 멈춘다. 조건 없는 선택지를 하나 두자")
        graph[nid] = edges

    if start in by_id:
        seen, stack = set(), [start]
        while stack:
            cur = stack.pop()
            if cur in seen:
                continue
            seen.add(cur)
            stack.extend(graph.get(cur, []))
        for nid in order:
            if nid not in seen:
                loc.at(f"nodes[{nid}]").warn("시작 노드에서 닿지 않는 노드")


def check_item(loc, data, item):
    kind = item.get("type")
    check_keys(loc, item, ["id", "type", "price"], ["effect", "stats"])
    if kind not in ITEM_TYPES:
        loc.at("type").err(f"아이템 종류는 {' / '.join(ITEM_TYPES)} 중 하나 (지금: {show(kind)})")
        return
    if "price" in item:
        check_int(loc.at("price"), item["price"], 0)
    if kind == "consumable":
        if "effect" not in item:
            loc.err("소모품에는 'effect'가 필요함")
        else:
            effect = item["effect"]
            eloc = loc.at("effect")
            effect_type = effect.get("type") if isinstance(effect, dict) else None
            fields = EFFECTS.get(effect_type)
            if fields is None:
                if isinstance(effect, dict):
                    eloc.at("type").err(f"효과 종류는 {' / '.join(EFFECTS)} 중 하나 (지금: {show(effect_type)})")
                else:
                    eloc.err("객체({ })여야 함")
            elif check_keys(eloc, effect, ["type"] + list(fields)):
                for f in fields:
                    if f in effect:
                        check_int(eloc.at(f), effect[f], 1)
        if "stats" in item:
            loc.at("stats").warn("소모품에는 'stats'를 쓰지 않음")
    elif kind in EQUIP_TYPES:
        if "stats" not in item:
            loc.err("장비에는 'stats'가 필요함")
        elif check_keys(loc.at("stats"), item["stats"], [], STATS):
            stats = item["stats"]
            if not any(k in stats for k in STATS):
                loc.at("stats").warn("능력치가 하나도 없음")
            for key in STATS:
                if key in stats and not is_int(stats[key]):
                    loc.at(f"stats.{key}").err(f"정수여야 함 (지금: {show(stats[key])})")
        if "effect" in item:
            loc.at("effect").warn("장비에는 'effect'를 쓰지 않음")
    elif kind == "key":
        if is_int(item.get("price")) and item["price"] != 0:
            loc.at("price").warn("이야기용(key) 아이템은 보통 팔지 않음 (price 0)")


def check_enemy(loc, data, enemy):
    check_keys(loc, enemy, ["id", "hp", "atk", "def", "spd", "exp", "gold"], ["drops"])
    for key in ("hp", "atk", "def", "spd", "exp", "gold"):
        if key in enemy:
            check_int(loc.at(key), enemy[key], 1 if key == "hp" else 0)
    if enemy.get("exp") == 0 and enemy.get("gold") == 0:
        loc.warn("경험치도 골드도 주지 않는 적")
    if "drops" in enemy:
        drops = enemy["drops"]
        if not isinstance(drops, list):
            loc.at("drops").err("목록([ ])이어야 함")
            return
        for i, drop in enumerate(drops):
            dloc = loc.at(f"drops[{i}]")
            if check_keys(dloc, drop, ["item", "chance"]):
                if "item" in drop:
                    ref(dloc.at("item"), data, "item", drop["item"])
                chance = drop.get("chance")
                if "chance" in drop and (not is_num(chance) or not 0 < chance <= 1):
                    dloc.at("chance").err(f"0보다 크고 1 이하인 수 (0.2 = 20%, 지금: {show(chance)})")


def xp_to_next(curve, level):
    mode = curve["mode"]
    if mode == "pow":
        return curve["base"] * level ** curve["pow"]
    if mode == "exp":
        return curve["base"] * curve["mul"] ** (level - 1)
    return curve["base"] + curve["inc"] * (level - 1)


def check_progression(loc, data, prog):
    if not check_header(loc, prog):
        return
    check_keys(loc, prog, ["version", "levelCap", "start", "growth", "xpCurve"])
    cap = prog.get("levelCap")
    if "levelCap" in prog and check_int(loc.at("levelCap"), cap, 2) and cap > 999:
        loc.at("levelCap").err("999 이하여야 함")
    for block in ("start", "growth"):
        if block in prog and check_keys(loc.at(block), prog[block], list(STATS)):
            for key in STATS:
                if key in prog[block]:
                    minimum = 1 if (block == "start" and key == "hp") else 0
                    check_int(loc.at(f"{block}.{key}"), prog[block][key], minimum)
    curve = prog.get("xpCurve")
    if "xpCurve" not in prog:
        return
    cloc = loc.at("xpCurve")
    mode = curve.get("mode") if isinstance(curve, dict) else None
    if mode not in CURVES:
        if isinstance(curve, dict):
            cloc.at("mode").err(f"곡선 모양은 {' / '.join(CURVES)} 중 하나 (지금: {show(mode)})")
        else:
            cloc.err("객체({ })여야 함")
        return
    params = CURVES[mode]
    if not check_keys(cloc, curve, ["mode"] + list(params)):
        return
    lows = {"base": (0, False), "pow": (0, False), "mul": (1, False), "inc": (0, True)}
    ok = True
    for p in params:
        if p not in curve:
            ok = False
            continue
        v = curve[p]
        low, inclusive = lows[p]
        if not is_num(v) or (v < low if inclusive else v <= low):
            cloc.at(p).err(f"{low}{' 이상' if inclusive else '보다 큰'} 수여야 함 (지금: {show(v)})")
            ok = False
    if ok and is_int(cap) and 2 <= cap <= 999:
        needs = [xp_to_next(curve, lv) for lv in range(1, cap)]
        if any(n < 1 for n in needs):
            cloc.err("어떤 레벨에서 필요한 경험치가 1보다 작음")
        elif any(b <= a for a, b in zip(needs, needs[1:])):
            cloc.warn("레벨이 올라도 필요한 경험치가 늘지 않음 (inc 0 등)")


def check_text_file(loc, data, lang, obj, item_fields):
    if not check_header(loc, obj):
        return {}
    check_keys(loc, obj, ["version", "lang", "entries"])
    if "lang" in obj and obj["lang"] != lang:
        loc.at("lang").err(f"파일 이름의 언어 '{lang}'와 같아야 함 (지금: {show(obj['lang'])})")
    entries = obj.get("entries")
    if not isinstance(entries, dict):
        if "entries" in obj:
            loc.at("entries").err("객체({ \"키\": \"글\" })여야 함")
        return {}
    for key, value in entries.items():
        if key.startswith("_"):
            continue
        kloc = loc.at(f"entries[{key}]")
        if not isinstance(value, str) or not value.strip():
            kloc.err("비어 있지 않은 글자여야 함")
            continue
        m = TEXT_KEY_RE.match(key)
        if not m:
            kloc.warn("키는 '<아이템·적 id>.name' 또는 '.desc' 모양이어야 함")
            continue
        the_id, field = m.group(1), m.group(2)
        kind = "item" if the_id.startswith("item_") else "enemy" if the_id.startswith("enemy_") else None
        if kind is None:
            kloc.warn("text 파일에는 아이템·적 이름만 둔다 (NPC 이름은 npcs.json)")
            continue
        if the_id not in data.ids[kind]:
            hint = suggest(the_id, data.ids[kind])
            kloc.warn(f"없는 {KINDS[kind][1]} '{the_id}'의 글" + (f" — '{hint}'인가요?" if hint else ""))
            continue
        check_text(kloc, value, limit=16 if field == "name" else MAX_TEXT_CHARS)
        allowed = item_fields.get(the_id, set()) if kind == "item" else set()
        for name in PLACEHOLDER_RE.findall(value):
            if name not in allowed:
                kloc.warn(f"{{{name}}}를 채울 값이 없음 (쓸 수 있는 것: {', '.join(sorted(allowed)) or '없음'})")
    return entries


# ---------------------------------------------------------------- 파일 읽기

def load_json(path, rel, rep):
    try:
        raw = path.read_bytes()
    except OSError as e:
        rep.errors.append(f"{rel}: 파일을 읽을 수 없음 ({e})")
        return None
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        rep.errors.append(f"{rel}: UTF-8이 아님 — UTF-8로 다시 저장")
        return None
    dupes = []

    def no_dupes(pairs):
        obj = {}
        for k, v in pairs:
            if k in obj:
                dupes.append(k)
            obj[k] = v
        return obj

    try:
        value = json.loads(text, object_pairs_hook=no_dupes)
    except json.JSONDecodeError as e:
        hint = next((h for msg, h in JSON_HINTS if e.msg.startswith(msg)), None)
        rep.errors.append(f"{rel} · {e.lineno}행 {e.colno}열: JSON 문법 오류 '{e.msg}'"
                          + (f" — {hint} 확인" if hint else ""))
        return None
    for k in dupes:
        rep.errors.append(f"{rel}: 같은 키 '{k}'가 한 객체에 두 번 있음 (뒤의 값만 남는다)")
    return value


def validate(data_dir):
    """데이터 폴더를 검사한다. (Report, Data, 검사한 파일 수)를 돌려준다."""
    rep, data = Report(), Data()
    data_dir = Path(data_dir)
    files = sorted(p for p in data_dir.rglob("*.json") if p.is_file())
    loaded, dialogues, texts = {}, [], []
    for path in files:
        rel = path.relative_to(data_dir).as_posix()
        obj = load_json(path, rel, rep)
        m = TEXT_FILE_RE.match(rel)
        if rel in CORE_FILES or rel == PROGRESSION_FILE:
            loaded[rel] = obj
        elif rel.startswith(DIALOGUE_DIR) and "/" not in rel[len(DIALOGUE_DIR):]:
            dialogues.append((rel, path, obj))
        elif m:
            texts.append((rel, m.group(1), obj))
        else:
            Loc(rep, rel).warn("형식에 없는 위치의 파일 (Docs/DataFormat.md의 '어디에 무엇이')")
    present = {p.relative_to(data_dir).as_posix() for p in files}
    for rel in list(CORE_FILES) + [PROGRESSION_FILE, PRIMARY_TEXT_FILE]:
        if rel not in present:
            Loc(rep, rel).err("꼭 있어야 하는 파일이 없음")

    # 1단계: id 모으기 (참조를 보기 전에 모든 id를 알아야 한다)
    entries = {}
    for rel, (list_key, kind) in CORE_FILES.items():
        obj = loaded.get(rel)
        loc = Loc(rep, rel)
        if obj is None or not check_header(loc, obj):
            continue
        check_keys(loc, obj, ["version", list_key])
        entries[rel] = collect_list(loc, data, kind, obj, list_key)
    for qloc, quest in entries.get("Story/quests.json", []):
        collect_steps(qloc, data, quest)
    dialogue_objs = []
    for rel, path, obj in dialogues:
        loc = Loc(rep, rel)
        if obj is None or not check_header(loc, obj):
            continue
        did = obj.get("id")
        if not check_id(loc.at("id"), "dlg", did):
            continue
        if path.stem != did:
            loc.at("id").err(f"파일 이름과 같아야 함 (파일: {path.name}, id: {did})")
        if did in data.ids["dlg"]:
            loc.at("id").err(f"대사 id가 겹침: '{did}'")
            continue
        data.ids["dlg"][did] = obj
        dialogue_objs.append((Loc(rep, rel, did), obj))

    # 2단계: 내용과 참조
    checkers = {
        "Story/npcs.json": check_npc,
        "Story/flags.json": check_flag,
        "Story/quests.json": check_quest,
        "Game/items.json": check_item,
        "Game/enemies.json": check_enemy,
    }
    for rel, checker in checkers.items():
        for eloc, entry in entries.get(rel, []):
            checker(eloc, data, entry)
    for dloc, obj in dialogue_objs:
        check_dialogue(dloc, data, obj)
    if loaded.get(PROGRESSION_FILE) is not None:
        check_progression(Loc(rep, PROGRESSION_FILE), data, loaded[PROGRESSION_FILE])

    item_fields = {}
    for item_id, item in data.ids["item"].items():
        fields = {"price"}
        for block in ("effect", "stats"):
            if isinstance(item.get(block), dict):
                fields |= {k for k in item[block] if k != "type" and not k.startswith("_")}
        item_fields[item_id] = fields
    primary = None
    for rel, lang, obj in texts:
        if obj is None:
            continue
        got = check_text_file(Loc(rep, rel), data, lang, obj, item_fields)
        if lang == PRIMARY_LANG:
            primary = got
    if primary is not None:
        loc = Loc(rep, PRIMARY_TEXT_FILE)
        for kind in ("item", "enemy"):
            for the_id in data.ids[kind]:
                if f"{the_id}.name" not in primary:
                    loc.warn(f"{KINDS[kind][1]} '{the_id}'의 이름이 없음 — entries에 '{the_id}.name' (story-writer)")

    # 3단계: 서로 이어지는지
    floc = Loc(rep, "Story/flags.json")
    for flag in data.ids["flag"]:
        used = flag in data.flags_set or flag in data.flags_read or flag in data.flags_cleared
        if not used:
            floc.at(flag).warn("어디에서도 쓰지 않는 플래그")
        elif flag in data.flags_read and flag not in data.flags_set:
            floc.at(flag).warn("이 플래그를 켜는 곳이 없음 (setFlag나 퀘스트 보상) — 조건이 늘 거짓")
    qloc = Loc(rep, "Story/quests.json")
    for quest in data.ids["quest"]:
        if quest not in data.quests_started:
            qloc.at(quest).warn("이 퀘스트를 시작하는 대사가 없음 (startQuest)")
    for dloc, obj in dialogue_objs:
        if obj["id"] not in data.dialogues_used:
            dloc.warn("어느 NPC도 쓰지 않는 대사 (npcs.json의 dialogues)")
    return rep, data, len(files)


# ---------------------------------------------------------------- 출력

def print_ids(data):
    for kind, (_prefix, name) in KINDS.items():
        ids = sorted(data.ids[kind])
        if kind == "quest":
            ids = [f"{q} (단계: {', '.join(data.quest_steps.get(q, [])) or '없음'})" for q in ids]
        print(f"{name} {len(ids)}개: {', '.join(ids) if ids else '없음'}")
    print("말하는 사람: NPC id, " + ", ".join(SPEAKERS))
    print("조건: quest+state(" + "/".join(QUEST_STATES) + "), quest+step, flag(+is), item(+atLeast), all, any, not")
    print("행동: " + ", ".join(ACTIONS))
    print("퀘스트 단계: " + ", ".join(STEP_TYPES))
    print("아이템 종류: " + ", ".join(ITEM_TYPES))
    print()


def display_path(path):
    try:
        return Path(path).resolve().relative_to(PROJECT_ROOT).as_posix()
    except ValueError:
        return str(path)


def main(argv=None):
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8")   # Windows 콘솔에서 한글이 깨지지 않게
        except (AttributeError, ValueError):
            pass
    parser = argparse.ArgumentParser(description="게임 데이터 검사 (Docs/DataFormat.md)")
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA_DIR,
                        help="데이터 폴더 (기본: Assets/_Game/Resources/Data)")
    parser.add_argument("--ids", action="store_true", help="쓸 수 있는 id, 조건, 행동 목록도 보여 준다")
    parser.add_argument("--quiet", action="store_true", help="경고는 개수만 보여 준다")
    parser.add_argument("--strict", action="store_true", help="경고도 실패로 친다")
    args = parser.parse_args(argv)

    if not args.data.is_dir():
        print(f"데이터 폴더가 없음: {args.data}", file=sys.stderr)
        return 2
    rep, data, count = validate(args.data)
    if args.ids:
        print_ids(data)
    print(f"데이터 검사: {display_path(args.data)} (파일 {count}개)")
    for line in rep.errors:
        print(f"[오류] {line}")
    if not args.quiet:
        for line in rep.warnings:
            print(f"[경고] {line}")
    tail = " (경고 내용은 --quiet 없이 실행)" if args.quiet and rep.warnings else ""
    print(f"결과: 오류 {len(rep.errors)}개, 경고 {len(rep.warnings)}개{tail}")
    if rep.errors or (args.strict and rep.warnings):
        return 1
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except SystemExit:
        raise
    except Exception as exc:  # 검사기 자체 문제는 데이터 오류(1)와 구분한다
        print(f"검사기 내부 오류: {exc!r} — qa-tester에게 알려 주세요", file=sys.stderr)
        sys.exit(3)
