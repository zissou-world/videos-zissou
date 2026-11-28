# Zissou World Academy · Portal do Vendedor — EP. 04 · Clientes e resultados

**Duração:** 4m50s · 1920×1080 · 30 fps · legendas em `ep04-clientes-resultados.srt`
**Objetivo:** gerar venda a partir da base (Atendimento VIP e Minha Carteira) e ler as próprias métricas, a comissão e o ranking. É o último episódio da trilha do vendedor.
**Fonte:** PDF "Vídeo 4 de 5 — Clientes e resultados".
- A pedido do Marcio, a cena de retirada de presentes da Black foi removida, assim como as menções à Black.
- Depois o episódio foi ampliado para tirar as dúvidas dos vendedores. Ganhou cenas próprias para: os segmentos da carteira, "Fale com estes 5 hoje" e os filtros, o painel do cliente, as premiações conquistadas, a Auditoria da comissão e uma cena de dúvidas rápidas.

**Cuidados:**
- O telefone de demonstração da tela Minha Carteira está desfocado.
- No card de premiação do Zirank, o rótulo "Black Zissou 2026" foi trocado por "Premiação do mês".
- Leads VIP, feedbacks e QR foram desenhados por cima das telas vazias, com nomes e valores fictícios da loja de demonstração.
- Pronúncia: o texto enviado à voz grafa "Ziirênk" para sair "Zirank". As legendas mostram "Zirank".

## Capítulos (para a descrição do vídeo)
```
0:00 Abertura
0:31 Capítulo 01 · VIP e Minha Carteira
1:58 Capítulo 02 · Minha Evolução e comissão
3:16 Capítulo 03 · Zirank, feedback e check-in
4:10 Dúvidas rápidas
4:24 Rotina e checklist
4:37 Trilha concluída
```

| # | Cena | Visual | Locução (resumo) |
|---|---|---|---|
| 0 | **Vinheta** | Vinheta da série, o selo "Episódio 04 · Clientes e resultados" e o vendedor no tablet, na loja. | Trilha e efeitos. |
| 1 | **Gancho** | Tablet real com a Minha Carteira. | "A sua próxima venda pode já estar na sua lista de clientes. E o seu painel mostra onde você pode crescer." |
| 2 | **Abertura** | "A base também vende". | "Nem toda venda começa com um cliente novo. Muitas começam com quem já comprou e confia na Zissou…" |
| 3 | **Cap. 01 · Atendimento VIP** | Leads VIP fictícios, "Pegar lead" → Meus leads, depois Concluídos. | A IA escolhe todo dia clientes de alto valor. Pegar lead, contato rápido, registrar o resultado ou o motivo. |
| 4 | **Minha Carteira** | Indicadores do topo: clientes, prontos para contato, vendas em 30 dias. | Carteira priorizada por oportunidade de recompra. |
| 5 | **Segmentos** | Lateral com aniversário, trocar colchão, 1 ano de colchão, cross de travesseiro e lençol, VIP silencioso, sumidos e perto da loja. | Escolha um segmento, e a lista mostra só esses clientes. |
| 6 | **Os 5 de hoje** | "Fale com estes 5 hoje" e os filtros de status. | Os cinco contatos mais importantes do dia. Filtros: sem contato, contatados, retomar, adiados. |
| 7 | **Painel do cliente** | Motivo, desconto sugerido, último contato, histórico, mensagem pronta e "Registrar novo desfecho". | Toque no cliente, edite a mensagem antes de enviar e registre o desfecho. |
| 8 | **Cap. 02 · Minha Evolução** | Conversão, receita, ticket, setinha, melhor mês e melhor dia, períodos 3m, 6m, 1a e 2a. | Comparação com o mês anterior e troca de período. |
| 9 | **Premiações conquistadas** | Histórico mês a mês. | O que você ganhou, e nos meses sem premiação, quanto da meta atingiu. |
| 10 | **Gráficos** | Conversão e receita por mês. | Receita só com pedidos seus (online e loja), trocas descontadas, canceladas fora. Conversão caindo? Follow-up. Tíquete caindo? Ritual completo. |
| 11 | **Auditoria da comissão** | Auditoria pedido a pedido (90 dias). | O lugar certo para tirar qualquer dúvida sobre comissão. |
| 12 | **Top produtos** | Top 5 do mês, alerta laranja de estoque e "O que você mais atende". | Os produtos que você mais vende, e onde ainda pode crescer. |
| 13 | **Cap. 03 · Zirank** | Premiação do mês, sua posição, "Ranking e regras" e a tabela de vendedores. | A posição vem só das vendas pagas, descontados os reembolsos. Veja quanto falta e suba. |
| 14 | **Feedback** | Reconhecimento e orientação da liderança (exemplos). | Orientações, reconhecimentos e pontos de melhoria. |
| 15 | **QR Check-in** | QR que muda a cada poucos segundos e os passos do check-in. | O coordenador escaneia, a presença é validada e a auditoria é liberada automaticamente. |
| 16 | **Dúvidas rápidas** | Cartões de perguntas frequentes. | Venda cancelada não conta, troca é descontada. Comissão: na Auditoria. Ranking: só venda paga, sem reembolsos. |
| 17 | **Rotina e checklist** | Todo dia (1 VIP + 5 contatos), 1× por dia (seus números), 1× por semana (ranking) e o checklist de 6 itens. | "Todo dia: um VIP e cinco contatos da carteira…" |
| 18 | **Trilha concluída** | Cena real de despedida da cliente, depois "Parabéns · Trilha do vendedor concluída" e "Líder? O vídeo 05 é o seu.", com confete. | "Parabéns: você concluiu a trilha do vendedor! Se você é líder, o vídeo cinco é o seu. Bora vender!" |

## Locução e som
- Voz clonada do Marcio, em ritmo calmo. Cada fala foi conferida com transcrição automática, com limite de cerca de 8 sílabas por segundo e sem a contração "pra".
- Trilha original no tamanho do vídeo, com final triunfal para a conclusão da trilha. Loudness final de −14 LUFS.

## Como gerar de novo
1. `python3 scripts/tts.py`, depois `scripts/cues.py` e `scripts/music.py`.
2. `PRE=4.24 python3 scripts/mix.py` e `PRE=4.24 python3 scripts/srt.py`.
3. `cd render && node render.mjs video ../out/chunks 0 8579`.
4. Concatenar os chunks e rodar `../assets-comuns/academy/montar_com_vinheta.sh`.
