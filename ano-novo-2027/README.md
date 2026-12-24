# De novo. Filme de Ano Novo da Zissou para o time de vendas

Curta de cinema, em 16:9 e 1080p, com 2min43s. Conta a história da Lu, uma vendedora:

- a venda que não fecha;
- o "amanhã eu te ligo" cumprido;
- a cliente que volta pela porta da frente;
- a ligação para o filho sobre a praia que ele desenhou.

Depois vêm os votos para 2027: "2026 foi um ano muito especial… Em 2027, a gente vai quebrar todos os recordes. E fazer história. Juntos."

As pessoas do filme são personagens criados por IA. Não representam funcionários reais.

O roteiro completo e as escolhas de direção estão em `ROTEIRO.md`.

## Como foi feito

**Imagem**
- Personagens, quadros-chave e cenas geradas no Higgsfield, tendo como referência as fotos da loja e da fachada Zissou.
- Os planos com fala foram gerados a partir do áudio de cada fala, com sincronia labial nativa.
- A IA criou 24 planos de vídeo e 4 fotos de cena. Tudo foi ampliado para 1080p.

**Som**
- Vozes do ElevenLabs (eleven_v3):
  - narração: Lucas;
  - Lu: Amanda Kelly;
  - colega: Matheus Santos;
  - Ana: Fernanda;
  - filho: Carla, com o tom subido em pós-produção.
- Trilha original do ElevenLabs Music, com seções no tempo da história.

**Montagem (Remotion)**
- Faixas de cinema com legendas.
- Cartelas de tempo e lembrete no celular.
- Nas viradas da história, a cena abre de dentro do ícone Zissou.
- No fim, o ícone Zissou aparece em 3D, com os votos e a marca.

## Refazer

```
python3 scripts/tts.py              # vozes (audio/vo)
python3 scripts/music.py audio/music.mp3 7
python3 scripts/stt_off.py          # tempos reais das falas dentro de cada clipe (audio/offsets.json, spans.json)
python3 scripts/timing.py           # linha do tempo e legendas -> src/timing.json
python3 scripts/mix.py              # mix -14 LUFS -> public/mix.wav
npx remotion render Filme out/de_novo.mp4
```

- Nas cenas com sincronia labial, o mix usa o som do próprio clipe. Isso garante que a voz bate com a boca.
- As falas fora de quadro e a narração usam as vozes do ElevenLabs.

Os IDs dos trabalhos do Higgsfield ficam em `ref/jobs.json`. A pasta `ref/` fica fora do git.

## Entrega

`entregas/Zissou_Ano_Novo_2027_De_Novo.mp4` (fora do git)
