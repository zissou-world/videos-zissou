"""Trilha original curta (ElevenLabs Music) para o Stories de Natal do Macabi Holambra. Uso: python3 scripts/music.py audio/music.mp3 [seed]"""
import json, os, sys, urllib.request
G = ['premium cinematic Christmas music for a luxury commercial', 'celesta, music box, sleigh bells very soft, warm string orchestra, felt piano, glockenspiel shimmer, harp glissando',
     'instrumental', 'magical, elegant, warm, joyful, festive', '84 bpm']
N = ['vocals', 'choir', 'singing', 'lyrics', 'electronic beat', 'synth bass', 'drum kit', 'rock', 'comedy', 'cheesy', 'trap']
S = [('Magic', ['starts immediately: a delicate celesta and music box melody with soft shimmering strings and a gentle harp glissando, building anticipation as something magical assembles'], ['drums'], 4600),
     ('Star', ['a bright magical swell with glockenspiel and a soft bell accent, the warm string orchestra opens up, piano joins with a joyful festive Christmas theme, elegant and moving'], ['drums'], 4800),
     ('End', ['warm final resolution, strings and celesta land on a long ringing major chord with a soft bell shimmer'], ['abrupt ending'], 3000)]
plan = {'positive_global_styles': G, 'negative_global_styles': N, 'sections': [{'section_name': n, 'positive_local_styles': p, 'negative_local_styles': q, 'duration_ms': d, 'lines': []} for n, p, q, d in S]}
body = {'composition_plan': plan, 'model_id': 'music_v1'}
if len(sys.argv) > 2: body['seed'] = int(sys.argv[2])
req = urllib.request.Request('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', data=json.dumps(body).encode(),
                             headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
try: open(sys.argv[1], 'wb').write(urllib.request.urlopen(req, timeout=600).read()); print('ok', sys.argv[1])
except urllib.error.HTTPError as e: print('erro', e.code, e.read()[:400])
