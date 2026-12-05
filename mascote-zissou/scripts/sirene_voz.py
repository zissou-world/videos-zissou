"""Little Blue de plantão: gera a fala (voz Jonas, tempos por letra) e confere a transcrição.
Uso: python3 scripts/sirene_voz.py [nº da tomada]"""
import json, os, sys, base64, urllib.request
KEY = os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected')
TXT = ("Olá, time! Prazer, eu sou o Little Blue, o mascote da Ziçu. A gente vai se ver muito por aqui! "
       "E hoje eu tô de plantão pra lembrar vocês: a ação de desconto dos travesseiros, de quinze e vinte e cinco por cento, "
       "já acontece automaticamente quando o cliente vai finalizar a compra. Não é necessário colocar no orçamento. "
       "Se a gente coloca no orçamento, o desconto fica maior pro cliente, e a gente tem prejuízo. Fiquem atentos a isso! "
       "Obrigado, e agradeço a compreensão de todos. Em breve eu volto com mais dicas e informações pra vocês!")
tk = sys.argv[1] if len(sys.argv) > 1 else '1'
body = {'text': TXT, 'model_id': 'eleven_multilingual_v2', 'language_code': 'pt', 'voice_settings': {'stability': .32, 'similarity_boost': .8, 'style': .55, 'use_speaker_boost': True, 'speed': float(os.environ.get('SPEED', 1))}}
req = urllib.request.Request('https://api.elevenlabs.io/v1/text-to-speech/IGmfzACCDHYu8YfQJuVi/with-timestamps?output_format=mp3_44100_192', data=json.dumps(body).encode(), headers={'xi-api-key': KEY, 'Content-Type': 'application/json'})
r = json.loads(urllib.request.urlopen(req, timeout=300).read())
out = f'audio/sirene/voz{tk}'; open(out + '.mp3', 'wb').write(base64.b64decode(r['audio_base64'])); json.dump(r['alignment'], open(out + '.json', 'w'), ensure_ascii=False)
bd = '----lb'; data = (f'--{bd}\r\nContent-Disposition: form-data; name="model_id"\r\n\r\nscribe_v1\r\n--{bd}\r\nContent-Disposition: form-data; name="language_code"\r\n\r\npt\r\n--{bd}\r\nContent-Disposition: form-data; name="file"; filename="a.mp3"\r\nContent-Type: audio/mpeg\r\n\r\n').encode() + open(out + '.mp3', 'rb').read() + f'\r\n--{bd}--\r\n'.encode()
q = urllib.request.Request('https://api.elevenlabs.io/v1/speech-to-text', data=data, headers={'xi-api-key': KEY, 'Content-Type': f'multipart/form-data; boundary={bd}'})
print(f'tomada {tk}: {r["alignment"]["character_end_times_seconds"][-1]:.2f}s')
print(json.loads(urllib.request.urlopen(q, timeout=300).read())['text'])
