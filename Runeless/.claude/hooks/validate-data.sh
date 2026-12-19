#!/usr/bin/env bash
# TaskCompleted 훅: 게임 데이터 검사에서 오류가 나오면 작업을 끝내지 못하게 막는다.
# exit 2 = 완료를 막고 stderr를 그 팀원에게 돌려준다. 그 밖의 경우(통과, Python 없음,
# 검사기 자체 문제)는 막지 않는다. 설정은 .claude/settings.json 의 hooks.

cd "$(dirname "$0")/../.." 2>/dev/null || exit 0
[ -f Tools/validate_data.py ] || exit 0

for py in "py -3" python3 python; do
  # Windows의 python 바로가기(설치 안 됨)는 여기서 걸러진다
  if $py -c "import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)" >/dev/null 2>&1; then
    $py Tools/validate_data.py --quiet 1>&2
    rc=$?
    if [ "$rc" -eq 1 ]; then
      echo "데이터 검사에서 오류가 나와 작업을 끝낼 수 없어요. 위 오류를 고친 뒤 다시 끝내세요. 형식: Docs/DataFormat.md" >&2
      exit 2
    fi
    exit 0
  fi
done

echo "[validate-data] Python 3을 찾지 못해 데이터 검사를 건너뛰었어요." >&2
exit 0
