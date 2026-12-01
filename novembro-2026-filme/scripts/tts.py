"""Narração do filme de novembro com a voz clonada (ElevenLabs, tempos por caractere). Uso: python3 scripts/tts.py [n1 n2 ...]"""
import json, base64, os, sys, urllib.request
VOICE = 'cJSKs33JAhtkV2YLS9Cd'
SOFT = dict(stability=.66, similarity_boost=.74, style=.14, speed=.9, use_speaker_boost=True)     # abertura, íntimo
WARM = dict(stability=.6, similarity_boost=.74, style=.2, speed=.94, use_speaker_boost=True)
RISE = dict(stability=.5, similarity_boost=.72, style=.32, speed=.98, use_speaker_boost=True)     # números, empolgação
PEAK = dict(stability=.42, similarity_boost=.72, style=.45, speed=.95, use_speaker_boost=True)
LINES = {
  'n1': ('Todo recorde começa do mesmo jeito.', SOFT),
  'n2': ('Com uma porta que se abre... e alguém que decide fazer um pouco mais.', SOFT),
  'n3': ('Novembro começou como qualquer outro mês. Um bom dia. Um cliente entrando. Uma conversa sem pressa.', WARM),
  'n4': ('Mas, dia após dia, alguma coisa foi mudando. Cada atendimento virou confiança. Cada confiança virou uma venda. E o gráfico começou a subir.', WARM),
  'n5': ('Aí chegou a Black Friday. Em sete dias, mais de dois milhões de reais.', RISE),
  'n6': ('E no dia vinte e sete, o melhor dia do mês: setenta e dois pedidos, em um único dia.', RISE),
  'n7': ('No fim do mês, os números contaram a nossa história.', WARM),
  'n8': ('Cinco vírgula cinco milhões de reais. Quase o dobro de outubro.', PEAK),
  'n9': ('O maior mês da história da Ziçu.', PEAK),
  'n10': ('Mil e quarenta e dois pedidos. Quase trinta e cinco por dia, contra dezenove em outubro. E seiscentos e quarenta e sete clientes que conheceram a Ziçu pela primeira vez.', RISE),
  'n11': ('Gente do Acre ao Rio Grande do Sul. Vinte e dois estados, e o Distrito Federal.', WARM),
  'n12': ('Foram quase oitocentos travesseiros, e trezentos e quarenta e seis colchões. Cada um, uma noite melhor na casa de alguém.', WARM),
  'n13': ('O Blue Gê Três foi o campeão: um vírgula seis milhão de reais. Junto com o Coral Firme, quase três milhões.', RISE),
  'n14': ('Mas nenhum número conta a parte mais importante. Por trás de cada pedido, tem uma pessoa. Tem um time. Tem você.', SOFT),
  'n14b': ('Tem o time de vendas, nas lojas e no online. Tem a tecnologia, o marketing, os produtos, o Supply, o financeiro e o pós-venda. Cada área, cada pessoa, fez novembro acontecer.', WARM),
  'n14c': ('É impressionante o que esse time vem entregando. E é muito orgulho do que a gente está construindo, juntos.', SOFT),
  'n15': ('Obrigado, time. De coração.', SOFT),
  'p1': ('E na nossa Black deste ano, com dez mil reais em prêmios em jogo, quatro nomes chegaram ao pódio.', RISE),
  'p2': ('Em quarto lugar, Silvia Mendes, da loja Gabriel.', RISE),
  'p3': ('Em terceiro, Luzia Soares, da loja Melo Alves.', RISE),
  'p4': ('Em segundo, Margarida Rodrigues, da loja Normandia.', RISE),
  'p5': ('E em primeiro lugar... Lucas Gonçalves, da loja Itaim!', PEAK),
  'p6': ('Parabéns, campeões! Vocês mostraram do que esse time é capaz.', PEAK),
  'n16': ('Dois mil e vinte e seis já é o maior ano da nossa história: quase trinta milhões de reais. E ainda falta dezembro.', WARM),
  'n17': ('E dezembro vai ser incrível. Teremos ações especiais, pensadas nos nossos clientes. E o cashback de novembro vai ser a sua ferramenta de negociação na loja: com ele, você fecha ainda mais negócios.', RISE),
  'n18': ('E o time vai ter várias premiações e incentivos. Quem performa, cresce. E é valorizado por isso.', RISE),
  'n19': ('Novembro foi histórico. Agora, vamos fazer dezembro ainda maior.', PEAK),
}
only = sys.argv[1:] or list(LINES)
os.makedirs('audio/vo', exist_ok=True)
for k in only:
    text, vs = LINES[k]
    body = json.dumps({'text': text, 'model_id': 'eleven_multilingual_v2', 'voice_settings': vs}).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192',
                                 data=body, headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
    d = json.load(urllib.request.urlopen(req, timeout=120))
    open(f'audio/vo/{k}.mp3', 'wb').write(base64.b64decode(d['audio_base64']))
    json.dump(d['alignment'], open(f'audio/vo/{k}.json', 'w'), ensure_ascii=False)
    print(k, round(d['alignment']['character_end_times_seconds'][-1], 2))
