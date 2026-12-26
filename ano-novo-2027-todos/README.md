# De novo. Versão para todo o time Zissou

Esta é a versão para todos os funcionários do filme de Ano Novo "De novo" (`../ano-novo-2027`): 16:9, 1080p, 3min38s.

Ela mantém a história da Lu e acrescenta três momentos.

**A corrente**
- Narração: "Só que nenhum 'fechei' é de uma pessoa só."
- Mostra quem faz cada venda acontecer: e-commerce, marketing, supply, financeiro/ADM, estoque e logística (o colchão embalado com a etiqueta "ANA") e SAC.

**A promessa entregue**
- Uma semana depois, a Bia, do pós-venda, liga para a Ana. A Ana está em casa, na cama nova: "Faz anos que eu não durmo tão bem."
- Narração: "Cada um de nós tem o seu 'amanhã eu te ligo'…"

**Os nomes**
- Depois de "E fazer história juntos." entra "2026 foi escrito por", com o nome de todo o time em ordem alfabética.
- Fecha com "E 2027 também vai ser." e, por fim, "Feliz Ano Novo. Com carinho, Zissou."

Outras mudanças em relação à versão de vendas:
- Os votos de 2027 (`n4`) e de 2026 (`n6`) foram reescritos para falar com todas as áreas.
- A trilha foi refeita para o tempo novo.

As pessoas do filme são personagens criados por IA e não representam funcionários reais. Os nomes dos personagens (Lu, Bia, Ana) aparecem só na história.

## Nomes do time

- A lista fica em `public/nomes.json`, um nome por item. O arquivo fica fora do git.
- Sem esse arquivo, o filme é montado sem a parte dos nomes.
- Para atualizar a lista, troque o arquivo e renderize de novo. A ordem alfabética é feita no próprio filme.

## Refazer

```
python3 scripts/tts.py              # vozes (audio/vo); a Bia é a voz Mariana Versace
python3 scripts/music.py audio/music.mp3 7
python3 scripts/stt_off.py          # tempos das falas dentro dos clipes novos (P1 Bia, P2 Ana)
python3 scripts/timing.py           # linha do tempo e legendas -> src/timing.json
python3 scripts/mix.py              # mix -14 LUFS -> public/mix.wav
npx remotion render Filme out/todos.mp4
```

Os planos novos estão em `public/clips`:
- K1 a K6 e K9: as áreas e o time comemorando;
- P1 e P2: as cenas com fala da Bia e da Ana.

A tela do computador no K1 foi desfocada, para não mostrar nomes de clientes fictícios. Os IDs do Higgsfield estão em `ref/jobs.json`, na chave `todos`. A pasta `ref/` fica fora do git.

## Entrega

`entregas/Zissou_Ano_Novo_2027_Todos.mp4` (fora do git)

## Versão 2

O que mudou está em `ROTEIRO.md`, seção "Versão 2".

**Cenas novas (Higgsfield):**
- `B1n`: a Ana chega à loja.
- `E3n`: a entrega do colchão.
- `R1`, `R2` e `R3`: o Réveillon.

Os IDs estão em `ref/jobs.json`, na chave `v2`.

**Tela do monitor:** `python3 scripts/tela_k1.py` encaixa a tela `ref/tela/tela.png`, desenhada a partir de `ref/tela/tela.html`, no plano K1, seguindo os cantos do monitor quadro a quadro.

**Renderizar:**
```
python3 scripts/timing.py && python3 scripts/mix.py
npx remotion render Filme out/filme_v2.mp4
```

**Entrega** (fora do git): `entregas/Zissou_Ano_Novo_2027_Todos_v2.mp4`

## Versão 3

O que mudou está em `ROTEIRO.md`, seção "Versão 3".

- **Cenas novas (Higgsfield):**
  - `LuR`: a reação da Lu.
  - `BiaH`: a Bia desliga.
  - `LuW`: a Lu chega à loja no dia 31.

  Os IDs estão em `ref/jobs.json`, na chave `v3`. Os quadros-chave e as referências ficam em `ref/kf5`.
- **Fala nova:** `d17` (`python3 scripts/tts.py d17`).

**Entrega** (fora do git): `entregas/Zissou_Ano_Novo_2027_Todos_v3.mp4`
