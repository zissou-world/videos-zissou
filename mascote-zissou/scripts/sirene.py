"""Little Blue de plantão (desconto dos travesseiros): legenda por palavra, marcas da coreografia, trilha, efeitos e mixagem.
Saída: src/sirene.json e public/sirene_mix.wav. Uso: python3 scripts/sirene.py [--gerar]   (--gerar pede trilha e efeitos novos à ElevenLabs)"""
import json, os, subprocess, sys, urllib.request, urllib.error, numpy as np
VOZ, T0, FPS, A = 'audio/sirene/voz6', 4.4, 30, 'audio/sirene/'
KEY = os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected')
al = json.load(open(VOZ + '.json')); CH, ST, EN = al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']
END = EN[-1]
# palavras com tempo (relativo ao início do vídeo) e texto de exibição
words, cur = [], None
for i, c in enumerate(CH):
    if c == ' ': cur = None; continue
    if cur is None: cur = {'raw': '', 'a': T0 + ST[i]}; words.append(cur)
    cur['raw'] += c; cur['b'] = T0 + EN[i]
for w in words: w['txt'] = w['raw'].replace('Ziçu', 'Zissou')
k = next(i for i, w in enumerate(words) if w['raw'] == 'quinze'); words[k]['txt'] = '15%'
k = next(i for i, w in enumerate(words) if w['raw'] == 'vinte'); words[k]['txt'] = '25%,'; words[k]['b'] = words[k + 4]['b']; del words[k + 1:k + 5]
for w in words: w['a'], w['b'] = round(w['a'], 3), round(w['b'], 3)
W = lambda raw: next(w['a'] for w in words if w['raw'].strip('.,!?:') == raw)
SPEND = T0 + END
cues = {'dash': 2.2, 'brake': 3.15, 'c1': W('travesseiros') - .15, 'b15': W('quinze'), 'b25': W('vinte'), 'c2': W('automaticamente') - .1, 'chk': W('automaticamente') + .35,
        'c3': W('Não'), 'c4': W('Se'), 'arrow': W('prejuízo'), 'atentos': W('Fiquem'), 'obrigado': W('Obrigado'), 'breve': W('breve'), 'exit': SPEND + .5}
cues['card'] = cues['exit'] + .75
D = round(cues['card'] + 4.2, 1)
if '--gerar' in sys.argv:
    def post(url, body, out):
        req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={'xi-api-key': KEY, 'Content-Type': 'application/json'})
        try: open(out, 'wb').write(urllib.request.urlopen(req, timeout=600).read())
        except urllib.error.HTTPError as e: print(e.read()[:400]); raise
    B = [0, T0, D - 4.5, D]
    plan = {'positive_global_styles': ['premium animated feature film score', 'playful detective caper', 'light pizzicato, muted vibraphone, felt piano, soft brushed snare', 'charming, confident, elegant', 'instrumental'],
            'negative_global_styles': ['vocals', 'choir', 'EDM', 'heavy drums', 'kids song', 'silly', 'real siren'],
            'sections': [{'section_name': 'Patrol', 'positive_local_styles': ['mysterious tiptoe pizzicato in the dark, a two-note motif, then a quick rising flourish as a character dashes in and brakes'], 'negative_local_styles': ['loud'], 'duration_ms': round((B[1] - B[0]) * 1000), 'lines': []},
                         {'section_name': 'Briefing', 'positive_local_styles': ['warm playful caper underscore, steady light groove, friendly and confident, quiet under dialogue'], 'negative_local_styles': ['loud', 'busy melody'], 'duration_ms': round((B[2] - B[1]) * 1000), 'lines': []},
                         {'section_name': 'Sign off', 'positive_local_styles': ['quick playful flourish as the character runs off, then a warm elegant final chord, clean ending'], 'negative_local_styles': ['abrupt'], 'duration_ms': round((B[3] - B[2]) * 1000), 'lines': []}]}
    post('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', {'composition_plan': plan, 'model_id': 'music_v1'}, A + 'music.mp3')
    for nm, (txt, d) in {'chirp': ('cute soft cartoon police siren chirp, two short whoops, toy-like, clean, gentle, not annoying', 1.2),
                         'dash': ('fast cartoon whoosh, a small character zooming past, clean and airy', .8),
                         'pop': ('soft elegant glassy UI pop, subtle, premium', .5),
                         'check': ('soft positive confirmation chime, two light notes, premium UI, subtle', .7),
                         'alert': ('soft low two-tone warning blip, subtle, premium UI', .6),
                         'patter': ('quick soft cartoon footsteps patter of a small plush character running, light', 1.0)}.items():
        post('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_192', {'text': txt, 'duration_seconds': d, 'prompt_influence': .6}, A + nm + '.mp3')
    print('gerado')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', VOZ + '.mp3', '-af', 'highpass=f=80,acompressor=threshold=-18dB:ratio=2.5:attack=5:release=80', '-ar', '48000', '-ac', '1', A + 'voz.wav'], check=True)
x = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', A + 'voz.wav', '-f', 'f32le', '-ac', '1', '-ar', '48000', '-'], capture_output=True).stdout, np.float32); hop = 48000 // FPS
env = [float(np.sqrt((x[i:i + hop] ** 2).mean())) for i in range(0, len(x), hop)]; mx = max(env)
json.dump({'t0': T0, 'dur': D, 'chars': CH, 'start': ST, 'end': EN, 'env': [round(e / mx, 3) for e in env], 'words': words, 'cues': {k: round(v, 3) for k, v in cues.items()}},
          open('src/sirene.json', 'w'), ensure_ascii=False)
C = cues
FX = [('chirp', .7, -17), ('chirp', 1.9, -12), ('dash', C['dash'], -9), ('patter', C['dash'] + .05, -14), ('audio/lb2/skid', C['brake'], -9), ('pop', C['c1'], -14), ('pop', C['b15'], -16), ('pop', C['b25'], -16),
      ('pop', C['c2'], -15), ('check', C['chk'], -13), ('alert', C['c3'], -14), ('chirp', C['c3'] + .15, -19), ('pop', C['c4'], -15), ('alert', C['arrow'], -16),
      ('chirp', C['exit'] - .05, -12), ('dash', C['exit'] + .1, -9), ('audio/lb2/shimmer', C['card'], -10)]
src = lambda k: (k if '/' in k else A + k) + '.mp3'
ins = ['-i', A + 'voz.wav', '-i', A + 'music.mp3'] + sum([['-i', src(k)] for k, _, _ in FX], [])
ms = int(T0 * 1000); a1, b2 = T0 - .4, SPEND + .15
vol = f"if(lt(t,{a1:.3f}),0.22,if(lt(t,{a1 + .4:.3f}),0.22-(t-{a1:.3f})/0.4*0.175,if(lt(t,{b2:.3f}),0.045,if(lt(t,{b2 + .6:.3f}),0.045+(t-{b2:.3f})/0.6*0.175,0.22))))"
fc = [f'[0:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay={ms}|{ms},apad,atrim=0:{D}[v]',
      f"[1:a]atrim=0:{D},aformat=sample_rates=48000:channel_layouts=stereo,volume='{vol}':eval=frame,afade=t=out:st={D - 1.2:.2f}:d=1.2[m]"]
for i, (k, t, db) in enumerate(FX, 2):
    d = int(t * 1000); fc.append(f'[{i}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={db}dB,adelay={d}|{d}[s{i}]')
fc.append('[v][m]' + ''.join(f'[s{i}]' for i in range(2, len(FX) + 2)) + f'amix=inputs={len(FX) + 2}:normalize=0:duration=first,atrim=0:{D}[x]')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', ';'.join(fc), '-map', '[x]', A + 'mix_raw.wav'], check=True)
j = subprocess.run(['ffmpeg', '-i', A + 'mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
m = json.loads(j[j.rindex('{'):])
af = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', A + 'mix_raw.wav', '-af', af, '-ar', '48000', 'public/sirene_mix.wav'], check=True)
print('ok fala', round(END, 2), 'vídeo', D, json.dumps({k: round(v, 2) for k, v in cues.items()}))
