#!/bin/zsh
cd "$(dirname "$0")" || exit 1
export NVM_DIR="$HOME/.nvm"; [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
node --import tsx windows.mjs || { [ -z "$NO_BROWSER" ] && { echo; read -k1 '?Press any key to close...'; }; exit 1; }
