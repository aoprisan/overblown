set shell := ["bash", "-uc"]

# The build logic lives in package.json scripts so the project also works
# without `just` installed (npm run check / dev / build).

default:
    @just --list

# install deps
setup:
    npm install

# typecheck + bundle + sim purity (the "am I done" gate)
check:
    npm run check

# dev server with rebuild-on-request
dev:
    #!/usr/bin/env bash
    set -eu
    npm run dev

# production build
build:
    npm run build

# deploy dist/ to gh-pages branch
deploy: build
    #!/usr/bin/env bash
    set -eu
    origin="$(git remote get-url origin)"
    cd dist
    rm -rf .git
    git init -q
    git add -A
    git commit -qm "deploy $(date -u +%Y%m%dT%H%M%S)"
    git push -f "$origin" HEAD:gh-pages
    echo "deployed to gh-pages"
