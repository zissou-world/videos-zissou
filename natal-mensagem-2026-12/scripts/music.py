"""Trilha original da mensagem de Natal (ElevenLabs Music), seções no tempo das falas. Uso: python3 scripts/music.py audio/music.mp3 [seed]"""
import json, os, sys, urllib.request
T = json.load(open('src/timing.json')); L = T['LS']; D = T['D']
G = ['cinematic emotional Christmas film score, heartfelt and warm', 'felt piano, celesta, glockenspiel, soft sleigh bells, warm string orchestra, gentle french horns', 'instrumental', 'tender, nostalgic, grateful, hopeful, intimate', '72 bpm']
N = ['vocals', 'choir', 'singing', 'lyrics', 'electronic', 'synth bass', 'trap', 'rock', 'distortion', 'cheesy jingle', 'loud drums', 'comedy']
B = [0, L['n1'] - .2, 18.2, 21.2, 25.4, 41.0, 49.0, 58.3, 62.2, round(D + .6, 1)]
S = [('Intro', ['music box and celesta playing a delicate lullaby melody alone, soft night atmosphere, very quiet'], ['drums', 'strings']),
     ('Verse one', ['tender felt piano melody with soft sustained strings underneath, intimate and warm, like a quiet night at home'], ['drums', 'brass']),
     ('Lift', ['gentle swell of strings and a soft cymbal roll, rising into light'], ['drums']),
     ('Open', ['shimmering bells and glockenspiel over warm open strings, a sense of wonder, the melody returns brighter'], ['drums']),
     ('Verse two', ['the piano melody with fuller warm strings and soft horns, embracing and heartfelt, gentle forward motion'], ['big drums']),
     ('Build', ['strings build slowly with emotion, soft timpani pulse, growing warmth and gratitude'], ['big drums']),
     ('Rise', ['big emotional build, full strings and horns rising, celesta sparkles, swelling towards a climax'], ['drums kit']),
     ('Peak', ['triumphant warm climax, full orchestra with sleigh bells and glockenspiel, joyful and moving'], ['drum kit']),
     ('Outro', ['soft resolution, solo piano and celesta echo the lullaby, final sustained warm chord ringing out with bells'], ['abrupt ending', 'drums'])]
ms = [round((B[i + 1] - B[i]) * 1000) for i in range(len(S))]
plan = {'positive_global_styles': G, 'negative_global_styles': N,
        'sections': [{'section_name': n, 'positive_local_styles': p, 'negative_local_styles': q, 'duration_ms': d, 'lines': []} for (n, p, q), d in zip(S, ms)]}
body = {'composition_plan': plan, 'model_id': 'music_v1'}
if len(sys.argv) > 2: body['seed'] = int(sys.argv[2])
req = urllib.request.Request('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', data=json.dumps(body).encode(),
                             headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
try:
    open(sys.argv[1], 'wb').write(urllib.request.urlopen(req, timeout=900).read()); print('ok', sys.argv[1], sum(ms), ms)
except urllib.error.HTTPError as e:
    print('erro', e.code, e.read()[:400])
