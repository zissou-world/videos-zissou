"""Locução do comercial (ElevenLabs, voz grave de trailer em português do Brasil), com tempos por caractere.
Uso: python3 scripts/tts.py [voice_id] [l1 l2 ...]   (lê roteiro.json, grava em audio/vo/)"""
import json, base64, os, sys, urllib.request
VOICE = sys.argv[1] if len(sys.argv) > 1 and len(sys.argv[1]) > 10 else '7i7dgyCkKt4c16dLtwT3'  # David: grave, de trailer
OUT = os.environ.get('OUT', 'audio/vo')
STY = dict(stability=.5, similarity_boost=.8, style=.3, speed=.92, use_speaker_boost=True)
E = json.load(open('roteiro.json'))['lines']; keys = list(E); only = [a for a in sys.argv[1:] if a in E] or keys
os.makedirs(OUT, exist_ok=True)
for k in only:
    i = keys.index(k)
    body = {'text': E[k], 'model_id': 'eleven_multilingual_v2', 'language_code': 'pt', 'voice_settings': STY}
    if i: body['previous_text'] = E[keys[i - 1]]
    if i + 1 < len(keys): body['next_text'] = E[keys[i + 1]]
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192',
                                 data=json.dumps(body).encode(), headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
    d = json.load(urllib.request.urlopen(req, timeout=180))
    open(f'{OUT}/{k}.mp3', 'wb').write(base64.b64decode(d['audio_base64']))
    json.dump(d['alignment'], open(f'{OUT}/{k}.json', 'w'), ensure_ascii=False)
    print(k, round(d['alignment']['character_end_times_seconds'][-1], 2), flush=True)
