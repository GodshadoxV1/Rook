#!/bin/bash
# pages.sh <folder>: the pages of the site that a program carries, the same as for the computers. Without the whole Stockfish: a phone would run out of memory
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p "$1"
cp -R index.html stockfish.js stockfish-licence.txt mesure.js inter* dessins* icon-*.png marbre tetes pieces "$1/"
