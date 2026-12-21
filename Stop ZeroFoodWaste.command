#!/bin/zsh
cd "$(dirname "$0")" || exit 1
[ -d LocalData ] && echo stop > LocalData/stop.request
echo "Stop requested."
