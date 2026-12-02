"""Trilha original em duas partes (ElevenLabs Music), seções no tempo do filme.
Uso: python3 scripts/music.py A|B [seed]  -> audio/music_A.mp3 / audio/music_B.mp3"""
import json, os, sys, urllib.request
_F = json.load(open('src/film.json')); _V = _F['vo']; _CH = {c['n']: c['t'] for c in _F['chapters']}
# fronteiras da parte B seguem a linha do tempo atual do filme
TB = [_CH[4], _V['r29'], _V['r38'] - 1.3, _V['r39'], _V['r39a'] - .3, _CH[5], _V['r44'], _V['r47'], _V['r49'] - .5, _V['r50'], _F['duration']]
N = ['vocals', 'choir', 'singing', 'lyrics', 'guitar solo', 'dubstep', 'cheesy', 'distortion', 'aggressive', 'EDM', 'jingle bells cliche']
PARTS = {
 'A': (['emotional cinematic film score', 'felt piano, warm strings, modern cinematic drums', 'instrumental', 'premium brand film, sleek and minimalist'],
  [0, 7.6, 24.0, 38.9, 42.28, 77.0, 94.3, 111.4, 140.78],
  [('Opening', ['dark cinematic ambient rise, shimmering riser, deep soft boom at 3 seconds, then a breath of near silence'], ['drums']),
   ('Intro', ['solo felt piano, intimate, sparse, emotional, tender, slow'], ['drums']),
   ('Strings', ['piano with soft warm strings entering, moving, grateful, slowly growing'], ['drums']),
   ('Riser', ['tension riser with drum roll building fast to a huge hit'], ['calm']),
   ('Triumph', ['massive orchestral hit at the very start, then triumphant proud celebration, full drums, strings and brass, energetic 120 bpm'], ['soft intro']),
   ('Gratitude', ['sudden drop to soft piano and gentle strings, intimate, grateful, tender'], ['drums']),
   ('Pride', ['heartfelt emotional swell of strings and piano, proud, moving, goosebumps, building'], ['drums']),
   ('Growth', ['warm uplifting cinematic groove, optimistic, piano ostinato and light drums, building gently, ends on a suspended chord'], ['chaos'])]),
 'B': (['energetic cinematic pop orchestral score', 'driving drums, bright strings, piano, subtle festive sparkle', 'instrumental', 'premium brand film, sleek and minimalist'],
  TB,
  [('Tension', ['ticking pulse and rising tension riser building to a huge hit'], ['calm']),
   ('December', ['huge celebratory hit at the very start, then upbeat joyful driving groove, 124 bpm, bright strings, claps, festive sparkle, confident energy'], ['sad', 'slow']),
   ('Build', ['quick drum roll build to a hit'], ['calm']),
   ('Victory', ['triumphant celebration hit, joyful, big drums'], ['calm']),
   ('Celebration', ['joyful festive birthday party groove, warm and fun, light claps, bells and pizzicato sparkle, playful, then gently softening and becoming tender at the end'], ['sad', 'heavy drums']),
   ('Reflection', ['drop to emotional solo piano, then soft strings, intimate, hopeful, inspiring'], ['drums']),
   ('Build anthem', ['building cinematic drums and strings, rising, inspiring momentum'], ['calm']),
   ('Anthem', ['triumphant emotional anthem, full orchestra and drums, goosebumps, epic and hopeful'], ['soft']),
   ('Breath', ['sudden drop to a single soft piano chord, intimate'], ['drums']),
   ('Finale', ['massive final crescendo, big hit at 3.5 seconds, then a warm sustained triumphant chord with shimmer, slowly resolving, clean ending'], ['fade out abruptly'])]),
}
p = sys.argv[1]; G, B, S = PARTS[p]
ms = [round((B[i + 1] - B[i]) * 1000) for i in range(len(S))]
plan = {'positive_global_styles': G, 'negative_global_styles': N,
        'sections': [{'section_name': n, 'positive_local_styles': a, 'negative_local_styles': b, 'duration_ms': d, 'lines': []} for (n, a, b), d in zip(S, ms)]}
body = {'composition_plan': plan, 'model_id': 'music_v1'}
if len(sys.argv) > 2: body['seed'] = int(sys.argv[2])
req = urllib.request.Request('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', data=json.dumps(body).encode(),
                             headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
open(f'audio/music_{p}.mp3', 'wb').write(urllib.request.urlopen(req, timeout=900).read())
print('ok', p, sum(ms))
