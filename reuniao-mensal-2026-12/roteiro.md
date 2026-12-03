# Reunião mensal Zissou · Dezembro 2026 · filme

**Formato:** 5min20s · 16:9 · 1920×1080 · 30 fps.
**Linguagem:** filme de cinema no estilo Apple / Stripe:
- tipografia grande e centralizada, nas cores Zissou (coral, ardósia e azul-noite);
- palco claro para os números e momentos escuros e cinematográficos para a emoção;
- tarjas de cinema nas cenas filmadas;
- ícone Zissou em 3D, "5,5" em 3D e calendário 3D do dia 1.

**Linguagem de cinema (v4):**
- **Abertura (cold open), 3 s:** só o escuro, três batidas de coração com um brilho coral pulsando e "NOVEMBRO DE 2026"; depois o filme começa direto, com o coração ainda batendo baixinho. Sem flashes do recorde nem da nova loja antes da hora (nada de spoiler).
- **Sem pausas em tela preta:** os silêncios de 1 s antes de "Batemos um recorde!" e de "Dezembro chegou!" saíram, porque pareciam travamento. Agora "Mas quem disse que acabou?" corta seco para "DEZEMBRO CHEGOU!".
- **Cartões de capítulo vivos do começo ao fim:** imagem do capítulo desfocada em movimento por trás, aproximação contínua, título entrando palavra por palavra e um feixe de luz passando (antes ficavam parados ~2 s e pareciam travar).
- **Câmera sempre em movimento** nas telas gráficas: aproximação lenta com leve giro em perspectiva, sem tirar o texto do centro, e bolhas de luz ao fundo em outra velocidade (paralaxe).
- **Imagens por trás do capítulo 5:** loja de Natal, bastidores, logística, inauguração, loja cheia, noite e amanhecer, com troca a cada 3 a 5 segundos.
- **Cortes casados:** o ícone entra girando e vira o "5,5"; a 12ª bolinha dourada (dezembro) cresce e vira o nascer do sol; a noite vira amanhecer no exato momento em que 2026 rola para 2027.
- **Palavras-chave que acendem em coral** no momento em que são faladas (número, coletiva, empresa, pessoas, juntos, sonhos, surpreender, orgulho, desafios, vocês…).
- **Cor de cinema única** em todas as cenas de IA (sombras levemente frias, luzes quentes, brilho suave), aplicada por `scripts/grade.sh`.
- Granulação de filme e reflexo anamórfico nos grandes momentos.

**Transições de cinema:**
- mergulho no ícone da abertura (com flash branco);
- cartões de capítulo numerados 01 a 05, que saem com zoom e desfoque;
- chicote (whip pan com desfoque de movimento) nos cortes de energia;
- light leaks quentes nos cortes emocionais;
- cortes no ritmo da fala nas palavras rápidas;
- tela dividida entre linha de frente e bastidores;
- tremor de câmera e flash nos grandes momentos.

**Regras:** todo texto fica centralizado, na horizontal e na vertical, e nenhum ícone fica sobre texto.

## Arco
| Capítulo | Clima | Conteúdo |
|---|---|---|
| Abertura | Escuro, piano e riser | Ícone 3D entra girando, com flare. "Novembro entrou para a história. / Dezembro é o nosso próximo capítulo." |
| 01 · Um novembro inesquecível | Super emocional, piano | Meses que ficam, pessoas antes de resultados (rostos do time), "Que acreditou. Que se dedicou…" |
| 02 · Fizemos história | Explosão e orgulho | BATEMOS UM RECORDE!, o melhor mês da história, R$ 5,5 mi em 3D, 1.045 pedidos, rumo aos R$ 30 mi (B2C), B2B + marketplaces R$ 290 mil+ e +27%, "por trás de cada número, pessoas", palavras rápidas (Planejamento… Logística), linha de frente e bastidores, "Que orgulho" com os rostos |
| 03 · Uma Zissou cada vez maior | Caloroso | Nova loja no BH Shopping, novos talentos, promoções internas e ferramentas, processos e tecnologia; "Quando a Zissou cresce, todos nós crescemos juntos" com o ícone 3D |
| 04 · Dezembro chegou! | Muito animado | DEZEMBRO CHEGOU!, Presentear / Renovar / Realizar sonhos / Noites melhores. 4 ações: Amigo Travesseiro (15% e 25%), Ano novo, cama nova (crédito, doação do colchão antigo, parcelamento longo), Kits presenteáveis e Cashback. Meta comercial diária batida no dia 1. **Antes, a homenagem que ficou faltando: aniversariantes e tempo de casa de novembro** ("Mas antes, uma homenagem que ficou faltando: parabéns aos aniversariantes de novembro!" / "E obrigado a quem completou mais um ano de casa com a gente em novembro!"); **depois os aniversariantes e o tempo de casa de dezembro.** |
| 05 · O melhor ainda está por vir | Emocional → hino | Último mês de 2026 (11 meses escritos, 1 para fechar), orgulho, "não existe grande empresa sem grandes pessoas", LIMITE → REFERÊNCIA, 2026 → 2027, "Muito obrigado" com os rostos, VAMOS JUNTOS FAZER HISTÓRIA (com a buzina Zissou) |
| Encerramento | Escuro e solene | "Novembro foi histórico. / Dezembro será especial. / 2027 será extraordinário. / O melhor da nossa história ainda está por vir." ; tela preta, o coração volta a bater e entra a frase: "Não existe conforto na zona de crescimento e não existe crescimento na zona de conforto."; depois o ícone 3D com o logo |

A narração completa está em `roteiro.json` (54 falas, cada uma com o seu estilo de voz). Nos aniversariantes e no tempo de casa a narração continua sobre os nomes, sem tela muda.

## Imagens
**Higgsfield (Seedance 2.5, 1080p):**
- inauguração da loja no shopping;
- logística ao amanhecer;
- bastidores, só com as mãos;
- travesseiros com laço;
- caixa do kit;
- loja de Natal.

**Com os produtos reais como referência:**
- **Cama Lumo:** quarto de Ano Novo e loja de Natal.
- **Cama e sofá:** sala de Natal.
- **Caixa azul-marinho do kit presenteável:** produto em destaque e casal abrindo o presente.

**Fotos reais:**
- a cama Lumo, em "Noites melhores" e no fim do "Ano novo, cama nova";
- os rostos do time, da reunião de outubro.

## Som
- **Trilha original em duas partes (ElevenLabs Music):**
  - Parte A: piano emocional → riser → explosão do recorde → gratidão → orgulho → crescimento.
  - Parte B: tensão → dezembro animado → vitória → festa dos aniversariantes → reflexão no piano → hino → respiro → final.
- A trilha abaixa sob cada fala, com a voz cerca de 18 dB acima.
- 101 efeitos sincronizados (whooshes, impactos, pops, aplausos, grave de cinema nos cartões de capítulo), mais a buzina Zissou no final.
- Som ambiente bem baixo embaixo das cenas filmadas (cidade de manhã, loja, Natal, quarto, escritório), gerado com ElevenLabs (`scripts/sfxgen.py`).
- Batidas da abertura montadas em `scripts/mix.py`.
- Loudness final de −14 LUFS.

## Cuidados
- As pessoas das cenas geradas por IA não são funcionários: o casal é de clientes, e as cenas do time usam só mãos.
- Os aniversariantes e o tempo de casa aparecem só com dia (ou anos de casa) e nome: sem área, loja ou idade.
- As premiações do time de vendas saíram do filme a pedido do Marcio: o filme é para a empresa toda, e as premiações ficam para a reunião comercial. A fala está guardada em `roteiro.json`, em "removidas".
- Números oficiais da gestão: R$ 5,5 mi, 1.045 pedidos, B2B + marketplaces acima de R$ 290 mil (+27%) e "cada vez mais perto de R$ 30 mi no ano, só no B2C".
