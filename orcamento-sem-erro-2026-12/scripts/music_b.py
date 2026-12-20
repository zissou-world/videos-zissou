"""Trilha da segunda metade (Partes 5 a 7: entrega futura, Retiradas e liderança, checklist, cuidado pós-pagamento e final), mesma linguagem da primeira (audio/music_a.mp3, que cobre do início até a Parte 4).
O mix cruza as duas em T0 = CH[6].a - 1.5 (CH[6] é a entrega futura, logo depois da Parte 4). Uso: python3 scripts/music_b.py audio/music_b.mp3 [seed]"""
import json, os, sys, urllib.request
G = ['premium modern tech product film music, minimal and elegant', 'soft felt piano, warm synth pads, delicate plucks, subtle pulse', 'instrumental', 'calm, confident, clear, optimistic', '92 bpm']
N = ['vocals', 'choir', 'singing', 'lyrics', 'guitar solo', 'dubstep', 'cheesy', 'distortion', 'aggressive', 'EDM', 'loud drums']
T = json.load(open('src/timing.json')); C = T['CH']; L = T['LS']
T0 = C[6]['a'] - 1.5
B = [T0, C[6]['a'] + 2.7, C[4]['a'] - .3, C[4]['a'] + 2.7, L['s18'] - .6, C[5]['a'] - .3, C[5]['a'] + 2.7, T['WEND'], L['s12'] - .4, L['s13'] - .3, round(T['D'] + .6, 1)]
S = [('Lift 4', ['short airy transition swell, soft piano notes rising'], ['drums']),
     ('Future', ['light steady pulse with soft plucks and warm pads, patient and reassuring, gentle forward motion, subtle variations every few bars'], ['big drums']),
     ('Lift 5', ['short airy transition swell'], ['drums']),
     ('Part five', ['steady pulse with soft plucks and warm pads, focused, organized and calm, subtle variations every few bars to keep it moving'], ['big drums']),
     ('Part five b', ['same groove continues, a new soft melodic motif on top, slightly brighter, still calm and focused'], ['big drums']),
     ('Lift 6', ['short airy transition swell'], ['drums']),
     ('Part six', ['steady pulse, confident and reassuring, slightly fuller pads, leadership feeling'], ['big drums']),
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
    open(sys.argv[1], 'wb').write(urllib.request.urlopen(req, timeout=900).read()); print('ok', sys.argv[1], sum(ms), ms)
except urllib.error.HTTPError as e:
    print('erro', e.code, e.read()[:400])
