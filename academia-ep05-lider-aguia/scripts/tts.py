"""Falas com a voz clonada (ElevenLabs, com tempos por caractere). Uso: python3 scripts/tts.py [l1 l2 ...]"""
import json, base64, os, sys, urllib.request
VOICE = 'cJSKs33JAhtkV2YLS9Cd'
CALM = dict(stability=.65, similarity_boost=.72, style=.15, speed=.93, use_speaker_boost=True)
WARM = dict(stability=.63, similarity_boost=.72, style=.18, speed=.94, use_speaker_boost=True)
HOT = dict(stability=.58, similarity_boost=.72, style=.25, speed=.95, use_speaker_boost=True)
LINES = {
  'l1': ('Líder bom não descobre o problema no fim do mês. Descobre logo cedo, aqui.', dict(stability=.62, similarity_boost=.72, style=.2, speed=.9, use_speaker_boost=True)),
  'l2': ('Este vídeo é para líderes de loja e Líderes Águia. Você vai ver a loja inteira em uma tela, e agir antes que a venda escape.', WARM),
  'l3': ('Comece pelo Painel do Líder. No topo ficam os números da loja: vendas de hoje e do mês, somando online e loja, a meta do mês, o tíquete médio, as visitas de hoje e os orçamentos abertos. E o olhinho esconde os valores; assim, você mostra a tela sem expor os números.', WARM),
  'l4': ('Logo abaixo, os Contatos do dia. A meta é de vinte contatos por vendedor, por dia, contados pelo envio na plataforma. Aqui você vê quem já bateu hoje, e quantos dias cada um bateu no mês. Em Mês passado, você compara com o mês anterior. É a sua ferramenta de cobrança.', WARM),
  'l5': ('A meta da loja mostra o realizado, a projeção no ritmo atual, e quanto falta por dia para bater a meta. Logo abaixo, as visitas na loja, as conversões, o tíquete médio, os leads ativos e os orçamentos.', WARM),
  'l6': ('Em Atenção do líder aparecem os pontos que pedem ação agora: orçamento grande sem retorno, cliente esperando, vendedor sem nenhuma visita no mês, ou sem meta cadastrada. Resolva um por um, de cima para baixo.', WARM),
  'l7': ('Mais abaixo, o funil da loja no mês, e a performance de cada vendedor: visitas, conversão, tíquete e pipeline. Ordene por receita, visitas, conversão ou porcentagem da meta, e veja quem precisa da sua ajuda.', WARM),
  'l8': ('Agora, as abas do painel. Em Equipe, você vê o desempenho de cada vendedor no período: vendas, visitas, conversão e tíquete. Escolha as datas, e exporte em PDF para a reunião com o time.', WARM),
  'l9': ('Em Orçamentos ficam todos os orçamentos da loja: os em aberto, os que vencem hoje, os convertidos no mês, e o valor em aberto. Busque por cliente, número ou vendedor, filtre os de maior valor, e cobre o retorno. Como líder, você também pode transferir um orçamento em aberto para outro vendedor da sua loja.', WARM),
  'l10': ('Pipeline e Visitas mostram em que etapa estão os clientes do time, e as visitas registradas. E no Resumo, as Top oportunidades destacam os maiores orçamentos abertos da loja.', WARM),
  'l11': ('Em Aprovações chegam os descontos acima da alçada do vendedor. Você aprova até vinte e cinco por cento. Acima disso, quem aprova é a coordenação, até trinta e um por cento. Só o superadmin não tem limite. Responda rápido: o cliente está esperando.', WARM),
  'l12': ('Em Escala, você organiza os dias de trabalho, de folga e de férias do time, só por dias.', WARM),
  'l13': ('Em Etiquetas, você gera os QR codes de todos os produtos ativos de uma vez. Escolha o tamanho, e imprima direto em folhas A quatro. O tablet lê a etiqueta, e já coloca o item no carrinho.', WARM),
  'l14': ('Agora, a Central Águia. O Águia não substitui o vendedor, nem o líder da loja: ele entra como reforço em oportunidades em risco, de qualquer loja, e devolve a negociação com o resultado registrado.', WARM),
  'l15': ('Em cima, você vê quantas oportunidades estão disponíveis, quanto dinheiro está em risco, quantas você está apoiando agora, e quanto foi recuperado hoje.', WARM),
  'l16': ('Cada card mostra o valor, o produto, o cliente, o vendedor e o líder da loja. Mostra também quando vence, e a última interação. Em Por que apareceu aqui, você entende o motivo: sem resposta há dias, orçamento de alto valor, ou cliente que já visitou a loja. E você filtra por loja, e por prioridade: Crítica, Alta e Atenção.', WARM),
  'l17': ('Toque em Ver últimas mensagens para entender a conversa, e em Entrar como Águia para assumir o apoio. O card também mostra o bônus Águia estimado. E lembre: o vendedor continua dono da venda.', WARM),
  'l18': ('O Modo Caça mostra uma oportunidade por vez, com foco total. Em Desempenho, você vê os seus resultados e o seu bônus. E em Configurações ficam as regras do Águia.', WARM),
  'l19': ('A rotina do líder: ao abrir a loja, os contatos do dia e a atenção do líder. Durante o dia, as aprovações. E sempre que possível, a Central Águia. Antes de ir, confira o checklist e faça cada item no seu painel.', HOT),
  'l20': ('Com isso, você completou a trilha do Portal, do começo do dia até a Central Águia. Boas vendas!', HOT),
}
only = sys.argv[1:] or list(LINES)
key = os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected')
os.makedirs('audio/vo', exist_ok=True)
for k in only:
    text, vs = LINES[k]
    body = json.dumps({'text': text, 'model_id': 'eleven_multilingual_v2', 'voice_settings': vs}).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192',
                                 data=body, headers={'xi-api-key': key, 'Content-Type': 'application/json'})
    d = json.load(urllib.request.urlopen(req, timeout=120))
    open(f'audio/vo/{k}.mp3', 'wb').write(base64.b64decode(d['audio_base64']))
    json.dump(d['alignment'], open(f'audio/vo/{k}.json', 'w'), ensure_ascii=False)
    print(k, round(d['alignment']['character_end_times_seconds'][-1], 2))
