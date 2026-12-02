"""Narração de um episódio com a voz clonada (ElevenLabs, tempos por caractere).
Uso: python3 scripts/tts.py ep01 [s1 s2 ...]   (lê episodios/ep01.json, grava em audio/vo/ep01/)"""
import json, base64, os, sys, urllib.request
VOICE = 'cJSKs33JAhtkV2YLS9Cd'
STY = {'SOFT': dict(stability=.64, similarity_boost=.74, style=.16, speed=.92, use_speaker_boost=True),
       'WARM': dict(stability=.58, similarity_boost=.74, style=.24, speed=.96, use_speaker_boost=True),
       'RISE': dict(stability=.5, similarity_boost=.72, style=.34, speed=.98, use_speaker_boost=True),
       'PEAK': dict(stability=.36, similarity_boost=.72, style=.55, speed=1.0, use_speaker_boost=True)}
ep = sys.argv[1]; E = json.load(open(f'episodios/{ep}.json')); only = sys.argv[2:] or list(E['lines'])
os.makedirs(f'audio/vo/{ep}', exist_ok=True)
for k in only:
    text, st = E['lines'][k]
    body = json.dumps({'text': text, 'model_id': 'eleven_multilingual_v2', 'voice_settings': STY[st]}).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192',
                                 data=body, headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
    d = json.load(urllib.request.urlopen(req, timeout=120))
    open(f'audio/vo/{ep}/{k}.mp3', 'wb').write(base64.b64decode(d['audio_base64']))
    json.dump(d['alignment'], open(f'audio/vo/{ep}/{k}.json', 'w'), ensure_ascii=False)
    print(k, round(d['alignment']['character_end_times_seconds'][-1], 2))
