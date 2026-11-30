# 1.000 pedidos em novembro (25 s, 16:9)

Vídeo comemorativo feito em **Remotion** (React), com:
- as cores Zissou: coral, azul ardósia e azul-noite sobre fundo claro;
- o ícone Zissou em 3D (contorno original extrudado, @remotion/three);
- o "1.000" em 3D na fonte ZonaPro.

## Gerar
1. `npm ci`
2. `python3 scripts/tts.py` (voz clonada), `python3 scripts/music.py audio/music.mp3 11` e `python3 scripts/mix.py`
3. `cp audio/mix.wav public/mix.wav`
4. `npx remotion render MilPedidos out/mil_pedidos.mp4`. Use o Chromium do ambiente e WebGL por software (swangle), como está em `remotion.config.js`.

Para quadros soltos: `node scripts/stills.mjs out/stills 45,278,700`.

## Roteiro
| Tempo | Tela | Locução |
|---|---|---|
| 0–4 s | Ícone 3D girando; "UM TIME." e "UMA CONQUISTA INCRÍVEL." | "Time, olha o que a gente construiu juntos." |
| 4–7,6 s | "Cada conversa, / cada atendimento, / cada pessoa que fez acontecer…" | "Cada conversa, cada atendimento, cada pessoa que fez acontecer…" |
| 7,7–13 s | "BATEMOS A MARCA HISTÓRICA DE…" surge palavra a palavra, com virada de caixa, enquanto o contador acelera. Às 9,55 s o "1.000" vira 3D na batida, com tremor de câmera, onda de choque, explosão de partículas, raios de luz, brilhos, onda azul e aplausos. Depois, "PEDIDOS EM NOVEMBRO!" | "Batemos a marca histórica de… MIL pedidos em novembro!!!" (take com mais energia) |
| 13–19 s | Cortes rápidos de fotos do time, intercalados com TEM DEDICAÇÃO. / TEM PARCERIA. / TEM VOCÊ. | "Essa conquista tem a dedicação de todas as áreas. E tem um pedaço de cada um de vocês." |
| 19–25 s | Mosaico do time ao fundo, ícone 3D e "ESSA CONQUISTA É NOSSA.", depois "PODE TOCAR A BUZINA, TIME!", a buzina, anéis e confete | "Que orgulho desse time! Pode tocar a buzina… porque essa conquista é nossa!" |

**Fotos:** as 10 fotos reais da reunião de outubro, em `fotos/`. Para incluir mais pessoas, adicione as fotos em `fotos/` e na lista `TEAM` de `src/MilPedidos.jsx`.
