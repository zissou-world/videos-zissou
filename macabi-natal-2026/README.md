# Macabi Holambra · Feliz Natal (Stories)

Vídeo vertical para Stories (9:16, 1080×1920, 12 s, 30 fps).

No campo de futebol à noite, com os refletores desfocados ao fundo, uma árvore de Natal se monta com escudos do Macabi Holambra:
- os escudos são 3D, com espessura, e bolas de futebol enfeitam a árvore;
- o escudo maior pousa no topo como estrela, com um brilho, e as luzinhas acendem em espiral;
- ao pé da árvore ficam presentes e uma bola de futebol;
- por fim entra o texto "O Macabi Holambra deseja a todos um Feliz Natal".

## Como foi feito

**O escudo**
- É o arquivo enviado (`public/img/macabi.png`), aplicado sem luz, reflexo nem filtro: as cores e o desenho ficam idênticos ao original, dos dois lados.
- O volume vem só da espessura da moeda, com a lateral no azul do próprio escudo.

**Imagens geradas no Higgsfield**
- O fundo do campo à noite.
- A fotografia dos presentes e da bola, recortada (`public/img/presentes.png`).
- As bolinhas da árvore usam a mesma bola dessa foto (`public/img/bola.png`), para terem luz e textura reais.

**Montagem e som**
- Montagem: Remotion + three.js.
- Trilha original: ElevenLabs Music, `scripts/music.py`.
- Mix: `scripts/mix.py`, a −14 LUFS.

## Refazer

```
python3 scripts/music.py audio/music.mp3 3
python3 scripts/mix.py
npx remotion render Filme out/stories.mp4
```

## Entrega

`entregas/Macabi_Holambra_Feliz_Natal_Stories.mp4` (fora do git)
