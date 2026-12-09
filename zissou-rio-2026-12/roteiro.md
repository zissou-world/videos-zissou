# A Zissou chegou no Rio

Comercial de cerca de 40 s, em 16:9, com cara de filme de cinema e acabamento no estilo Apple. Depois dá para fazer um corte em 9:16 para Reels.

**Ideia:** o Cristo Redentor passou 95 anos de braços abertos (foi inaugurado em 1931), cuidando de todo mundo. Ao fim do dia, cansado, ele finalmente encontra onde descansar: um colchão Zissou Blue. A Zissou levou 10 anos para chegar ao Rio, e ele esperou.

**Tom:** reverente e emocionante, nunca de piada. O Cristo não ronca e não faz careta. Ele também não deita de costas com os braços abertos, porque a pose lembra a crucificação. Ele se acomoda de lado, com os braços recolhidos, como quem descansa depois de um dia longo.

## Roteiro

| Tempo | Plano | Imagem | Locução / texto |
|---|---|---|---|
| 0:00–0:05 | 1 · IA | Pôr do sol. Um drone se aproxima devagar do Cristo por trás. Embaixo, a Baía de Guanabara e o Pão de Açúcar, em luz dourada. Som: vento alto e a cidade lá embaixo. | "Há 95 anos, ele está de braços abertos." |
| 0:05–0:10 | 2 · IA | Close em contra-plongée no rosto e nas mãos de pedra, com o último raio de sol. As luzes da cidade começam a acender. | "Abraçando a cidade. Ouvindo cada prece." |
| 0:10–0:13 | 3 · IA | Hora azul. O Cristo baixa os braços devagar e solta um pouco de poeira de pedra. As nuvens passam rápido (timelapse). | "Mas até quem cuida de todo mundo…" |
| — | transição | Clarão quente com borrão de movimento (whip). | — |
| 0:13–0:19 | 4 · IA (plano principal) | No mirante aparece um colchão Zissou Blue gigante: tampo branco de malha, lateral grafite e o ícone Zissou. O Cristo se senta e deita de lado, e o colchão afunda macio. Luz de cinema. | "…precisa descansar." |
| 0:17–0:22 | 5 e 6 · IA | Cartões-postais do Rio à noite, **sem mostrar o Cristo de novo**: o bondinho do Pão de Açúcar e depois a orla de Ipanema com o Morro Dois Irmãos. | Texto na tela: "Ele esperou 95 anos." / "A Zissou levou 10 para chegar." |
| 0:23–0:26 | 6 · código | Batida da trilha e tela preta. O ícone 3D da Zissou (vidro e metal, feito em código) atravessa a tela com um brilho de luz. | — |
| 0:26–0:33 | 7 · código | Tipografia grande e animada no estilo Apple, no auge da trilha épica. | **"A ZISSOU CHEGOU NO RIO."** |
| 0:29–0:34 | 8 · código | Encerramento: ícone 3D, logo oficial e "Chegou no Rio". Só a marca, sem endereço. | — |

## Produção
- **Planos 1 a 5:** Seedance 2.5 na Higgsfield, em 1080p, usando como referência as suas fotos do colchão e do Cristo. As pessoas da cidade são fictícias e não pode haver texto legível na cena, só o logo.
- **Planos 6 a 8:** feitos em código (Remotion + three.js), sem custo de créditos.
  - O ícone 3D sai do `icon_shape.json` oficial.
  - O logo é o `logo.png` oficial.
  - O logo que a IA desenhar na lateral do colchão será trocado pelo oficial, quadro a quadro, como foi feito nas caixas de Natal.
- **Trilha:** épica e crescente, com silêncio antes da virada e impacto na marca. Sem música de terceiros.
- **Locução:** voz grave de trailer "David" (ElevenLabs, português do Brasil), escolhida pelo Marcio entre três.
- **Acabamento:**
  - Faixas pretas de cinema e grão de filme.
  - Cor quente no pôr do sol e azul na noite.
  - Áudio em −14 LUFS.

## Créditos (Higgsfield)
O saldo atual é de **432 créditos**.

| Etapa | Custo |
|---|---|
| Rascunho 480p de cada plano, para aprovar o movimento antes | 15 cada × 5 = **75** |
| Versão final em 1080p dos planos aprovados | 80 cada × 4 = **320** |
| **Total previsto** | **395** |

Para caber no saldo, os planos 2 e 3 são feitos num plano só, sem refação. O plano 4 (o Cristo deitando) é o mais difícil para a IA e pode precisar de mais de uma tentativa. Se precisar, cada nova tentativa custa 80 créditos.

## Atenção antes de veicular
- A imagem do Cristo Redentor tem uso comercial controlado pela Arquidiocese do Rio de Janeiro. Para uso interno e testes não há problema, mas **antes de publicar como anúncio vale passar pelo jurídico** e pedir a autorização.
- O tema é religioso. Por isso o roteiro trata o Cristo com respeito, como quem cuida de todos e merece descansar.

## Como ficou (versão 1)
- **Duração:** 33,9 s, 16:9, 1080p, com faixas de cinema.
- **Planos 1 a 4:** Seedance 2.5 em 1080p.
  - O plano 3 foi refeito, porque no 1º rascunho os braços não baixavam.
  - O plano 5 original (o Cristo deitado visto de longe) saiu com dois Cristos e foi trocado pelos cartões-postais, a pedido do Marcio.
- **Trilha:** ElevenLabs Music (`scripts/music.py`). Ela entra 1,2 s depois para que a batida caia na entrada do ícone e o acorde final caia no logo.
- **Mixagem:** `scripts/mix.py`, com a voz cerca de 18 dB acima da trilha e o total em −14 LUFS.
- **Render:**
  - `npx remotion render Filme out/filme_master.mp4 --concurrency=4`
  - Quadros soltos para revisão: `COMP=FilmeMudo node scripts/stills.mjs out/stills 30,120`
