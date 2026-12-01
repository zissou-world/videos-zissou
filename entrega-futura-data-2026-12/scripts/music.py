"""Trilha do vídeo Entrega futura (ElevenLabs Music), seções no tempo do roteiro. Uso: python3 scripts/music.py audio/music.mp3 [seed]"""
import json, os, sys, urllib.request
G = ['clean modern corporate background music', 'light piano, soft plucks and gentle pulse', 'instrumental', 'calm, positive, focused', '96 bpm']
N = ['vocals', 'choir', 'singing', 'lyrics', 'guitar solo', 'dubstep', 'cheesy', 'distortion', 'aggressive', 'EDM']
B = [0, 7.0, 20.8, 32.0, 38.5]
S = [('Intro', ['soft shimmering intro, gentle and inviting, small lift at 1 second'], ['drums']),
     ('Explain', ['light steady pulse, calm and clear, minimal'], ['big drums']),
     ('Example', ['light steady pulse with soft plucks, focused'], ['big drums']),
     ('Outro', ['warm positive resolution, gentle final chord'], ['fade out slowly'])]
ms = [round((B[i + 1] - B[i]) * 1000) for i in range(len(S))]
plan = {'positive_global_styles': G, 'negative_global_styles': N,
        'sections': [{'section_name': n, 'positive_local_styles': p, 'negative_local_styles': q, 'duration_ms': d, 'lines': []} for (n, p, q), d in zip(S, ms)]}
body = {'composition_plan': plan, 'model_id': 'music_v1'}
if len(sys.argv) > 2: body['seed'] = int(sys.argv[2])
req = urllib.request.Request('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', data=json.dumps(body).encode(),
                             headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
open(sys.argv[1], 'wb').write(urllib.request.urlopen(req, timeout=900).read())
print('ok', sys.argv[1], sum(ms))
