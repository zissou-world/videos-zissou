# Little Blue, o mascote da Zissou

O Little Blue é o ícone 3D da Zissou transformado em personagem. Use nos momentos em que a marca fala com o time ou com o cliente de forma próxima: aberturas, viradas de assunto, comemorações e encerramentos.

Ele é feito em código (Remotion + three.js), não em IA generativa. Por isso fica idêntico em todos os vídeos. O projeto-fonte está em `mascote-zissou/`.

## O que tem nesta pasta

| Arquivo | O que é | Duração |
|---|---|---|
| `Little_Blue_Apresentacao.mp4` | Vídeo final de apresentação, com fundo, legenda, trilha e cartela | 16,6 s |
| `clipes/entrada.webm` | Entrada: espia pela borda, dois pulos, derrapa e olha para a câmera | 2,7 s |
| `clipes/apresentacao_com_voz.webm` | A apresentação inteira só com o personagem e a voz, sem fundo | 16,6 s |
| `clipes/reacao_*.webm` | 9 reações: acolhedor, satisfeito, surpreso, analisando, confiante, encantado, atento, em-repouso, orgulhoso | 3,6 s cada |
| `vozes_comparacao.mp3` | As 4 vozes testadas dizendo a mesma fala | 48 s |
| `poses/*.png` | Quadros parados com fundo transparente (uma pose por reação, mais "ola" e "pulando") | |

- Os `.webm` têm **fundo transparente** (VP9 com canal alfa). Funcionam direto no Remotion, no HyperFrames, em páginas web e no After Effects e Premiere.
- O personagem fica centralizado em 1920×1080, com a sombra no chão. Para usar menor ou de lado, escale e posicione o clipe no vídeo de destino.
- Para editores que não leem alfa em WebM, gere `.mov` ProRes 4444: `cd mascote-zissou && bash scripts/kit.sh --prores`. Os arquivos saem em `mascote-zissou/out/` e são grandes, então não vão para o git.

## Guia do personagem

**Visual**
- Corpo branco "porcelana" com a textura do tecido dos nossos colchões: matelassê com o "Z" cinza em cada ponto.
- Olhos com íris azul, sobrancelhas finas e boca pequena.
- **Proporção sagrada:** o Little Blue mantém sempre a mesma proporção do ícone da Zissou. Nada de squash and stretch, achatar, esticar ou escalar só um eixo. Pode: mover, girar, pular e aproximar a câmera (zoom uniforme). No código isso está travado em `applyPose` (`pivot.scale` sempre 1).
- Acessórios (como a sirene) ficam encaixados no corpo, nunca flutuando.
- Objetos de produto seguem a foto real. Exemplo: o travesseiro é de cetim branco liso, com faixa lateral, vivo nas costuras, zíper e o ícone bordado em cima. Não usa matelassê. Foto de referência: `../produtos/travesseiro_referencia.jpg`.
- Estilo adulto, nível Pixar: movimento contido, sem mãos, sem bochechas coradas e sem olhos de coração. Os clientes da Zissou são premium, então nada infantil.
- Fundo preferido: azul-noite `#0B111D`, com feixe de luz de cima e brilho coral no chão.
- Cores de apoio: coral `#E4796F` e títulos em `#F3F1EE`. Em fundo creme o branco perde força; prefira o azul-noite ou o coral.

**Voz**
- ElevenLabs, voz **Jonas** (`IGmfzACCDHYu8YfQJuVi`, biblioteca: jovem, brasileiro, de animação).
- Modelo `eleven_multilingual_v2`, `language_code: pt`. Ajustes: stability 0.32, similarity 0.8, style 0.55, speaker boost ligado.
- Escreva **"Little Blue" em inglês, como está**. A grafia aportuguesada ("Lítou") fazia a voz falar em português.
- Escreva **"Ziçu"** no lugar de "Zissou" para a voz pronunciar certo.
- Confira sempre com transcrição: o trecho do nome em inglês deve voltar como "Little Blue".
- Outras vozes testadas: `vozes_comparacao.mp3`, nesta ordem: Jonas (a escolhida), Jonas no modelo v3, Zel e Nikolas.

**Fala de apresentação**
> Olá! Eu sou o Little Blue, o mascote da Zissou. Sou feito do mesmo tecido dos nossos colchões... pra deixar o seu dia mais leve. Prazer!

## Como fazer uma fala nova

Fala nova pede coreografia nova: os olhares, a boca e a câmera são marcados palavra por palavra. O caminho é o mesmo da apresentação.
1. Gere a voz com tempos por letra: `python3 scripts/lb_vozes.py "texto da fala"`. Testa as vozes e confere a pronúncia; use a do Jonas.
2. Aponte `VOZ` em `scripts/lb.py` para o arquivo novo e rode `python3 scripts/lb.py --gerar`. Isso cria `src/lb.json`, a trilha, os efeitos e `public/lb_mix.wav`.
3. Ajuste a coreografia em `REACT.lb` (`src/Mascote.jsx`). As marcas usam as palavras da fala, por exemplo `LW('Prazer')`.
4. Renderize: `npx remotion render LittleBlue out/lb.mp4`. A versão sem fundo é `LittleBlueAlpha`.
