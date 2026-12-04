#!/usr/bin/env bash
# Kit do Little Blue para reaproveitar em outros vídeos: clipes com fundo transparente (WebM VP9 com alfa) e PNGs.
# Saída em ../assets-comuns/little-blue/. Uso: bash scripts/kit.sh [--prores]   (--prores também gera .mov ProRes 4444 para editores; arquivos grandes, não vão para o git)
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=../assets-comuns/little-blue; mkdir -p "$OUT/clipes" "$OUT/poses" out/seq
render() { [ -d "out/seq/$1" ] && [ "$(ls out/seq/$1 | wc -l)" -ge "$3" ] || npx remotion render "$1" "out/seq/$1" --sequence --image-format=png --frames="$2" --log=error; }
render LittleBlueAlpha 0-497 498
render PixarAlpha 96-1067 972
seqfile() { local f; for w in 3 4 5; do f=$(printf "out/seq/%s/element-%0${w}d.png" "$1" "$2"); [ -f "$f" ] && { echo "$f"; return; }; done; echo "quadro $2 de $1 não encontrado" >&2; return 1; }  # o Remotion ajusta os dígitos ao tamanho da composição
clip() { # nome comp início fim [áudio]
  local n=$1 c=$2 a=$3 b=$4 au=${5:-}; local l=$(mktemp); for ((f=a; f<=b; f++)); do echo "file '$PWD/$(seqfile $c $f)'"; echo "duration 0.0333333"; done > "$l"
  local ai=() am=(); [ -n "$au" ] && ai=(-i "$au") am=(-map 1:a -c:a libopus -b:a 128k -shortest)
  ffmpeg -loglevel error -y -f concat -safe 0 -i "$l" "${ai[@]}" -map 0:v -r 30 -c:v libvpx-vp9 -pix_fmt yuva420p -b:v 0 -crf 28 -row-mt 1 -auto-alt-ref 0 "${am[@]}" "$OUT/clipes/$n.webm"
  if [ "${PRORES:-}" = 1 ]; then ffmpeg -loglevel error -y -f concat -safe 0 -i "$l" "${ai[@]}" -map 0:v -r 30 -c:v prores_ks -profile:v 4444 -pix_fmt yuva444p10le "${am[@]/libopus/pcm_s16le}" "out/prores_$n.mov"; fi
  rm "$l"; echo "ok $n"
}
[ "${1:-}" = --prores ] && PRORES=1
ffmpeg -loglevel error -y -i audio/lb2/voz.wav -af "adelay=3600:all=1,apad,atrim=0:16.6" out/lb_voz_alinhada.wav
clip entrada LittleBlueAlpha 27 107
clip apresentacao_com_voz LittleBlueAlpha 0 497 out/lb_voz_alinhada.wav
i=0; for n in acolhedor satisfeito surpreso analisando confiante encantado atento em-repouso orgulhoso; do a=$((96 + i * 108)); clip "reacao_$n" PixarAlpha $a $((a + 107)); cp "$(seqfile PixarAlpha $((a + 62)))" "$OUT/poses/$n.png"; i=$((i + 1)); done
cp "$(seqfile LittleBlueAlpha 108)" "$OUT/poses/ola.png"; cp "$(seqfile LittleBlueAlpha 72)" "$OUT/poses/pulando.png"
echo pronto
