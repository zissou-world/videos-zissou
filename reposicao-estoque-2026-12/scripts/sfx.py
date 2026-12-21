"""Sons de interface (ElevenLabs Sound Effects). Uso: python3 scripts/sfx.py [nome ...]"""
import json, os, urllib.request, urllib.error
KEY = os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected')
FX = {'click': ('single soft clean UI mouse click, subtle, premium app interface sound', 0.5),
      'typing': ('soft quiet laptop keyboard typing, a few quick keystrokes, clean, close mic', 2.0),
      'pop': ('soft gentle UI notification pop, success confirmation chime, minimal, premium', 1.0),
      'open': ('soft airy UI panel open swoosh, short, subtle, premium app interface', 0.8),
      'print': ('small thermal receipt printer printing a short receipt, quiet whirring paper feed, close mic, clean', 1.6)}
import sys
if len(sys.argv) > 1: FX = {k: FX[k] for k in sys.argv[1:]}
for name, (text, dur) in FX.items():
    req = urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation', data=json.dumps({'text': text, 'duration_seconds': dur, 'prompt_influence': .6}).encode(),
                                 headers={'xi-api-key': KEY, 'Content-Type': 'application/json'})
    try:
        open(f'audio/sfx/{name}.mp3', 'wb').write(urllib.request.urlopen(req, timeout=120).read()); print('ok', name)
    except urllib.error.HTTPError as e:
        print('erro', name, e.code, e.read()[:300])
