"""Campanha de dezembro: gera a fala (voz Jonas, tempos por letra) e confere a transcrição.
Uso: python3 scripts/sirene_voz.py [nº da tomada]"""
import json, os, sys, base64, urllib.request
KEY = os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected')
TXT = ("Time, um recado importante! Dezembro chegou, e com ele uma grande oportunidade de vendas! "
       "A ideia é simples: ajudar o cliente a começar o ano novo dormindo melhor, e ainda fazer o bem, doando o colchão antigo. "
       "Bora entender como funciona? "
       "São duas condições, e tudo depende da marca do colchão que o cliente tem hoje. "
       "Se for de outra marca, ele ganha quinze por cento de desconto em qualquer modelo de colchão Ziçu. "
       "Se ele já tem um Ziçu, cinquenta por cento do valor que pagou no antigo viram crédito pra comprar o novo. "
       "Mas atenção: esse crédito vale só pro mesmo modelo, ou pra um modelo superior. Nunca pra um modelo inferior. "
       "Por exemplo: o cliente pagou seis mil reais no Ziçu antigo? Ele ganha três mil reais de crédito pro novo, respeitando a regra do modelo. "
       "Em troca, o cliente se compromete a doar o colchão antigo. "
       "Em São Paulo, a gente recomenda a Uníbes. Nas outras cidades, o cliente escolhe uma instituição de confiança. "
       "E um ponto muito importante: o agendamento e a retirada são combinados direto com a instituição, sem envolver a logística da Ziçu. "
       "Essa campanha é baseada em confiança. A gente acredita na palavra do cliente. "
       "O nosso papel é incentivar, orientar e facilitar a renovação do sono, ajudando também quem precisa. "
       "Então, time: trabalhem suas carteiras, liguem pros clientes antigos e apresentem essa condição. "
       "É venda nova, cliente fiel, e ainda fazendo o bem. Conto com vocês. Bora vender!")
tk = sys.argv[1] if len(sys.argv) > 1 else '1'
body = {'text': TXT, 'model_id': 'eleven_multilingual_v2', 'language_code': 'pt', 'voice_settings': {'stability': .32, 'similarity_boost': .8, 'style': .55, 'use_speaker_boost': True, 'speed': float(os.environ.get('SPEED', 1))}}
req = urllib.request.Request('https://api.elevenlabs.io/v1/text-to-speech/IGmfzACCDHYu8YfQJuVi/with-timestamps?output_format=mp3_44100_192', data=json.dumps(body).encode(), headers={'xi-api-key': KEY, 'Content-Type': 'application/json'})
r = json.loads(urllib.request.urlopen(req, timeout=300).read())
out = f'audio/dz/voz{tk}'; open(out + '.mp3', 'wb').write(base64.b64decode(r['audio_base64'])); json.dump(r['alignment'], open(out + '.json', 'w'), ensure_ascii=False)
bd = '----lb'; data = (f'--{bd}\r\nContent-Disposition: form-data; name="model_id"\r\n\r\nscribe_v1\r\n--{bd}\r\nContent-Disposition: form-data; name="language_code"\r\n\r\npt\r\n--{bd}\r\nContent-Disposition: form-data; name="file"; filename="a.mp3"\r\nContent-Type: audio/mpeg\r\n\r\n').encode() + open(out + '.mp3', 'rb').read() + f'\r\n--{bd}--\r\n'.encode()
q = urllib.request.Request('https://api.elevenlabs.io/v1/speech-to-text', data=data, headers={'xi-api-key': KEY, 'Content-Type': f'multipart/form-data; boundary={bd}'})
print(f'tomada {tk}: {r["alignment"]["character_end_times_seconds"][-1]:.2f}s')
print(json.loads(urllib.request.urlopen(q, timeout=300).read())['text'])
