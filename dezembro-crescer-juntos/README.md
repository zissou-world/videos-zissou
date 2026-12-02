# Dezembro, vamos crescer juntos · série diária (30 episódios)

Vídeos horizontais de cerca de 1 minuto, exibidos toda manhã. Cada episódio celebra o dia anterior e motiva o time para o novo dia.
**Ferramentas:** Remotion + @remotion/three, voz clonada do Marcio, trilha original (ElevenLabs) e cenas cinematográficas do Higgsfield.

## Identidade fixa da série (igual em todos os episódios)
- **Abertura:** o ícone Zissou 3D entra do fundo, com flare. Depois vem "DEZEMBRO · VAMOS CRESCER JUNTOS", o título do episódio e o selo "EPISÓDIO NN/30".
- **Cores Zissou** (coral, azul ardósia e azul-noite):
  - palco claro para os números;
  - cenas de loja e cidade com tarjas de cinema e desfoque de profundidade;
  - flares de luz quente nos cortes.
- **Marcador de capítulos:** 30 bolinhas, com as concluídas em coral e a de hoje pulsando em dourado.
- **Cartão final:** "DEZEMBRO · EPISÓDIO NN/30", "O melhor de crescer é crescer juntos.", logo Zissou, o marcador e "AMANHÃ, MAIS UM CAPÍTULO DA NOSSA HISTÓRIA."
- **Som:** trilha cerca de 18 dB abaixo da voz em cada fala, buzina Zissou no "Bora vender!" e −14 LUFS.

## Como fazer o próximo episódio
1. Copie `episodios/ep01.json` para `episodios/ep02.json`. Troque `ep`, `titulo` e as falas, escrevendo os números por extenso e "Ziçu" no lugar de Zissou.
2. `python3 scripts/tts.py ep02` e `python3 scripts/stt.py ep02`, que confere a pronúncia.
3. `python3 scripts/cues.py ep02`, que grava `src/ep.json`.
4. `python3 scripts/music.py audio/ep02_music.mp3 <seed>`. Ajuste as seções `B` ao tempo do episódio.
5. `python3 scripts/mix.py ep02 && cp audio/ep02_mix.wav public/mix.wav`.
6. Ajuste as cenas de `src/Episodio.jsx` ao novo roteiro. Cada cena usa as palavras da fala (`Wl('s3', 'palavra')`).
7. `npx remotion render Episodio out/ep02.mp4`.

## Cenas disponíveis em `public/broll/` (todas geradas por IA)
- `sp_amanhecer` · amanhecer sobre São Paulo
- `maos_time` · mãos do time se unindo
- `h1_amanhecer` · loja amanhecendo
- `h2_travesseiros` · mãos arrumando travesseiros
- `h3_chegada` · casal chegando pelo corredor do shopping
- `h4_black` · loja cheia
- `h5_aperto` · aperto de mão
- `h6_noite` · fachada no shopping à noite
- `tablet_data` · data no tablet

## Episódios
| # | Exibição | Título | Arquivo |
|---|---|---|---|
| 01 | 2/12, manhã | Começamos do jeito certo. | `entregas/Dezembro_EP01_Comecamos_do_jeito_certo.mp4` |
