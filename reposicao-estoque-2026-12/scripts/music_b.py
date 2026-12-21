"""Segunda parte da trilha (Parte 5 · Redistribuir, recapitulação e final), entra cruzando com audio/music.mp3 em CH[4].a − 1,5 s. Uso: python3 scripts/music_b.py audio/music_b.mp3 [seed]"""
import json, os, sys, urllib.request
G = ['premium modern tech product film music, minimal and elegant', 'soft felt piano, warm synth pads, delicate plucks, subtle pulse', 'instrumental', 'calm, confident, clear, optimistic', '96 bpm']
N = ['vocals', 'choir', 'singing', 'lyrics', 'guitar solo', 'dubstep', 'cheesy', 'distortion', 'aggressive', 'EDM', 'loud drums']
import json as _j
_T = _j.load(open('src/timing.json')); _C = _T['CH']
_L = _T['LS']
T0 = _C[4]['a'] - 1.5
B = [T0, _C[4]['a'] + 2.7, _T['WEND'], _T['TEND'] - .3, round(_T['D'] + .6, 1)]
S = [('Lift 5', ['soft airy swell continuing a gentle pulse, rising into the next part'], ['drums']),
     ('Part five', ['steady pulse, warm and thoughtful, plucks and pads moving in two directions, light and organized, subtle variations every few bars'], ['big drums']),
     ('Recap', ['open warm pads with soft piano motif, gradually building, uplifting and grateful'], ['drums']),
     ('Outro', ['warm uplifting resolution, final sustained chord that rings out'], ['abrupt ending'])]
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
