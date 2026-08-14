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

# regenerate the PWA icon set into public/
icons:
    npm run icons

# deploy = push to main; .github/workflows/deploy.yml publishes to Pages
deploy:
    #!/usr/bin/env bash
    set -eu
    if [ "$(git rev-parse --abbrev-ref HEAD)" != "main" ]; then
      echo "deploys run from main — you are on $(git rev-parse --abbrev-ref HEAD)" >&2
      exit 1
    fi
    git push -u origin main
    echo "pushed; watch the run in the repo's Actions tab"

# serve the production build locally (sanity-check before deploying)
preview: build
    npx esbuild --servedir=dist --serve=127.0.0.1:8001
