"""Trilha do episódio (ElevenLabs Music), seções no tempo do roteiro. Uso: python3 scripts/music.py audio/ep01_music.mp3 [seed]"""
import json, os, sys, urllib.request
G = ['emotional inspiring cinematic score', 'piano, warm strings and modern cinematic drums', 'instrumental', 'uplifting, crescendo, hopeful', '84 bpm feel']
N = ['vocals', 'choir', 'singing', 'lyrics', 'guitar solo', 'dubstep', 'cheesy', 'distortion', 'aggressive', 'EDM']
B = [0, 4.7, 12.3, 27.3, 30.4, 44.2, 54.0, 69.0, 76.48]
S = [('Opening', ['dark cinematic riser with shimmer, deep soft boom at 2.3 seconds'], ['drums']),
     ('Good morning', ['warm hopeful piano, gentle strings entering, sunrise feeling'], ['drums']),
     ('Pride build', ['steady pulse building, strings rising, anticipation'], ['calm']),
     ('Burst', ['big uplifting hit at the start, joyful energy'], ['soft intro']),
     ('Team anthem', ['driving inspiring drums and strings, warriors, united, growing'], ['sad']),
     ('Heart', ['drop to intimate piano and soft strings, heartfelt, moving'], ['drums']),
     ('Crescendo', ['emotional crescendo building to a powerful climax, full drums and strings'], ['calm']),
     ('Finale', ['triumphant final hit then warm resolution, proud'], ['fade out slowly'])]
ms = [round((B[i + 1] - B[i]) * 1000) for i in range(len(S))]
plan = {'positive_global_styles': G, 'negative_global_styles': N,
        'sections': [{'section_name': n, 'positive_local_styles': p, 'negative_local_styles': q, 'duration_ms': d, 'lines': []} for (n, p, q), d in zip(S, ms)]}
body = {'composition_plan': plan, 'model_id': 'music_v1'}
if len(sys.argv) > 2: body['seed'] = int(sys.argv[2])
req = urllib.request.Request('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', data=json.dumps(body).encode(),
                             headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
open(sys.argv[1], 'wb').write(urllib.request.urlopen(req, timeout=900).read())
print('ok', sys.argv[1], sum(ms))
