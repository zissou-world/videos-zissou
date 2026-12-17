"""Trilha original instrumental (ElevenLabs Music) com as seções no tempo do filme. Uso: python3 scripts/music.py [seed] -> audio/music.mp3"""
import json, os, sys, urllib.request, urllib.error
B = [0, 14.6, 27.0, 46.0, 54.0, 62.0, 73.0, 76.0, 85.0, 92.0]
S = [('First night', ['delicate intimate solo felt piano, very sparse, soft room tone, wonder and nostalgia, slow 68 bpm'], ['drums', 'percussion', 'strings']),
     ('The 71', ['a huge sudden cinematic boom drum impact exactly on the first beat, then warm pulsing piano ostinato with low strings and a steady kick drum, hopeful, 96 bpm'], ['aggressive']),
     ('Growing', ['steady building momentum, piano ostinato plus rising strings and light modern percussion, confident and bright, 96 bpm, gradually louder'], ['dark']),
     ('The Black', ['powerful full energy, big drums, driving strings and synth pulse, triumphant and exciting, 96 bpm'], ['soft']),
     ('Conversations', ['drop to warm tender piano and soft strings, slower feeling, caring and human, gentle pulse'], ['drums']),
     ('Faces', ['deeply emotional rising strings and piano, goosebumps, heartfelt, building'], ['aggressive']),
     ('Breath', ['the music stops: almost complete silence, only a very quiet single soft piano note ringing out, a breath before the reveal'], ['drums', 'melody', 'strings', 'orchestra', 'loud']),
     ('Biggest year', ['grand emotional swell, full orchestra rising steadily, epic and warm, building to the final climb'], ['dark']),
     ('Finale', ['massive triumphant final crescendo with full orchestra and drums, then at the end one huge final chord hit that is held and rings out for the last four seconds, natural decay'], ['fade out abruptly'])]
ms = [round((B[i + 1] - B[i]) * 1000) for i in range(len(S))]
plan = {'positive_global_styles': ['cinematic emotional brand film score', 'Apple keynote and premium tech brand style', 'piano, strings, modern orchestral hybrid', 'instrumental', 'inspiring, grateful, triumphant'],
        'negative_global_styles': ['vocals', 'choir', 'singing', 'lyrics', 'cheesy', 'EDM drop', 'dubstep', 'distortion', 'guitar solo', 'trap', 'christmas'],
        'sections': [{'section_name': n, 'positive_local_styles': a, 'negative_local_styles': b, 'duration_ms': d, 'lines': []} for (n, a, b), d in zip(S, ms)]}
body = {'composition_plan': plan, 'model_id': 'music_v1'}
if len(sys.argv) > 1: body['seed'] = int(sys.argv[1])
req = urllib.request.Request('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', data=json.dumps(body).encode(),
                             headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
try: open('audio/music.mp3', 'wb').write(urllib.request.urlopen(req, timeout=900).read())
except urllib.error.HTTPError as e: print(e.code, e.read()[:600]); raise SystemExit(1)
print('ok', sum(ms))
