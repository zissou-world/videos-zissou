"""Trilha original (ElevenLabs Music) no tempo das reações. Uso: python3 scripts/music.py [seed] -> audio/music.mp3"""
import json, os, sys, urllib.request
T = json.load(open('src/timeline.json')); R0, S, n = T['intro'], T['seg'], len(T['reactions']); D = R0 + n * S + T['outro']
r = lambda i: R0 + i * S
B = [0, R0, r(6), r(8), r(9), D]
SEC = [('Intro', ['delicate magical opening, celesta and soft harp shimmer, curious, building gently'], ['drums']),
       ('Playful', ['playful sophisticated groove, pizzicato strings, marimba, glockenspiel, light finger snaps, whimsical and charming, 112 bpm'], ['sad']),
       ('Tender', ['softer tender section, warm felt piano and gentle strings, slightly melancholic then dreamy lullaby'], ['drums', 'fast']),
       ('Celebration', ['joyful celebration burst, bright brass stabs, claps, full orchestra, festive'], ['soft']),
       ('Finale', ['warm happy resolution, playful orchestral final cadence with a clean button ending'], ['fade out abruptly'])]
ms = [round((B[i + 1] - B[i]) * 1000) for i in range(len(SEC))]
plan = {'positive_global_styles': ['premium animated film score', 'whimsical orchestral', 'instrumental', 'polished and elegant, Pixar-like charm'],
        'negative_global_styles': ['vocals', 'choir', 'singing', 'lyrics', 'EDM', 'dubstep', 'distortion', 'cheap', 'kazoo', 'jingle bells'],
        'sections': [{'section_name': a, 'positive_local_styles': b, 'negative_local_styles': c, 'duration_ms': d, 'lines': []} for (a, b, c), d in zip(SEC, ms)]}
body = {'composition_plan': plan, 'model_id': 'music_v1'}
if len(sys.argv) > 1: body['seed'] = int(sys.argv[1])
req = urllib.request.Request('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', data=json.dumps(body).encode(),
                             headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
open('audio/music.mp3', 'wb').write(urllib.request.urlopen(req, timeout=900).read())
print('ok', sum(ms), [round(b, 2) for b in B])
