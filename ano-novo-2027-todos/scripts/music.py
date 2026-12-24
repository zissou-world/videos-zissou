"""Trilha original do filme "De novo" (ElevenLabs Music), seções no tempo da história. Uso: python3 scripts/music.py audio/music.mp3 [seed]"""
import json, os, sys, urllib.request
G = ['cinematic emotional film score, intimate and heartfelt, like a premium brand short film', 'felt piano, warm string orchestra, solo cello, soft celesta, subtle ambient pads, gentle piano ostinato',
     'instrumental', 'tender, hopeful, human, quietly triumphant', '76 bpm']
N = ['vocals', 'choir', 'singing', 'lyrics', 'electronic beat', 'synth bass', 'trap', 'rock', 'distortion', 'cheesy', 'christmas bells', 'comedy', 'epic trailer drums']
B = [0, 17.7, 28.3, 48.3, 66.6, 80.6, 96.4, 112.0, 116.4, 135.9, 164.7, 188.0, 197.0, 208.4, 216.6]
S = [('Night', ['solo felt piano, sparse and quiet, a simple tender four note motif, late night, a little melancholic, lots of space'], ['drums', 'strings']),
     ('Whisper', ['the piano motif with a soft sustained cello note underneath, intimate, a quiet promise to try again'], ['drums']),
     ('Morning', ['a new day: gentle piano ostinato in eighth notes, light pizzicato strings, soft forward motion, hopeful and busy but calm'], ['big drums']),
     ('Discipline', ['warm strings join the ostinato, slowly building determination and warmth, a steady soft pulse, day after day'], ['big drums']),
     ('Return', ['the melody blooms, strings rise with joy, a warm lift and release, a moment of quiet triumph and laughter'], ['drum kit']),
     ('Many hands', ['the ostinato continues and passes between instruments like a relay: piano, then pizzicato, then celesta, then warm strings, a sense of many hands working together, warm and steady, gently rising'], ['big drums']),
     ('Home call', ['music softens to solo piano and cello, very tender and emotional, a parent speaking to a child, fragile and loving'], ['drums', 'brass']),
     ('Breath', ['very soft held string chord, quiet and suspended, a breath of emotion'], ['drums']),
     ('Promise kept', ['a warm bright morning: tender piano melody with soft strings and a light glockenspiel touch, smiling, grateful, a promise kept, gently swelling into shared joy'], ['drum kit']),
     ('Wish', ['starting right away on the downbeat with piano playing the main theme, then sweeping warm strings join, music present and continuous throughout the whole section, piano with sweeping warm strings and soft horns, slowly building, heartfelt and moving, a wish for everyone'], ['drum kit']),
     ('New beginning', ['a fresh morning, the piano ostinato returns lighter, strings breathe, rising anticipation and hope'], ['drum kit']),
     ('Climax', ['big emotional climax, full orchestra with soaring strings and horns and a soft timpani swell, triumphant and moving, sustained at full strength'], ['silence', 'fade out']),
     ('Names', ['after the climax the music settles into a gentle glowing bed: piano plays the main theme softly over sustained warm strings, grateful and moving, steady and continuous'], ['silence', 'drums']),
     ('Resolution', ['warm final resolution: strings and piano land on a long ringing major chord'], ['abrupt ending'])]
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
