#!/usr/bin/env bash
# Bootstrap CUDA worker: venv, torch, bandit-v2 clone, one checkpoint download.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
CHECKPOINT="${1:-multi}"
PROFILE="$ROOT/profiles/bandit-v2-${CHECKPOINT}.yaml"
python3 -m venv .venv
source .venv/bin/activate
pip install -U pip
pip install torch torchaudio soundfile pyyaml jsonschema numpy scipy
if [[ ! -d vendor/bandit-v2 ]]; then
  git clone https://github.com/kwatcharasupat/bandit-v2 vendor/bandit-v2
fi
export BANDIT_V2_ROOT="$ROOT/vendor/bandit-v2"
mkdir -p "$BANDIT_V2_ROOT/weights"
case "$CHECKPOINT" in
  multi)
    FILE=checkpoint-multi.ckpt
    MD5=fea2868787551b0cff36cfcf7c3622a3
    ;;
  eng)
    FILE=checkpoint-eng.ckpt
    MD5=9b74787e7f752709ce986ba1b1ac29a9
    ;;
  *)
    echo "unknown checkpoint key: $CHECKPOINT"; exit 1
    ;;
esac
DEST="$BANDIT_V2_ROOT/weights/$FILE"
if [[ ! -f "$DEST" ]]; then
  curl -L -o "$DEST" "https://zenodo.org/records/12701995/files/$FILE"
fi
ACTUAL=$(md5sum "$DEST" | awk '{print $1}')
if [[ "$ACTUAL" != "$MD5" ]]; then
  echo "md5 mismatch for $FILE"; exit 1
fi
echo "bootstrap ok checkpoint=$CHECKPOINT BANDIT_V2_ROOT=$BANDIT_V2_ROOT"
