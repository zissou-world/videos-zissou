# Vender devagar para vender rápido · filme motivacional para o time de vendas

**Formato:** 2min07s · 16:9 · 1920×1080 · 30 fps.
**Ferramentas:** Remotion + @remotion/three, narração com a voz clonada do Marcio (pronúncia conferida por transcrição automática), trilha original (ElevenLabs Music) no tempo do filme, efeitos sincronizados com as palavras, buzina Zissou no "Bora vender, time!" e −14 LUFS.
**Mesma linguagem dos outros filmes:** ícone Zissou 3D com flare na abertura, cartões de passo vivos, palco claro para as ideias, cenas de loja com tarjas de cinema e cor única, palavras-chave que acendem no momento em que são faladas, luz quente nos cortes e granulação.

## Estrutura
| Tempo | Cena | Na tela | Narração |
|---|---|---|---|
| 0:00 | Abertura | Ícone 3D entra com flare. "PARA O TIME DE VENDAS · Um dos maiores segredos de vendas." | — |
| 0:06 | O segredo | Loja cheia: "Time," / "um dos maiores segredos de vendas." No escuro: "Para vender RÁPIDO," (entra rápido, com rastro) / "precisamos aprender a vender DEVAGAR." (letras se abrem devagar). "?" no palco claro. | "Time, hoje eu quero compartilhar…" / "Para vender rápido…" / "Mas o que isso significa?" |
| 0:17 | Passo 01 · Sem pressa | Cliente chegando à loja. Celular com uma conversa fictícia de WhatsApp: "Não tenham pressa para vender." Vendedor e cliente: "Tenham vontade de conhecer aquela pessoa." | s04–s05 |
| 0:27 | Passo 02 · Pergunte | "Perguntem:" e as 4 perguntas, uma por cena: loja à noite, amanhecer na cidade, a cama Lumo, travesseiros. | s06–s10 |
| 0:43 | Passo 03 · Escute | "Escute. / Se interesse. / Crie conexão." com ondas de escuta. Cartões "1º ENTENDA o problema → 2º APRESENTE a solução". "ESPECIALISTAS / QUE CONHECEM NOSSOS PRODUTOS / que estão ali para ajudar." | s11–s13 |
| 0:59 | Passo 04 · Confiança | "…se preocupa com ele, a negociação muda." Aperto de mão com a barra de CONFIANÇA subindo. "Nunca prometam…" e "Sejam transparentes." num painel de vidro. | s14–s16 |
| 1:15 | Passo 05 · Propósito | "vendedores de colchões" riscado. A loja à noite vira amanhecer: "transformar noites e melhorar dias." Orçamento que vira uma pessoa: "UMA PESSOA · UMA HISTÓRIA · UMA NECESSIDADE". "fazer a diferença na vida das pessoas." | s17–s20 |
| 1:39 | Mantra | No escuro, uma linha por batida: "Antes de vender, ajude. / Antes de oferecer, entenda. / Antes de negociar, conquiste a confiança." | s21–s23 |
| 1:48 | Final | Cortes no ritmo: "em cada atendimento, / conversa, / oportunidade." Mãos do time: "resultados ainda mais especiais." Tela coral: "BORA VENDER, TIME!" com confete e buzina. Cartão final com ícone, logo e "Especialistas em transformar noites e melhorar dias." | s24–s26 |

## Cenas (geradas por IA, do acervo dos filmes anteriores)
h4_black, h3_chegada, loja_vendedor_tablet, h6_noite, sp_amanhecer, lumo_loja, h2_travesseiros, fechamento_costas, abertura, h5_aperto, h1_amanhecer, posvenda, maos_time. As pessoas das cenas não são apresentadas como funcionários. A conversa no celular é fictícia.

## Como refazer
1. `python3 scripts/tts.py` e `python3 scripts/stt.py s01 …` (narração e conferência)
2. `python3 scripts/cues.py` (linha do tempo em `src/film.json`)
3. `python3 scripts/music.py` (trilha) e `sh scripts/grade.sh` (cor das cenas; copie os clipes para `public/broll/`)
4. `python3 scripts/mix.py` (grava `public/mix.wav`)
5. `npx remotion render Filme out/filme.mp4`
