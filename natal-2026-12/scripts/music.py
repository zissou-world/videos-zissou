"""Trilha original de Natal (ElevenLabs Music) com as seções no tempo do filme. Uso: python3 scripts/music.py [seed] -> audio/music.mp3"""
import json, os, sys, urllib.request
F = json.load(open('src/film.json')); V = F['vo']; CH = {c['n']: c['t'] for c in F['chapters']}
W = lambda l, x: next(w['t'] for w in F['words'] if w['line'] == l and w['w'] == x)
B = [0, W('s03', 'presentes') - .15, CH[1] - .2, CH[4] - .2, CH[5] - .2, V['s27'] - .4, V['s28'] - .15, F['duration']]
S = [('Opening', ['intimate magical Christmas opening, soft felt piano and celesta, warm sustained strings, gentle wonder, slow 72 bpm'], ['drums']),
     ('Campaign', ['soft warm cinematic swell at the very start, then elegant warm piano with light pizzicato strings and a subtle shaker, hopeful'], ['aggressive']),
     ('Kits', ['cozy elegant light groove 92 bpm, felt piano, pizzicato strings, soft brushed drums, delicate glockenspiel, warm and premium, steady and unobtrusive'], ['aggressive', 'dark']),
     ('Build your own', ['same cozy groove with a little more momentum, light claps, optimistic, curious, bright pizzicato'], ['dark', 'aggressive']),
     ('Finishing', ['drop to delicate tender piano and celesta, warm strings, careful and gentle, like wrapping a gift'], ['drums']),
     ('Moment', ['emotional heartfelt swell of warm strings and glockenspiel, rising, goosebumps'], ['dark']),
     ('Finale', ['joyful warm full arrangement with bells and strings at the very start, then a warm sustained resolving chord with shimmer, clean ending'], ['fade out abruptly'])]
ms = [round((B[i + 1] - B[i]) * 1000) for i in range(len(S))]
plan = {'positive_global_styles': ['warm premium Christmas brand film score', 'piano, celesta, strings, glockenspiel', 'instrumental', 'elegant, cozy, Apple-ad minimal'],
        'negative_global_styles': ['vocals', 'choir', 'singing', 'lyrics', 'jingle bells melody', 'cheesy', 'EDM', 'distortion', 'guitar solo', 'trap'],
        'sections': [{'section_name': n, 'positive_local_styles': a, 'negative_local_styles': b, 'duration_ms': d, 'lines': []} for (n, a, b), d in zip(S, ms)]}
body = {'composition_plan': plan, 'model_id': 'music_v1'}
if len(sys.argv) > 1: body['seed'] = int(sys.argv[1])
req = urllib.request.Request('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', data=json.dumps(body).encode(),
                             headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
open('audio/music.mp3', 'wb').write(urllib.request.urlopen(req, timeout=900).read())
print('ok', sum(ms), [round(b, 2) for b in B])
