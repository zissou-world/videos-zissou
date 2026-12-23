# Natal 2026 · Mensagem para o time

**Edição premium (v2):**
- **Visual:** claro, no padrão de comerciais de alto padrão. Muito branco e creme, azul-marinho e dourado-champanhe só como detalhe.
- **Bairro:** a vila 3D deu lugar a uma fotografia 4K de um bairro de alto padrão ao entardecer (Higgsfield), em duas versões, apagada e acesa.
  - A câmera é virtual: desce do céu, aproxima e entra pela janela da sala da casa principal.
  - As luzes acendem a partir dessa casa.
- **Passagens:** a maioria das trocas de cena abre de dentro do ícone Zissou, com um brilho dourado suave.
- **Cenas refeitas:** abraço, ceia e sono, em casas claras e sofisticadas.
- **Árvore de ícones:** no agradecimento, uma árvore de Natal feita de ícones Zissou 3D, com o ícone dourado como estrela. Ela fica até a assinatura.
- **Textos maiores** para telão. As legendas são de 44 px.
- **Enfeites e ícone:** os enfeites são de pérola, champanhe, azul-marinho e prata. O ícone é de pérola, com sombra suave.

**Formato:** 1min10s · 16:9 · 1920×1080 · 30 fps.

**Ferramentas:**
- Remotion + @remotion/three.
- Narração com a voz clonada da casa, lida com calma.
- Cenas de cinema do Higgsfield, todas com pessoas fictícias:
  - novas: o abraço, a ceia e o sono;
  - da campanha de Natal: atendimento, embrulho e sofá.
- Trilha original (ElevenLabs Music) com caixinha de música, piano, celesta, sinos e cordas, que cresce até o "Feliz Natal".
- Efeitos de Natal da campanha.
- Mix a −14 LUFS.

## A história, uma noite
| Tempo | Cena | Na tela |
|---|---|---|
| 0:00 | Céu | Céu de fim de tarde com a lua. A câmera desce até o bairro. "Time," |
| 0:05 | O bairro acende | A casa principal acende primeiro; depois a luz se espalha pelo bairro. "em cuidar das **noites** de tantas pessoas." |
| 0:10 | Entrar na janela | A câmera entra pela janela acesa, e a janela vira o atendimento na loja. |
| 0:12 | O cuidado | Atendimento, detalhe do embrulho e a manta no sofá, com legenda. Cada cena abre de dentro do ícone Zissou. |
| 0:20 | Título | Clarão quente. Enfeites 3D (pérola, champanhe, azul-marinho e prata) em fundo branco. "Neste Natal, chegou a hora de **cuidar da nossa noite.**" |
| 0:25 | Abraço e ceia | O ícone Zissou se abre como janela para o abraço; depois a ceia em família. |
| 0:34 | A casa | A ceia encolhe até virar a janela da casa, e a câmera se afasta até mostrar o bairro inteiro aceso. "esteja também na casa de **cada um de vocês.**" |
| 0:41 | Lembranças | A mãe cobre a filha que dorme. A cena vira uma foto, e as outras cenas chegam como fotos. "**lembranças felizes.**" |
| 0:49 | Agradecimento | Uma árvore de Natal se monta, fileira por fileira, com ícones Zissou 3D de pérola, champanhe, azul-marinho e prata, com luzinhas em espiral. O ícone dourado pousa no topo como estrela. |
| 0:58 | Feliz Natal | As faixas creme se abrem, com um clarão dourado. "**Feliz Natal** para vocês e suas famílias!" |
| 1:02 | Assinatura | "Com carinho," e o logo Zissou com brilho. |

## Arquivos
- `scripts/tts.py`: narração. A última fala é gravada numa tomada só: `scripts/split_fim.py` separa "Feliz Natal…" e "Com carinho, Zissou", porque a frase curta sozinha não saía bem pronunciada.
- `scripts/timing.py`: grava `src/timing.json`, com o início de cada fala e a duração total.
- `scripts/music.py`: trilha, com seções no tempo das falas.
- `scripts/events.mjs`: grava `audio/events.json`, os tempos das cenas usados no mix.
- `scripts/mix.py`: grava `public/mix.wav`.
- `public/clips/`:
  - `c2`–`c4`: abraço, ceia e sono, do Higgsfield, ampliadas para 1080p.
  - `v*`: cenas da campanha de Natal.
- `public/img/`:
  - `bairro_off.jpg` e `bairro_on.jpg`: o bairro em 4K, apagado e aceso.
  - os demais: quadros usados nas fotos de lembrança.
- `ref/`: originais do Higgsfield. Não vai para o git.

## Como refazer
1. `python3 scripts/tts.py && python3 scripts/split_fim.py && cp audio/vo/n?.json src/vo/`
2. `python3 scripts/timing.py`
3. `python3 scripts/music.py audio/music.mp3 11`
4. `node scripts/events.mjs && python3 scripts/mix.py`
5. `npx remotion render Filme out/natal.mp4`

   Quadros soltos: `COMP=FilmeMudo node scripts/stills.mjs out/stills 300,900`.
