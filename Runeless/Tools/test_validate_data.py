#!/usr/bin/env python3
"""validate_data.py 테스트. 실행: py -3 Tools/test_validate_data.py

예시 데이터를 임시 폴더에 복사해 한 군데씩 망가뜨리고, 검사기가 잡는지 본다.
형식을 바꾸면 여기에도 그 경우를 더한다.
"""

import contextlib
import io
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import validate_data as vd  # noqa: E402


class ValidateDataTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.data = self.tmp / "Data"
        shutil.copytree(vd.DEFAULT_DATA_DIR, self.data)

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    # ---- 도우미

    def run_check(self):
        rep, _data, _count = vd.validate(self.data)
        return rep

    def edit(self, rel, change):
        path = self.data / rel
        obj = json.loads(path.read_text(encoding="utf-8"))
        change(obj)
        path.write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding="utf-8")

    def assert_error(self, rep, *parts):
        self.assertTrue(any(all(p in e for p in parts) for e in rep.errors),
                        f"{parts} 오류가 없음:\n" + "\n".join(rep.errors))

    def assert_warning(self, rep, *parts):
        self.assertTrue(any(all(p in w for p in parts) for w in rep.warnings),
                        f"{parts} 경고가 없음:\n" + "\n".join(rep.warnings))

    def exit_code(self, *args):
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            return vd.main(["--data", str(self.data), *args])

    # ---- 예시 데이터

    def test_sample_data_is_clean(self):
        rep = self.run_check()
        self.assertEqual(rep.errors, [])
        self.assertEqual(rep.warnings, [])

    # ---- 파일과 문법

    def test_syntax_error_reports_line(self):
        (self.data / "Story/flags.json").write_text('{\n  "version": 1,\n}\n', encoding="utf-8")
        self.assert_error(self.run_check(), "Story/flags.json", "행", "열", "쉼표")

    def test_utf8_bom_is_fine(self):
        path = self.data / "Game/items.json"
        path.write_bytes(b"\xef\xbb\xbf" + path.read_bytes())
        self.assertEqual(self.run_check().errors, [])

    def test_duplicate_key_is_error(self):
        path = self.data / "Story/text.ko.json"
        text = path.read_text(encoding="utf-8").replace(
            '"enemy_bat.name": "박쥐"', '"enemy_bat.name": "박쥐",\n    "enemy_bat.name": "큰 박쥐"')
        path.write_text(text, encoding="utf-8")
        self.assert_error(self.run_check(), "enemy_bat.name", "두 번")

    def test_missing_core_file(self):
        (self.data / "Game/enemies.json").unlink()
        rep = self.run_check()
        self.assert_error(rep, "Game/enemies.json", "없음")
        self.assert_error(rep, "없는 적 id 'enemy_slime'")

    def test_wrong_version(self):
        self.edit("Story/npcs.json", lambda o: o.update(version=2))
        self.assert_error(self.run_check(), "Story/npcs.json", "형식 버전")

    def test_unknown_file_location_warns(self):
        (self.data / "Story/misc.json").write_text('{"version": 1}', encoding="utf-8")
        self.assert_warning(self.run_check(), "Story/misc.json", "형식에 없는")

    # ---- id

    def test_duplicate_id(self):
        self.edit("Game/items.json", lambda o: o["items"].append(dict(o["items"][0])))
        self.assert_error(self.run_check(), "id가 겹침", "item_potion_small")

    def test_wrong_prefix(self):
        self.edit("Game/enemies.json", lambda o: o["enemies"][1].update(id="bat"))
        self.assert_error(self.run_check(), "'enemy_'로 시작")

    def test_dialogue_file_name_must_match_id(self):
        src = self.data / "Story/dialogue/dlg_elder_thanks.json"
        src.rename(self.data / "Story/dialogue/dlg_elder_bye.json")
        self.assert_error(self.run_check(), "파일 이름과 같아야")

    # ---- 참조

    def test_unknown_reference_suggests_close_id(self):
        self.edit("Story/quests.json", lambda o: o["quests"][0].update(giver="npc_eldr"))
        self.assert_error(self.run_check(), "없는 NPC id 'npc_eldr'", "'npc_elder'인가요")

    def test_dialogue_next_must_exist(self):
        self.edit("Story/dialogue/dlg_elder_report.json",
                  lambda o: o["nodes"][0].update(next="rewrd"))
        self.assert_error(self.run_check(), "없는 노드", "rewrd")

    def test_next_and_choices_together(self):
        def change(o):
            o["nodes"][1]["next"] = "accept"
        self.edit("Story/dialogue/dlg_elder_intro.json", change)
        self.assert_error(self.run_check(), "'next'와 'choices'")

    def test_quest_step_condition_must_exist(self):
        def change(o):
            o["npcs"][0]["dialogues"][1]["if"]["step"] = "deliver"
        self.edit("Story/npcs.json", change)
        self.assert_error(self.run_check(), "없는 단계", "deliver", "hunt, report")

    def test_unknown_condition(self):
        def change(o):
            o["npcs"][0]["dialogues"][0]["if"] = {"level": 3}
        self.edit("Story/npcs.json", change)
        self.assert_error(self.run_check(), "알 수 없는 조건")

    def test_unknown_action_suggests(self):
        def change(o):
            o["nodes"][0]["actions"][0]["type"] = "setflag"
        self.edit("Story/dialogue/dlg_elder_intro.json", change)
        self.assert_error(self.run_check(), "알 수 없는 행동", "'setFlag'인가요")

    def test_speaker_must_be_npc_or_player(self):
        self.edit("Story/dialogue/dlg_elder_thanks.json",
                  lambda o: o["nodes"][0].update(speaker="elder"))
        self.assert_error(self.run_check(), "speaker", "NPC id 또는")

    # ---- 값

    def test_consumable_needs_effect(self):
        self.edit("Game/items.json", lambda o: o["items"][0].pop("effect"))
        self.assert_error(self.run_check(), "소모품에는 'effect'")

    def test_drop_chance_range(self):
        self.edit("Game/enemies.json", lambda o: o["enemies"][0]["drops"][0].update(chance=20))
        self.assert_error(self.run_check(), "chance", "1 이하")

    def test_xp_curve_params(self):
        self.edit("Game/progression.json", lambda o: o["xpCurve"].update(mode="exp"))
        self.assert_error(self.run_check(), "xpCurve", "'mul' 필드가 없음")

    def test_flat_xp_curve_warns(self):
        self.edit("Game/progression.json",
                  lambda o: o.update(xpCurve={"mode": "lin", "base": 50, "inc": 0}))
        self.assert_warning(self.run_check(), "필요한 경험치가 늘지 않음")

    # ---- 경고 (완료를 막지 않음)

    def test_new_enemy_without_name_is_only_warning(self):
        self.edit("Game/enemies.json", lambda o: o["enemies"].append(
            {"id": "enemy_wolf", "hp": 20, "atk": 7, "def": 2, "spd": 6, "exp": 9, "gold": 5}))
        rep = self.run_check()
        self.assertEqual(rep.errors, [])
        self.assert_warning(rep, "enemy_wolf", "이름이 없음")

    def test_flag_read_but_never_set_warns(self):
        self.edit("Story/dialogue/dlg_elder_intro.json", lambda o: o["nodes"][0].pop("actions"))
        self.assert_warning(self.run_check(), "flag_met_elder", "켜는 곳이 없음")

    def test_long_text_warns(self):
        self.edit("Story/dialogue/dlg_elder_thanks.json",
                  lambda o: o["nodes"][0].update(text="가" * 81))
        self.assert_warning(self.run_check(), "81자")

    def test_unreachable_node_warns(self):
        self.edit("Story/dialogue/dlg_elder_waiting.json", lambda o: o["nodes"].append(
            {"id": "lost", "speaker": "narrator", "text": "아무도 오지 않는 노드"}))
        self.assert_warning(self.run_check(), "닿지 않는 노드", "lost")

    def test_dialogue_after_fallback_warns(self):
        self.edit("Story/npcs.json", lambda o: o["npcs"][0]["dialogues"].append({"id": "dlg_elder_thanks"}))
        self.assert_warning(self.run_check(), "나오지 않음")

    def test_placeholder_needs_field(self):
        def change(o):
            o["entries"]["item_potion_small.desc"] = "체력을 {heal} 회복한다."
        self.edit("Story/text.ko.json", change)
        self.assert_warning(self.run_check(), "{heal}", "amount")

    def test_note_fields_are_ignored(self):
        self.edit("Game/items.json", lambda o: o["items"][0].update(_note="메모"))
        rep = self.run_check()
        self.assertEqual((rep.errors, rep.warnings), ([], []))

    # ---- 종료 코드

    def test_exit_codes(self):
        self.assertEqual(self.exit_code(), 0)
        self.edit("Story/flags.json", lambda o: o["flags"].append({"id": "flag_unused", "desc": "안 씀"}))
        self.assertEqual(self.exit_code(), 0)              # 경고만
        self.assertEqual(self.exit_code("--strict"), 1)    # 경고도 실패
        self.edit("Story/quests.json", lambda o: o["quests"][0].update(giver="npc_nobody"))
        self.assertEqual(self.exit_code("--quiet"), 1)     # 오류
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(vd.main(["--data", str(self.tmp / "nope")]), 2)


if __name__ == "__main__":
    unittest.main(verbosity=1)
