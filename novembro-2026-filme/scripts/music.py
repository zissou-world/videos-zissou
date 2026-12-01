"""Trilha do filme (ElevenLabs Music), seções no tempo do roteiro. Uso: python3 scripts/music.py audio/music.mp3 [seed]"""
import json, os, sys, urllib.request
G = ['emotional cinematic film score', 'piano and strings with modern cinematic drums', 'instrumental', 'premium brand film, sleek and minimalist', '80 bpm feel']
N = ['vocals', 'choir', 'singing', 'lyrics', 'guitar solo', 'dubstep', 'cheesy', 'distortion', 'aggressive', 'EDM']
B = [0, 4.5] + [b + 4.5 for b in [9.6, 16.8, 27.4, 40.4, 43.9, 62.0, 82.4, 101.4, 111.6, 130.9, 139.0, 164.3, 174.8]]
S = [('Opening', ['dark cinematic ambient rise, shimmering riser, deep soft boom at 2.3 seconds, then a breath of silence'], ['drums']),
     ('Intro', ['solo felt piano, intimate, sparse, emotional'], ['drums']),
     ('Morning', ['piano with soft warm strings entering, hopeful'], ['drums']),
     ('Rising', ['gentle rhythmic pulse, strings building, momentum'], ['big drums']),
     ('Black Friday', ['driving cinematic percussion, energy rising, anticipation, ticking pulse'], ['calm']),
     ('Reveal riser', ['huge riser and drum roll building tension'], ['calm']),
     ('Triumph', ['massive emotional orchestral hit at the start, triumphant, proud, full drums and strings'], ['soft intro']),
     ('Proud journey', ['uplifting steady cinematic groove, warm, proud, piano ostinato'], ['chaos']),
     ('Gratitude', ['drop to soft piano and gentle strings, intimate, grateful, tender'], ['drums']),
     ('Pride', ['heartfelt emotional swell of strings and piano, proud, moving, goosebumps'], ['drums']),
     ('Podium', ['suspenseful countdown, steady building drums, a soft hit on each reveal, anticipation'], ['sad']),
     ('Champion', ['triumphant celebration, big hit at the start, joyful and proud'], ['calm']),
     ('December', ['building again, hopeful and inspiring, rising drums and strings'], ['sad']),
     ('Finale', ['triumphant final crescendo, big final hit and clean ending'], ['fade out slowly'])]
ms = [round((B[i + 1] - B[i]) * 1000) for i in range(len(S))]
plan = {'positive_global_styles': G, 'negative_global_styles': N,
        'sections': [{'section_name': n, 'positive_local_styles': p, 'negative_local_styles': q, 'duration_ms': d, 'lines': []} for (n, p, q), d in zip(S, ms)]}
body = {'composition_plan': plan, 'model_id': 'music_v1'}
if len(sys.argv) > 2: body['seed'] = int(sys.argv[2])
req = urllib.request.Request('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', data=json.dumps(body).encode(),
                             headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
open(sys.argv[1], 'wb').write(urllib.request.urlopen(req, timeout=900).read())
print('ok', sys.argv[1], sum(ms))
