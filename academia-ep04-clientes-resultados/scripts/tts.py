"""Falas com a voz clonada (ElevenLabs, com tempos por caractere). Uso: python3 scripts/tts.py [l1 l2 ...]"""
import json, base64, os, sys, urllib.request
VOICE = 'cJSKs33JAhtkV2YLS9Cd'
CALM = dict(stability=.65, similarity_boost=.72, style=.15, speed=.93, use_speaker_boost=True)
WARM = dict(stability=.63, similarity_boost=.72, style=.18, speed=.94, use_speaker_boost=True)
HOT = dict(stability=.58, similarity_boost=.72, style=.25, speed=.95, use_speaker_boost=True)
LINES = {
  'l1': ('A sua próxima venda pode já estar na sua lista de clientes. E o seu painel mostra onde você pode crescer.', dict(stability=.62, similarity_boost=.72, style=.2, speed=.9, use_speaker_boost=True)),
  'l2': ('Nem toda venda começa com um cliente novo. Muitas começam com quem já comprou e confia na Ziçu. E no final do vídeo, você vai saber ler os seus números como um gerente.', WARM),
  'l3': ('No Atendimento VIP ficam clientes de alto valor e com intenção real de compra. Pegue um, entre em contato rápido, e registre o resultado e o motivo.', WARM),
  'l4': ('Na Minha Carteira estão os seus clientes, por oportunidade: aniversário, hora de trocar o colchão, quem comprou colchão e não levou travesseiro, e quem sumiu. Escolha um filtro, mande a mensagem, e registre o contato.', WARM),
  'l5': ('Na campanha Black, o cliente que escolheu retirar o presente na loja aparece aqui. Veja os agendados do dia, separe, e toque em Entregar presente, conferindo o cliente pelo QR ou pelo código. Essa tela só vale enquanto a campanha estiver no ar.', WARM),
  'l6': ('Em Minha Evolução, você vê conversão, receita e tíquete médio, e compara com os meses anteriores. Troque o período: três meses, seis meses ou um ano.', CALM),
  'l7': ('Os gráficos mostram a tendência. Conversão caindo? Reveja o follow-up. Tíquete caindo? Ofereça o ritual completo.', HOT),
  'l8': ('Aqui ficam os produtos que você mais vende, e onde você pode crescer.', WARM),
  'l9': ('Abra o Ziirênk: lá está o ranking, com as premiações. A posição vem só das vendas pagas, descontados os reembolsos. Veja quanto falta e suba no ranking.', WARM),
  'l10': ('Em Feedback ficam as orientações e os reconhecimentos da sua liderança. Leia, e use cada um deles na sua evolução.', CALM),
  'l11': ('Quando a coordenação vier fazer a auditoria, abra o QR Check-in da Auditoria e mostre esta tela. O código muda a cada poucos segundos.', WARM),
  'l12': ('Todo dia: um VIP e cinco contatos da carteira. Uma vez por dia, os seus números. Uma vez por semana, o ranking. Antes de ir, confira o checklist e faça cada item no seu portal.', HOT),
  'l13': ('Parabéns: você concluiu a trilha do vendedor! Se você é líder, o vídeo cinco é o seu. Bora vender!', HOT),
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
