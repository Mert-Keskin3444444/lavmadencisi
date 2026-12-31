#!/bin/bash
# Siteyi yayınlar. Alan adı alındıktan sonra site iki depodan birden yayında durur:
#   yeni depo ("yeni" uzağı): alan adının gösterdiği yer, CNAME dosyası yalnız burada
#   eski depo ("origin"): github.io adresi. Oraya CNAME KOYMA: GitHub eski adresi yönlendirir, tarayıcılardaki kayıtlar okunamaz olur
# Kullanım: bash tools/yayinla.sh [dal]     (dal verilmezse şu anki commit). DENE=1 yalnız ne yapacağını gösterir, YENI=1 yalnız yeni depoya gönderir
set -euo pipefail
cd "$(dirname "$0")/.."
c=$(git rev-parse "${1:-HEAD}")
ad=$(git show "$c:oyun/src/tasi.js" | sed -n "s/.*NEW = '\([^']*\)'.*/\1/p")
it() { if [ -n "${DENE:-}" ]; then echo "git push $*"; else git push "$@"; fi; }
if git ls-tree --name-only "$c" | grep -qx CNAME; then echo "Bu dalda CNAME var, eski depoya gidemez"; exit 1; fi
git fetch -q origin main
git merge-base --is-ancestor origin/main "$c" || { echo "Önce origin/main ile birleştir"; exit 1; }
if [ -n "$ad" ]; then
  git remote get-url yeni >/dev/null 2>&1 || { echo "Yeni depo bağlı değil: git remote add yeni https://github.com/Mert-Keskin3444444/lava-miner-site"; exit 1; }
  # aynı dosyalar + CNAME, yeni deponun gh-pages dalının üstüne
  export GIT_INDEX_FILE; GIT_INDEX_FILE=$(mktemp -u)
  git read-tree "$c"; git update-index --add --cacheinfo "100644,$(printf '%s\n' "$ad" | git hash-object -w --stdin),CNAME"
  agac=$(git write-tree); rm -f "$GIT_INDEX_FILE"; unset GIT_INDEX_FILE
  ust=(); if git fetch -q yeni gh-pages 2>/dev/null; then ust=(-p "$(git rev-parse FETCH_HEAD)"); fi
  y=$(git log -1 --format=%B "$c" | git commit-tree "$agac" "${ust[@]}")
  it yeni "$y:refs/heads/gh-pages" # önce yeni adres: eski adres oyuncuyu oraya yollar, oradaki sürüm geride kalmasın
fi
[ -n "${YENI:-}" ] || it origin "$c:refs/heads/main" "$c:refs/heads/gh-pages"
