#!/bin/sh
# Cor de cinema única para todas as cenas: sombras frias, luzes quentes, leve brilho (bloom). public/broll -> public/broll_g
G="eq=contrast=1.07:saturation=0.9:gamma=0.98,colorbalance=rs=-0.05:gs=-0.01:bs=0.07:rm=0.01:gm=0:bm=-0.01:rh=0.06:gh=0.02:bh=-0.05,split[a][b];[b]curves=all='0/0 0.62/0 1/1',gblur=sigma=28[g];[a][g]blend=all_mode=screen:all_opacity=0.32,format=yuv420p"
for f in public/broll/*.mp4; do o=public/broll_g/$(basename $f); [ -f "$o" ] && continue
  ffmpeg -v error -y -i "$f" -filter_complex "[0:v]$G" -an -c:v libx264 -crf 14 -preset medium "$o" && echo "$o"; done
