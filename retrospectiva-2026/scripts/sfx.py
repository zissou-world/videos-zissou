"""Efeitos de trailer (ElevenLabs Sound Effects): subida de tensão e grave de impacto. Uso: python3 scripts/sfx.py"""
import json, os, urllib.request, urllib.error
KEY = os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected')
FX = {'riser': ('cinematic trailer riser, rising tension swell with reversed cymbal and string crescendo building to a peak, no impact at the end', 2.2),
      'boom': ('deep cinematic trailer sub boom impact, huge low frequency hit with long tail, movie trailer', 3.0),
      'boom2026': ('single deep soft cinematic sub drop hit with gentle reverb tail, emotional, minimal', 3.0)}
for name, (text, dur) in FX.items():
    req = urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation', data=json.dumps({'text': text, 'duration_seconds': dur, 'prompt_influence': .6}).encode(),
                                 headers={'xi-api-key': KEY, 'Content-Type': 'application/json'})
    try:
        open(f'audio/sfx/{name}.mp3', 'wb').write(urllib.request.urlopen(req, timeout=120).read()); print('ok', name)
    except urllib.error.HTTPError as e:
        print('erro', name, e.code, e.read()[:300])
