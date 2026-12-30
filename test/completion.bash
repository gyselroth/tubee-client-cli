#!/usr/bin/env bash
# Run from the repository root after building tubectl.
set -e
source <(node build/main.js completion bash)
complete -p tubectl >/dev/null

check() {
  local expected=$1
  shift
  COMP_WORDS=(tubectl "$@")
  COMP_CWORD=$#
  _tubectl
  if [[ ${COMPREPLY[*]} != "$expected" ]]; then
    echo "For ${COMP_WORDS[*]} expected '$expected', got '${COMPREPLY[*]}'" >&2
    exit 1
  fi
}

check get ge
check bash completion b
check --context --cont
check namespaces get names
check ns get ns
check --watch get ns --wat
check --watch get namespaces example --wat
check collections --context get get coll
check '' --context ''
check '' get ns --output ''
check '' delete ns --wat
check '' get ns -- --wat
check '' 'g*'
