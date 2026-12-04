# Mascote Zissou: protótipo de personagem

O ícone 3D da Zissou vira personagem. Tudo é feito em código: Remotion e three.js, sem IA generativa. Assim o mascote fica idêntico em todos os vídeos e pode ser animado com precisão de quadro.

## O personagem

- **Corpo:** a própria extrusão do ícone (`public/icon_shape.json`), em vinil acetinado de "designer toy". O material tem brilho macio e um sheen quente nas bordas.
- **Olhos:**
  - íris em textura, com fibras radiais, anel âmbar perto da pupila e anel escuro na borda;
  - pálpebras de verdade (superior e inferior) e reflexo de softbox;
  - sombra suave em volta, como se os olhos estivessem encaixados no corpo.
- **Sobrancelhas:** arqueadas e flutuantes. Fazem a maior parte da expressão.
- **Boca:** desenhada a cada quadro a partir de parâmetros (largura, sorriso, abertura, forma), com dentes e língua quando abre.
- **Mãos:** flutuantes, com três dedos e polegar articulados. Fazem punho, apontam e dão joinha.
- **Luz de estúdio:**
  - key quente com sombra suave;
  - fill frio;
  - dois contornos por trás;
  - rebatedor de baixo;
  - tone mapping neutro, que preserva o coral da marca.

## Rig: controles de pose (`N` em `src/Mascote.jsx`)

| Grupo | Parâmetros |
|---|---|
| Pálpebras | `u` (superior, 1 = aberta), `l` (inferior), `lt` (inclinação: + bravo, − triste), `wl`/`wr` (piscadinha), `ew` (olho arregalado) |
| Olhar | `gx`, `gy` (−1 a 1), `pup` (pupila), `heart` (olhos de coração), `arc` (^ ^ alegria), `arcD` (olhos fechados de sono) |
| Sobrancelhas | `by` (altura), `ba` (ângulo), `bl`/`br` (uma só) |
| Boca | `mw` (largura), `mc` (sorriso, + ou −), `mo` (abertura), `mp` (forma), `mup` (lábio de cima), `mr` (giro), `mx` (deslocamento) |
| Corpo | `hop` (pulo em px), `rx`/`ry`/`rz` (giros), `sx`/`sy` (squash e stretch), `zoom`, `blush` |
| Mãos | `hlx`/`hly`/`hlz`/`hlr` e `hrx`/`hry`/`hrz`/`hrr` (posição e giro), `hf`/`hfl` (fechar a mão), `hp` (apontar), `hs` (tamanho) |

Cada reação é uma lista de quadros-chave (`REACT` para o rosto e o corpo, `HANDS` para as mãos). Por cima entram movimentos procedurais (`fx`, `HFX`): respiração, piscadas, balanço, aceno e pulos.

## Reações do protótipo

Olá, feliz, surpreso, pensando (com ideia), confiante (joinha), apaixonado (venda fechada), preocupado, sonolento (hora de testar o colchão) e celebrando (meta batida).

## Como gerar

```
python3 scripts/sfx.py      # efeitos (ElevenLabs)
python3 scripts/music.py    # trilha no tempo das reações (ElevenLabs Music)
python3 scripts/mix.py      # public/mix.wav a -14 LUFS
npx remotion render Mascote out/mascote.mp4
COMP=MascoteMudo node scripts/stills.mjs out/stills 96,177,285   # quadros soltos para revisão
```

## Little Blue (versão final)
- Apresentação falada: composição `LittleBlue` (16,6 s). A versão sem fundo é `LittleBlueAlpha`; as reações sem fundo estão em `PixarAlpha`.
- Áudio: `python3 scripts/lb.py [--gerar]`, com a voz em `audio/lb2/jonas_v2`. Vozes testadas por `scripts/lb_vozes.py`.
- Kit para outros vídeos: `bash scripts/kit.sh` gera `../assets-comuns/little-blue/` (clipes WebM com alfa e poses PNG).
- Entrada no espírito da animação de longa: parâmetros `jx`, `jy` e `q` (deslocamento, pulo e squash apoiado no chão), que não são amortecidos no estilo adulto.
