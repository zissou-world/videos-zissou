"""Locução com a voz clonada (ElevenLabs, com tempos por caractere). Uso: python3 scripts/tts.py [v1 v2 ...]"""
import json, base64, os, sys, urllib.request
VOICE = 'cJSKs33JAhtkV2YLS9Cd'
WARM = dict(stability=.55, similarity_boost=.72, style=.28, speed=1.0, use_speaker_boost=True)
HOT = dict(stability=.48, similarity_boost=.72, style=.38, speed=1.02, use_speaker_boost=True)
BUILD = dict(stability=.42, similarity_boost=.72, style=.45, speed=1.08, use_speaker_boost=True)
PEAK = dict(stability=.30, similarity_boost=.72, style=.65, speed=1.0, use_speaker_boost=True)
LINES = {
  'v1': ('Time, olha o que a gente construiu juntos.', WARM),
  'v2': ('Cada conversa, cada atendimento, cada pessoa que fez acontecer...', WARM),
  'v3a': ('Batemos a marca histórica de...', BUILD),
  'v3': ('MIL pedidos em novembro!!!', dict(stability=.25, similarity_boost=.7, style=.8, speed=1.0, use_speaker_boost=True)),   # take escolhido: mais energia
  'v4': ('Essa conquista tem a dedicação de todas as áreas. E tem um pedaço de cada um de vocês.', WARM),
  'v5': ('Que orgulho desse time! Pode tocar a buzina... porque essa conquista é nossa!', HOT),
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
