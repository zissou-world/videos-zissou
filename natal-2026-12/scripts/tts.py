"""Narração com a voz clonada do Marcio (ElevenLabs, tempos por caractere), com contexto da fala anterior e da seguinte.
Uso: python3 scripts/tts.py [s01 s02 ...]   (lê roteiro.json, grava em audio/vo/)"""
import json, base64, os, sys, urllib.request
VOICE = 'cJSKs33JAhtkV2YLS9Cd'
STY = {'SOFT': dict(stability=.6, similarity_boost=.75, style=.2, speed=1.0, use_speaker_boost=True),
       'WARM': dict(stability=.55, similarity_boost=.75, style=.28, speed=1.03, use_speaker_boost=True),
       'RISE': dict(stability=.48, similarity_boost=.74, style=.36, speed=1.04, use_speaker_boost=True),
       'PEAK': dict(stability=.38, similarity_boost=.72, style=.55, speed=1.04, use_speaker_boost=True)}
E = json.load(open('roteiro.json'))['lines']; keys = list(E); only = sys.argv[1:] or keys
os.makedirs('audio/vo', exist_ok=True)
for k in only:
    i = keys.index(k); text, st = E[k]
    body = {'text': text, 'model_id': 'eleven_multilingual_v2', 'language_code': 'pt', 'voice_settings': STY[st]}
    if i: body['previous_text'] = E[keys[i - 1]][0]
    if i + 1 < len(keys): body['next_text'] = E[keys[i + 1]][0]
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192',
                                 data=json.dumps(body).encode(), headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
    d = json.load(urllib.request.urlopen(req, timeout=180))
    open(f'audio/vo/{k}.mp3', 'wb').write(base64.b64decode(d['audio_base64']))
    json.dump(d['alignment'], open(f'audio/vo/{k}.json', 'w'), ensure_ascii=False)
    print(k, round(d['alignment']['character_end_times_seconds'][-1], 2), flush=True)
