"""Narração da mensagem de Natal para o time, com a voz clonada (ElevenLabs, tempos por caractere), lida com calma e emoção.
Uso: python3 scripts/tts.py [n1 n2 ...]"""
import json, base64, os, sys, urllib.request
VOICE = 'cJSKs33JAhtkV2YLS9Cd'
SOFT = dict(stability=.55, similarity_boost=.75, style=.32, speed=.9, use_speaker_boost=True)
WARM = dict(stability=.5, similarity_boost=.74, style=.38, speed=.91, use_speaker_boost=True)
PEAK = dict(stability=.42, similarity_boost=.72, style=.5, speed=.9, use_speaker_boost=True)
LINES = {
  'n1': ('Time, durante o ano, vocês colocaram carinho e dedicação em cuidar das noites de tantas pessoas.', SOFT),
  'n2': ('Em cada atendimento, em cada detalhe, ajudaram a levar conforto e bem-estar para a casa dos nossos clientes.', SOFT),
  'n3': ('Neste Natal, chegou a hora de cuidar da nossa noite.', WARM),
  'n4': ('De abraçar quem amamos, estar perto de quem nos faz bem e aproveitar, sem pressa, a alegria de estarmos juntos.', WARM),
  'n5': ('Que o conforto que ajudamos a levar a tantas famílias esteja também na casa de cada um de vocês.', WARM),
  'n6': ('Que esta noite seja cheia de carinho, boas conversas e momentos que virem lembranças felizes.', WARM),
  'n7': ('A Ziçu agradece por todo o cuidado ao longo deste ano e deseja que vocês também se sintam cuidados e acolhidos.', WARM),
  'n8': ('Feliz Natal para vocês e suas famílias! ... Com carinho, Ziçu.', PEAK),  # tomada única; scripts/split_fim.py separa em n8 e n9
}
PREV = {'n8': 'A Ziçu agradece por todo o cuidado ao longo deste ano.'}
only = sys.argv[1:] or list(LINES)
os.makedirs('audio/vo', exist_ok=True)
for k in only:
    text, vs = LINES[k]
    b = {'text': text, 'model_id': 'eleven_multilingual_v2', 'voice_settings': vs}
    if k in PREV: b['previous_text'] = PREV[k]  # contexto para frases curtas (entonação e pronúncia)
    body = json.dumps(b).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192',
                                 data=body, headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
    d = json.load(urllib.request.urlopen(req, timeout=180))
    out = 'n8_full' if k == 'n8' else k
    open(f'audio/vo/{out}.mp3', 'wb').write(base64.b64decode(d['audio_base64']))
    json.dump({'text': text, **d['alignment']}, open(f'audio/vo/{out}.json', 'w'), ensure_ascii=False)
    print(k, round(d['alignment']['character_end_times_seconds'][-1], 2))
