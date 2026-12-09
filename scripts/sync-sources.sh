#!/usr/bin/env bash
# Copies the source-design renders (pajarito-master-workspace/design-sources/renders, made from
# Stitch, Magic Patterns and MagicPath) into public/sources/<variant>/<screen>@<desktop|mobile>.png,
# with one naming scheme so the compare view can line them up with the branch screenshots.
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/variants.sh
SRC="${RENDERS_DIR:-$PAJARITO_ROOT/pajarito-master-workspace/design-sources/renders}"
DST=public/sources
rm -rf "$DST"

put() { # variant from to
  [[ -f "$SRC/$1/$2" ]] || { echo "missing $1/$2" >&2; return 1; }
  mkdir -p "$DST/$1" && cp "$SRC/$1/$2" "$DST/$1/$3"
}

for v in stitch-a stitch-b stitch-c; do
  put $v explore@1440.png explore@desktop.png
  put $v explore@390.png explore@mobile.png
done
for v in stitch-a stitch-c; do put $v hybrid-sidebar@1440.png hybrid-sidebar@desktop.png; done

for c in fluid-command quiet-data pacific-native; do
  v=magicpatterns-$c
  put $v explore@1280.png explore@desktop.png
  put $v explore-mobile@390.png explore@mobile.png
  for s in my-demands demand-new proposals connections notifications profile; do put $v $s@1280.png $s@desktop.png; done

  v=magicpath-$c
  put $v explore@1440.png explore@desktop.png
  put $v explore@390.png explore@mobile.png
  put $v explore-detail@1440.png demand-detail@desktop.png
  put $v explore-detail@390.png demand-detail@mobile.png
  put $v explore@preview.png preview@desktop.png
  for s in explore-light filters-modal proposal-modal; do
    put $v $s@1440.png $s@desktop.png
    put $v $s@390.png $s@mobile.png
  done
done
# Liquid Glass (Magic Patterns, Azul): its own export folder, one render per frame and viewport.
LG="${LG_RENDERS_DIR:-$PAJARITO_ROOT/pajarito-master-workspace/design-sources/magicpatterns-liquid-glass/renders}"
lg() { # frame screen
  for w in desktop mobile; do
    [[ -f "$LG/$1@$w.png" ]] || { echo "missing liquid-glass $1@$w" >&2; continue; }
    mkdir -p "$DST/liquid-glass" && cp "$LG/$1@$w.png" "$DST/liquid-glass/$2@$w.png"
  done
}
for w in desktop mobile; do mkdir -p "$DST/liquid-glass" && cp "$LG/app-explorar@$w-selected-none.png" "$DST/liquid-glass/explore@$w.png"; done
lg app-inicio dashboard; lg app-detalle-de-pedido demand-detail; lg app-publicar-pedido demand-new
lg app-mis-pedidos my-demands; lg app-propuestas proposals; lg app-conexiones connections
lg app-detalle-de-conexion connection-detail; lg app-notificaciones notifications; lg app-perfil profile
lg app-configuracion settings; lg publico-landing landing; lg publico-ingresar login
echo "sources: $(find "$DST" -name '*.png' | wc -l | tr -d ' ') files in $DST"
