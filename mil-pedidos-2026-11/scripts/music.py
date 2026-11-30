"""Trilha de 25 s (ElevenLabs Music) em seções que seguem o roteiro. Uso: python3 scripts/music.py audio/music.mp3 [seed]"""
import json, os, sys, urllib.request
G = ['premium corporate celebration', 'modern cinematic pop', 'instrumental', '120 bpm', 'polished, uplifting']
N = ['vocals', 'choir', 'singing', 'lyrics', 'guitar solo', 'dubstep', 'cheesy', 'distortion', 'aggressive']
S = [('Opening', ['soft airy piano and warm pads', 'gentle shimmer', 'proud, emotional'], ['drums'], 4200),
     ('Build', ['rising crescendo', 'building drums and riser', 'big anticipation, tension'], ['calm'], 5350),
     ('The hit', ['massive cinematic drum hit at the very start', 'euphoric celebratory groove, stadium energy'], ['soft intro'], 3650),
     ('The team', ['driving uplifting pop beat', 'claps, warm and energetic'], ['calm'], 6100),
     ('Finale', ['triumphant anthem peak', 'final big hit then clean stop'], ['fade out slowly'], 5700)]
plan = {'positive_global_styles': G, 'negative_global_styles': N,
        'sections': [{'section_name': n, 'positive_local_styles': p, 'negative_local_styles': q, 'duration_ms': d, 'lines': []} for n, p, q, d in S]}
body = {'composition_plan': plan, 'model_id': 'music_v1'}
if len(sys.argv) > 2: body['seed'] = int(sys.argv[2])
req = urllib.request.Request('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', data=json.dumps(body).encode(),
                             headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
open(sys.argv[1], 'wb').write(urllib.request.urlopen(req, timeout=600).read())
print('ok', sys.argv[1])
