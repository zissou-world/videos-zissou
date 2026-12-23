# Natal 2026 · Mensagem para o time

**Formato:** 1min10s · 16:9 · 1920×1080 · 30 fps.

**Ferramentas:**
- Remotion + @remotion/three.
- Narração com a voz clonada da casa, lida com calma.
- Quatro cenas de cinema novas no Higgsfield: a janela da casa, o abraço, a ceia e o sono. Pessoas fictícias. Juntam-se às cenas da campanha de Natal (atendimento, embrulho e sofá).
- Trilha original (ElevenLabs Music) com caixinha de música, piano, celesta, sinos e cordas, que cresce até o "Feliz Natal".
- Efeitos de Natal da campanha.
- Mix a −14 LUFS.

## A história, uma noite
| Tempo | Cena | Na tela |
|---|---|---|
| 0:00 | Céu | Lua e estrelas. A câmera desce até uma vila 3D. "Time," |
| 0:05 | A vila acende | A casa do centro acende primeiro; depois as janelas se acendem em onda, de dentro para fora. "em cuidar das **noites** de tantas pessoas." |
| 0:10 | Entrar na janela | A câmera entra pela janela acesa, e a janela vira o atendimento na loja. |
| 0:12 | O cuidado | Atendimento, detalhe do embrulho e a manta no sofá, com legenda. |
| 0:20 | Título | Clarão quente. Enfeites 3D (coral, azul, dourado, creme e prata) e bokeh. "Neste Natal, chegou a hora de **cuidar da nossa noite.**" |
| 0:25 | Abraço e ceia | O ícone Zissou se abre como janela para o abraço; depois a ceia em família. |
| 0:34 | A casa | A casa iluminada encolhe até virar a janela da vila, e a câmera mostra a vila inteira acesa. "esteja também na casa de **cada um de vocês.**" |
| 0:41 | Lembranças | A mãe cobre a filha que dorme. A cena vira uma foto, e as outras cenas chegam como fotos. "**lembranças felizes.**" |
| 0:49 | Agradecimento | O ícone Zissou 3D surge na luz, com enfeites e presentes azul-marinho com fita prata. |
| 0:58 | Feliz Natal | As faixas de cinema se abrem, com um clarão dourado. "**Feliz Natal** para vocês e suas famílias!" |
| 1:02 | Assinatura | "Com carinho," e o logo Zissou com brilho. |

## Arquivos
- `scripts/tts.py`: narração. A última fala é gravada numa tomada só: `scripts/split_fim.py` separa "Feliz Natal…" e "Com carinho, Zissou", porque a frase curta sozinha não saía bem pronunciada.
- `scripts/timing.py`: grava `src/timing.json`, com o início de cada fala e a duração total.
- `scripts/music.py`: trilha, com seções no tempo das falas.
- `scripts/events.mjs`: grava `audio/events.json`, os tempos das cenas usados no mix.
- `scripts/mix.py`: grava `public/mix.wav`.
- `public/clips/`:
  - `c1`–`c4`: cenas novas do Higgsfield, ampliadas para 1080p.
  - `v*`: cenas da campanha de Natal.
- `public/img/`: quadros usados nas fotos de lembrança.
- `ref/`: originais do Higgsfield. Não vai para o git.

## Como refazer
1. `python3 scripts/tts.py && python3 scripts/split_fim.py && cp audio/vo/n?.json src/vo/`
2. `python3 scripts/timing.py`
3. `python3 scripts/music.py audio/music.mp3 11`
4. `node scripts/events.mjs && python3 scripts/mix.py`
5. `npx remotion render Filme out/natal.mp4`

   Quadros soltos: `COMP=FilmeMudo node scripts/stills.mjs out/stills 300,900`.
