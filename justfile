set shell := ["bash", "-uc"]

default:
    @just --list

# install deps
setup:
    npm install

# typecheck + bundle (the "am I done" gate)
check:
    npx tsc --noEmit
    just build
    @! grep -rnE 'Math\.random|Date\.now' src/sim/ || (echo "sim purity violation" && exit 1)

# dev server with rebuild-on-change
dev:
    npx esbuild src/main.ts --bundle --outdir=dist --servedir=dist --serve=127.0.0.1:8000 &
    cp -r public/* dist/ 2>/dev/null || true
    wait

# production build
build:
    rm -rf dist && mkdir -p dist
    npx esbuild src/main.ts --bundle --minify --outdir=dist
    cp -r public/* dist/

# deploy dist/ to gh-pages branch
deploy: build
    cd dist && git init -q && git add -A && git commit -qm "deploy $(date -u +%Y%m%dT%H%M%S)" \
      && git push -f "$(git -C .. remote get-url origin)" HEAD:gh-pages
    @echo "deployed to gh-pages"
