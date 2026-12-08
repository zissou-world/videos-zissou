# Natal 2026 · Presentes que viram ritual · treinamento do time de vendas

**Formato:** 2min51s · 16:9 · 1920×1080 · 30 fps.
**Ferramentas:**
- Remotion + @remotion/three.
- Narração com a voz clonada do Marcio.
- Cenas e produtos 3D gerados no Higgsfield, a partir das fotos reais da loja, da caixa de presente e dos produtos.
- Trilha original (ElevenLabs Music) e efeitos de Natal (ElevenLabs Sound Effects), mixados a −14 LUFS.

**Estilo:**
- Palco claro, estilo Apple, para os produtos, e cenas de cinema com tarjas.
- Cada produto entra na tela no momento em que é falado, e os kits são montados item por item.
- Ícone Zissou 3D na abertura e no fim.
- Little Blue enrolado em luzinhas de Natal no momento final.

## Estrutura
| Tempo | Cena | Na tela | Narração |
|---|---|---|---|
| 0:00 | Abertura | Mãos desfazem o laço da caixa Zissou e abrem a tampa. "Que tem a ver com: seu jeito · sua casa · seus momentos". | s01 |
| 0:09 | A sensação | Fotos reais da caixa de presente Zissou sobre luzes de Natal. "…entregar neste Natal." | s02 |
| 0:12 | Campanha | Ícone 3D, "Presentes que viram **ritual**." Depois a loja decorada: "ajudar cada cliente a encontrar o presente que combina com quem vai receber." | s03 |
| 0:21 | Os kits | 3 cartões de kit + "Monte o seu" (personalizado). | s04 |
| 0:28 | Kit 1 · Chá na varanda | Roupão Grid, Caneca London e Kit degustação de chás entram um por um. Cena da varanda. Os três itens entram na caixa M. Na oferta aparece a foto real do kit montado (recorte). "10% de desconto · Caixa M grátis". | s05–s09 |
| 0:52 | Kit 2 · Tarde no sofá | LEVA: Manta Siena + Manta Lile. GANHA: Home spray + Chá Pausar + Caixa G. Manta no sofá. As duas texturas lado a lado. "Kit com brindes, sem os 10% adicionais". | s10–s13 |
| 1:12 | Kit 3 · Banho sem pressa | LEVA: Jogo de toalhas Zissou. GANHA: Home spray + Caixa G. Toalha macia: "banho tranquilo · toalha macia · ambiente acolhedor". Regra: os dois kits com brinde não recebem os 10% adicionais (riscado). | s14–s17 |
| 1:36 | Monte o seu | "Quem você quer presentear?". Fórmula: peça de conforto (manta/roupão/toalha) + chá ou aroma. Consultora montando manta + chá. "2+ peças Zissou na mesma caixa = 10% de desconto". Tabela da caixa grátis: P a partir de R$ 500 · M a partir de R$ 750 · G a partir de R$ 1.100, cada faixa acende quando é falada. "Abaixo dessas faixas, a caixa é cobrada." | s18–s23 |
| 2:17 | Acabamento | "faz parte da experiência". Papel de seda e tampa com o logo. "Mensagem escrita à mão". O cartão se escreve sozinho, linha a linha. "Escutem · Apresentem · Ajudem a imaginar quem vai abrir aquela caixa." | s24–s26 |
| 2:36 | Momento especial | Little Blue enrolado em luzinhas que acendem e piscam; ele pula no "Bora levar esse cuidado para cada atendimento!". Cartão final: "Presentes que viram ritual", logo, "Natal 2026 · Time de vendas Zissou". | s27–s28 |

## Referências reais
- Caixa de presente: `referencias/caixa_real/`. Fotos enviadas pelo Marcio: azul marinho fosco, fita de cetim prata com laço, logo branco na tampa, papel de seda cinza.
- Kit Chá na varanda real: `referencias/caixa_real/kit_varanda_real.jpg` (roupão cinza, chá Zissou Acordar, caneca laranja).
- Recortes sem fundo em `public/real/*_cut.png`, feitos por chave de cor sobre o fundo coral (`scripts/recorte.py`). O removedor automático apagava a caixa azul, por isso não foi usado. Entram na cena "É essa sensação…" (caixa com tampa e caixa aberta) e na oferta do Chá na varanda (kit real).
- Loja e produtos: `referencias/shopify/` e fotos dos produtos na Shopify.
- A Caneca London, o Kit degustação de chás e o Chá Pausar não tinham foto oficial e foram desenhados de forma neutra.
- As pessoas das cenas são fictícias e não são apresentadas como funcionários.

## Como refazer
1. `python3 scripts/tts.py` e `python3 scripts/stt.py s01 …` (narração e conferência)
2. `python3 scripts/cues.py` (linha do tempo em `src/film.json`)
3. `python3 scripts/music.py` (trilha) e `python3 scripts/sfxgen.py` (efeitos)
4. Mascote: no projeto `mascote-zissou`, `npx remotion render LBNatalAlpha out/lb_natal_alpha.webm --codec=vp8 --image-format=png --pixel-format=yuva420p` e copie para `public/lb/`
5. `python3 scripts/mix.py` (grava `public/mix.wav`)
6. `npx remotion render Filme out/filme_master.mp4` (quadros soltos: `COMP=FilmeMudo node scripts/stills.mjs out/stills 300,900`)

## Versão 2 (ritmo de cinema)
- Locução 7% mais rápida (atempo, sem mudar o tom) e pausas menores: `scripts/cues.py` (TEMPO, TIGHT, FIXED) e `scripts/mix.py`. Duração 2m34s.
- Transições por cena em `TR` (Filme.jsx): zoom de passagem com desfoque (push), chicote lateral com rastro (whip), estouro de luz quente com flare (flash) e respiro no preto (dip). Barras de cinema em todo o filme, câmera mais viva e tremida nos impactos.
- Logo oficial nas caixas: as letras desenhadas pela IA foram trocadas pelo `public/logo.png` nas imagens (`public/p/caixa_*.png`) e, quadro a quadro, nos clipes `v1_caixa` e `v6_embrulho` (`scripts/logo_clipe.py`). Originais em `referencias/descartadas/logo_ia/`.
- Kits reais recortados: `kit_banho_cut` (toalhas com onda + home spray) e `caixa_aberta_cut` na regra dos brindes; `kit_toalhas_cut` em "quem vai abrir aquela caixa". Recorte pela caixa azul: `scripts/recorte_caixa.py`.
- Mascote: luzinhas refeitas (lâmpadas C7 com miolo incandescente e brilho, luz colorida no corpo, voltas irregulares, sombra de contato do fio, luz da sala baixa quando acendem). Clipe `lb/lb_natal_alpha.webm` vem de `mascote-zissou` (composição `LBNatalAlpha`).
