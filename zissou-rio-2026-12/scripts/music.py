"""Trilha original do comercial (ElevenLabs Music), com as seções no tempo do filme. Uso: python3 scripts/music.py [seed] -> audio/music.mp3"""
import json, os, sys, urllib.request
B = [0, 12.0, 17.0, 21.4, 28.6, 34.5]  # abertura · deitar · respiro · marca · final
S = [('Opening', ['intimate cinematic opening, solo felt piano and warm low strings, soft nylon guitar harmonics with a subtle Brazilian bossa nova color, golden hour wonder, slow 70 bpm'], ['drums', 'percussion']),
     ('Rest', ['tender emotional swell, strings rise softly and warmly, then settle, like a long sigh of relief'], ['drums']),
     ('Breath', ['suspended breath, quiet sustained shimmering pad, almost silence, then a fast tense riser and reverse whoosh building to the drop at the very end'], ['melody']),
     ('Brand', ['massive cinematic trailer impact boom at the very start, then driving triumphant hybrid orchestral anthem with huge drums and modern Brazilian samba percussion, surdo and pandeiro, brass stabs, exciting and celebratory, 120 bpm'], ['soft', 'ambient']),
     ('Final', ['one big triumphant resolving final chord with shimmer and a deep boom at the very start, then a clean sustained tail'], ['fade out abruptly'])]
ms = [round((B[i + 1] - B[i]) * 1000) for i in range(len(S))]
plan = {'positive_global_styles': ['epic Hollywood trailer and Apple ad score', 'orchestral hybrid, piano, strings, big drums', 'instrumental', 'premium, emotional, triumphant'],
        'negative_global_styles': ['vocals', 'choir', 'singing', 'lyrics', 'cheesy', 'EDM drop', 'dubstep', 'distortion', 'guitar solo', 'trap'],
        'sections': [{'section_name': n, 'positive_local_styles': a, 'negative_local_styles': b, 'duration_ms': d, 'lines': []} for (n, a, b), d in zip(S, ms)]}
body = {'composition_plan': plan, 'model_id': 'music_v1'}
if len(sys.argv) > 1: body['seed'] = int(sys.argv[1])
req = urllib.request.Request('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', data=json.dumps(body).encode(),
                             headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
open('audio/music.mp3', 'wb').write(urllib.request.urlopen(req, timeout=900).read())
print('ok', sum(ms))
