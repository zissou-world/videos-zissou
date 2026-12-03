"""Efeitos e ambientes (ElevenLabs Sound Effects). Uso: python3 scripts/sfxgen.py [nome ...] -> audio/sfx/<nome>.mp3"""
import json, os, sys, urllib.request
FX = {
 'heartbeat': ('single deep cinematic heartbeat, one lub-dub, close and warm, low thump, isolated, no music', 1.0),
 'braam': ('deep cinematic movie trailer braam, huge low brass hit with sub bass boom and long dark reverb tail', 4.0),
 'riser_hit': ('fast reverse cymbal swell rising into a punchy cinematic hit', 1.6),
 'sub_drop': ('deep cinematic sub bass drop boom, clean, powerful, short tail', 2.5),
 'amb_cidade': ('early morning city ambience at sunrise, distant soft traffic, birds chirping, calm and airy, no voices', 20.0),
 'amb_loja': ('inside a calm upscale shopping mall store, soft distant crowd murmur, gentle footsteps, room tone, no music', 20.0),
 'amb_natal': ('cozy christmas shop ambience, soft distant murmur, faint gentle sleigh bells, warm room tone, no music', 20.0),
 'amb_casa': ('quiet cozy bedroom room tone at night, soft fabric rustle, calm, intimate', 15.0),
 'amb_escritorio': ('quiet modern office ambience, soft keyboard typing, paper rustle, gentle room tone, no voices', 15.0),
}
for n in (sys.argv[1:] or FX):
    p, d = FX[n]
    req = urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_192', data=json.dumps({'text': p, 'duration_seconds': d, 'prompt_influence': 0.45}).encode(),
                                 headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
    open(f'audio/sfx/{n}.mp3', 'wb').write(urllib.request.urlopen(req, timeout=300).read()); print('ok', n)
