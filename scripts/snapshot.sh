#!/bin/bash
set -euo pipefail
git ls-files -z -- '*.js' '*.css' '*.html' 'package*.json' features.json version.json CHANGELOG.md releases snake.webp portraits sounds mobile scripts k8s ':!analysis' ':!docs' ':!index.html' |
 LC_ALL=C sort -z | tar --null --no-recursion --mtime=@0 --owner=0 --group=0 -cf - -T -
