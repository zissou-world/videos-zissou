"""Efeitos de Natal (ElevenLabs Sound Effects). Uso: python3 scripts/sfxgen.py [nome ...] -> audio/sfx/<nome>.mp3"""
import json, os, sys, urllib.request
FX = {
 'chime': ('soft magical christmas bell chime with gentle sparkle shimmer, warm and elegant, single gesture, no melody', 2.0),
 'paper': ('soft tissue paper being folded and smoothed by hands, close, delicate crinkle, clean', 2.0),
 'ribbon': ('smooth satin ribbon sliding and swishing, soft silky fabric swish, close and clean', 1.2),
 'lid': ('cardboard gift box lid placed gently onto box, soft muted thud with light friction, close', 1.0),
 'pen': ('pen writing handwritten words on thick paper card, soft scratching, close and intimate', 3.0),
 'lights_on': ('string of christmas fairy lights turning on one by one, tiny soft electric clicks and magical twinkling sparkle', 2.5),
 'soft_hit': ('soft warm cinematic low boom hit with airy shimmer tail, gentle and premium, not aggressive', 2.0),
}
for n in (sys.argv[1:] or FX):
    p, d = FX[n]
    req = urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_192', data=json.dumps({'text': p, 'duration_seconds': d, 'prompt_influence': 0.45}).encode(),
                                 headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
    open(f'audio/sfx/{n}.mp3', 'wb').write(urllib.request.urlopen(req, timeout=300).read()); print('ok', n)
