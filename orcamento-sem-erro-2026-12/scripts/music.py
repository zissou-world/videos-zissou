"""Trilha do treinamento de orçamento por produto (ElevenLabs Music), seções no tempo do roteiro. Uso: python3 scripts/music.py audio/music.mp3 [seed]"""
import json, os, sys, urllib.request
G = ['premium modern tech product film music, minimal and elegant', 'soft felt piano, warm synth pads, delicate plucks, subtle pulse', 'instrumental', 'calm, confident, clear, optimistic', '92 bpm']
N = ['vocals', 'choir', 'singing', 'lyrics', 'guitar solo', 'dubstep', 'cheesy', 'distortion', 'aggressive', 'EDM', 'loud drums']
import json as _j
_T = _j.load(open('src/timing.json')); _C = _T['CH']
_L = _T['LS']
B = [0, _C[0]['b'], _C[1]['a'] - .3, _C[1]['a'] + 2.7, _C[2]['a'] - .3, _C[2]['a'] + 2.7, _C[3]['a'] - .3, _C[3]['a'] + 2.7, _T['WEND'], _L['s12'] - .4, _L['s13'] - .3, round(_T['D'] + .6, 1)]
S = [('Intro', ['shimmering airy intro, single piano notes, soft swell into a gentle lift at the end'], ['drums']),
     ('Part one', ['light steady pulse with soft plucks and warm pads, focused and calm'], ['big drums']),
     ('Lift', ['short airy transition swell'], ['drums']),
     ('Part two', ['same groove, slightly fuller, soft kick and plucks, clear and positive'], ['big drums']),
     ('Lift 2', ['short airy transition swell'], ['drums']),
     ('Part three', ['steady pulse, warm and confident, a bit more movement'], ['big drums']),
     ('Lift 3', ['short airy transition swell'], ['drums']),
     ('Part four', ['steady pulse, calm and reassuring, gentle forward motion'], ['big drums']),
     ('Recap', ['open reflective pads with soft piano motif, gradually building anticipation'], ['drums']),
     ('Care', ['warm heartfelt section, gentle piano melody over soft pads and light pulse, grateful and caring mood'], ['big drums']),
     ('Outro', ['warm uplifting resolution, gentle build then final sustained chord that rings out'], ['abrupt ending'])]
ms = [round((B[i + 1] - B[i]) * 1000) for i in range(len(S))]
plan = {'positive_global_styles': G, 'negative_global_styles': N,
        'sections': [{'section_name': n, 'positive_local_styles': p, 'negative_local_styles': q, 'duration_ms': d, 'lines': []} for (n, p, q), d in zip(S, ms)]}
body = {'composition_plan': plan, 'model_id': 'music_v1'}
if len(sys.argv) > 2: body['seed'] = int(sys.argv[2])
req = urllib.request.Request('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', data=json.dumps(body).encode(),
                             headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
try:
    open(sys.argv[1], 'wb').write(urllib.request.urlopen(req, timeout=900).read()); print('ok', sys.argv[1], sum(ms))
except urllib.error.HTTPError as e:
    print('erro', e.code, e.read()[:400])
