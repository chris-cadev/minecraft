#!/usr/bin/env bash
# live:apply — unified hot re-apply of live survival state without restart.
# (spec: live-apply). Explicit allowlist only — never Paper global /reload,
# never PlugMan-style jar reloads, never `restart`. Each step verifies its
# own effect via console read-back and aborts naming the failed step.
#
# Steps in order:
#   gamerule   players_sleeping_percentage=$SLEEP_PERCENTAGE (set + query-back)
#   simpletp   simpletp reload
#   graves     graves reload
#   sort       sort reload
#   cjm        cjm reload (CJM auto-reloads; the notice below is the success signal)
#   whitelist  whitelist reload
#
# Survival only by design: no creative:* variant exists and none may be added
# (spec: live-apply / Creative night unchanged). The gamerule step is
# additionally gated on SLEEP_PERCENTAGE (empty means skip).
#
# Discovered success lines (2026-12-10, live labserv001, Paper 26.3;
# recorded in openspec/changes/add-live-apply/tasks.md before hardcoding):
#   Done marker:  "Done (...s)! For help, type \"help\"" (logs/latest.log)
#   graves:       "GravesX reloaded."
#   sort:         "BetterSort » BetterSort configuration reloaded!"
#   cjm:          "It is no longer required to use this command! When configuration
#                  files are changed, they are automatically reloaded."
#   simpletp:     "SimpleTP » Configuration reloaded."
#   whitelist:    "Reloaded the whitelist"
#   gamerule:     "currently set to <PCT>"
#
# Usage: live-apply.sh [--dry-run] [--only <step>] [--help]
#   --dry-run     print the steps that would run, send nothing to the console
#   --only <step> run a single step (gamerule|simpletp|graves|sort|cjm|whitelist);
#                 used by sleep.sh (--only gamerule) and rtp-range.sh (--only simpletp)
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/common.sh"
require_remote_vars

DRY_RUN=0
ONLY=""
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY_RUN=1; shift ;;
    --only)
      shift
      if [ $# -eq 0 ]; then
        echo "error: --only needs a step (gamerule|simpletp|graves|sort|cjm|whitelist)" >&2
        exit 1
      fi
      ONLY="$1"; shift ;;
    --only=*) ONLY="${1#--only=}"; shift ;;
    --help|-h)
      echo "Usage: live-apply.sh [--dry-run] [--only <step>] [--help]"
      echo "Steps (in order): gamerule simpletp graves sort cjm whitelist"
      echo "Never sends global /reload or restart — allowlisted per-plugin reloads only."
      exit 0 ;;
    *)
      echo "error: unknown argument '$1' (usage: live-apply.sh [--dry-run] [--only <step>])" >&2
      exit 1 ;;
  esac
done
case "$ONLY" in
  ""|gamerule|simpletp|graves|sort|cjm|whitelist) ;;
  *) echo "error: unknown step '$ONLY' (want: gamerule|simpletp|graves|sort|cjm|whitelist)" >&2; exit 1 ;;
esac

STEPS_ALL="gamerule simpletp graves sort cjm whitelist"
if [ -n "$ONLY" ]; then
  STEPS="$ONLY"
else
  STEPS="$STEPS_ALL"
fi

# Gamerule target comes from the survival-only gate (empty means skip).
PCT="${SLEEP_PERCENTAGE:-}"

if [ "$DRY_RUN" = 1 ]; then
  for _s in $STEPS; do
    case "$_s" in
      gamerule)
        if [ -z "$PCT" ]; then
          echo "(dry-run: skip gamerule — SLEEP_PERCENTAGE unset/empty, sends nothing)"
        else
          echo "(dry-run: would send 'gamerule players_sleeping_percentage $PCT' + query-back to tmux '$TMUX_SESSION' on $LABSERV_USER@$LABSERV_HOST)"
        fi
        ;;
      simpletp) echo "(dry-run: would send 'simpletp reload' to tmux '$TMUX_SESSION' on $LABSERV_USER@$LABSERV_HOST + verify)" ;;
      graves) echo "(dry-run: would send 'graves reload' to tmux '$TMUX_SESSION' on $LABSERV_USER@$LABSERV_HOST + verify)" ;;
      sort) echo "(dry-run: would send 'sort reload' to tmux '$TMUX_SESSION' on $LABSERV_USER@$LABSERV_HOST + verify)" ;;
      cjm) echo "(dry-run: would send 'cjm reload' to tmux '$TMUX_SESSION' on $LABSERV_USER@$LABSERV_HOST + verify)" ;;
      whitelist) echo "(dry-run: would send 'whitelist reload' to tmux '$TMUX_SESSION' on $LABSERV_USER@$LABSERV_HOST + verify)" ;;
    esac
  done
  exit 0
fi

if ! ssh_remote "tmux has-session -t '=$TMUX_SESSION' 2>/dev/null" >/dev/null 2>&1; then
  echo "error: tmux session '$TMUX_SESSION' is not running. Start it first: mise run start" >&2
  exit 1
fi

# console_step <name> <send-command> <sleep-secs> <capture-lines> <grep-pattern>
# Sends one allowlisted console command, captures the pane with newlines
# stripped, and aborts naming the step when the pattern is absent.
console_step() {
  local name="$1" cmd="$2" wait_secs="$3" cap_lines="$4" pattern="$5" out flat
  out="$(ssh_remote "tmux send-keys -t '=$TMUX_SESSION:' '$cmd' C-m; sleep $wait_secs; tmux capture-pane -p -t '=$TMUX_SESSION:' -S -$cap_lines")" || {
    echo "error: live:apply step '$name' failed to reach the console." >&2
    exit 1
  }
  flat="$(printf '%s' "$out" | tr -d '\n')"
  if printf '%s' "$flat" | grep -qE "$pattern"; then
    printf '%s\n' "$out" | tail -3
    echo "live:apply: step '$name' confirmed."
  else
    echo "error: live:apply step '$name' could not confirm its effect (expected /$pattern/)." >&2
    printf '%s\n' "$out" | tail -8 >&2
    exit 1
  fi
}

for _s in $STEPS; do
  case "$_s" in
    gamerule)
      if [ -z "$PCT" ]; then
        echo "live:apply: skip gamerule — SLEEP_PERCENTAGE unset/empty (survival gate), sends nothing."
        continue
      fi
      # Set, then query back and match only the query's answer line — never
      # the echoed command line (it also contains the value). MC 26.x renamed
      # gamerules to snake_case; the pane wraps long lines, so newlines are
      # stripped before matching (same pattern as sleep.sh).
      gout="$(ssh_remote "tmux send-keys -t '=$TMUX_SESSION:' 'gamerule players_sleeping_percentage $PCT' C-m; sleep 1; tmux send-keys -t '=$TMUX_SESSION:' 'gamerule players_sleeping_percentage' C-m; sleep 2; tmux capture-pane -p -t '=$TMUX_SESSION:' -S -10")" || {
        echo "error: live:apply step 'gamerule' failed to reach the console." >&2
        exit 1
      }
      gflat="$(printf '%s' "$gout" | tr -d '\n')"
      if printf '%s' "$gflat" | grep -qE "currently set to $PCT([^0-9]|$)"; then
        printf '%s\n' "$gout" | tail -3
        echo "live:apply: step 'gamerule' confirmed (players_sleeping_percentage=$PCT)."
      else
        echo "error: live:apply step 'gamerule' could not confirm players_sleeping_percentage=$PCT." >&2
        printf '%s\n' "$gout" | tail -8 >&2
        exit 1
      fi
      ;;
    simpletp) console_step "simpletp" "simpletp reload" 4 12 "SimpleTP.*Configuration reloaded\\." ;;
    graves) console_step "graves" "graves reload" 5 15 "GravesX reloaded\\." ;;
    sort) console_step "sort" "sort reload" 3 12 "BetterSort.*configuration reloaded!" ;;
    cjm) console_step "cjm" "cjm reload" 3 12 "It is no longer required to use this command" ;;
    whitelist) console_step "whitelist" "whitelist reload" 3 12 "Reloaded the whitelist" ;;
  esac
done

echo "live:apply OK: steps [$STEPS] confirmed on survival (tmux '$TMUX_SESSION')."
