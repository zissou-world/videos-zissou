"""Trilha original (ElevenLabs Music) com as seções no tempo do filme. Uso: python3 scripts/music.py [seed] -> audio/music.mp3"""
import json, os, sys, urllib.request
F = json.load(open('src/film.json')); V = F['vo']; CH = {c['n']: c['t'] for c in F['chapters']}
B = [0, V['s02'] - .05, CH[1] - .3, CH[2] - .3, CH[3] - .3, CH[4] - .3, CH[5] - .3, V['s21'] - .25, V['s24'] - .5, V['s26'] - .05, F['duration']]
S = [('Opening', ['dark cinematic ambient, low pulse, shimmering riser building tension to a huge hit at the very end'], ['drums', 'melody']),
     ('Hook', ['massive cinematic hit at the very start, then the energy suddenly slows down to a suspended, airy pad, curious'], ['fast drums']),
     ('Unhurried', ['warm unhurried groove, felt piano, soft brushed beat, relaxed and confident, slow 84 bpm'], ['aggressive', 'fast']),
     ('Questions', ['intimate solo piano with soft warm strings, tender, attentive, listening, calm'], ['drums']),
     ('Connection', ['optimistic cinematic groove slowly building, piano ostinato, light drums entering, hopeful'], ['dark']),
     ('Trust', ['confident uplifting pop orchestral groove, driving drums, bright strings, claps, positive energy 112 bpm'], ['sad']),
     ('Purpose', ['drop to emotional piano, then a big heartfelt swell of strings, inspiring, goosebumps, rising to a peak'], ['comedy']),
     ('Mantra', ['three huge epic cinematic drum hits with silence between them, powerful, building intensity'], ['soft']),
     ('Anthem', ['triumphant energetic anthem, full orchestra and big drums, euphoric, motivational, building to a climax'], ['soft']),
     ('Finale', ['massive final hit at the very start, then a warm sustained triumphant chord with shimmer, resolving, clean ending'], ['fade out abruptly'])]
ms = [round((B[i + 1] - B[i]) * 1000) for i in range(len(S))]
plan = {'positive_global_styles': ['motivational cinematic score', 'piano, strings, modern cinematic drums', 'instrumental', 'premium brand film, sleek and minimalist'],
        'negative_global_styles': ['vocals', 'choir', 'singing', 'lyrics', 'guitar solo', 'dubstep', 'cheesy', 'distortion', 'EDM', 'jingle bells'],
        'sections': [{'section_name': n, 'positive_local_styles': a, 'negative_local_styles': b, 'duration_ms': d, 'lines': []} for (n, a, b), d in zip(S, ms)]}
body = {'composition_plan': plan, 'model_id': 'music_v1'}
if len(sys.argv) > 1: body['seed'] = int(sys.argv[1])
req = urllib.request.Request('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', data=json.dumps(body).encode(),
                             headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
open('audio/music.mp3', 'wb').write(urllib.request.urlopen(req, timeout=900).read())
print('ok', sum(ms), [round(b, 2) for b in B])
