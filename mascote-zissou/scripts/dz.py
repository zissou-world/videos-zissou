"""Campanha de dezembro: legenda por palavra, marcas da coreografia, trilha, efeitos e mixagem.
Saída: src/dz.json e public/dz_mix.wav. Uso: python3 scripts/dz.py [--gerar]   (--gerar pede trilha nova à ElevenLabs)"""
import json, os, subprocess, sys, urllib.request, urllib.error, numpy as np
VOZ, T0, FPS, A, S = 'audio/dz/voz6', 2.6, 30, 'audio/dz/', 'audio/sirene/'
KEY = os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected')
al = json.load(open(VOZ + '.json')); CH, ST, EN = al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']
END = EN[-1]
words, cur = [], None
for i, c in enumerate(CH):
    if c == ' ': cur = None; continue
    if cur is None: cur = {'raw': '', 'a': T0 + ST[i]}; words.append(cur)
    cur['raw'] += c; cur['b'] = T0 + EN[i]
for w in words: w['txt'] = w['raw'].replace('Ziçu', 'Zissou').replace('Uníbes', 'Unibes')
def join(seq, txt):  # junta palavras faladas em um texto de legenda (ex.: "quinze por cento" -> "15%")
    n = len(seq)
    for k in range(len(words) - n + 1):
        if [w['raw'].strip('.,!?:') for w in words[k:k + n]] == seq:
            punct = words[k + n - 1]['raw'][len(seq[-1]):]
            words[k]['txt'] = txt + punct; words[k]['b'] = words[k + n - 1]['b']; del words[k + 1:k + n]; return
    raise SystemExit('não achei ' + ' '.join(seq))
join(['quinze', 'por', 'cento'], '15%'); join(['cinquenta', 'por', 'cento'], '50%'); join(['seis', 'mil', 'reais'], 'R$ 6.000'); join(['três', 'mil', 'reais'], 'R$ 3.000')
for w in words: w['a'], w['b'] = round(w['a'], 3), round(w['b'], 3)
def W(raw, n=1):
    hits = [w['a'] for w in words if w['raw'].strip('.,!?:') == raw]
    return hits[n - 1]
SPEND = T0 + END
cues = {'recado': W('recado'), 'dezembro': W('Dezembro'), 'ideia': W('ideia'), 'doando': W('doando'), 'melhor': W('melhor'), 'bem': W('bem'), 'bora': W('Bora'), 'duas': W('duas'), 'cA': W('Se'), 'a15': W('quinze'), 'cB': W('Se', 2), 'b50': W('cinquenta'),
        'atencao': W('Mas'), 'nunca': W('Nunca'), 'ex': W('Por'), 'seis': W('seis'), 'tres': W('três'), 'regra': W('respeitando'), 'troca': W('troca') - .25,
        'sp': W('Paulo') - .3, 'outras': W('outras'), 'ponto': W('ponto'), 'retirada': W('retirada'), 'logistica': W('logística'), 'confianca': W('Essa'),
        'palavra': W('palavra'), 'papel': W('papel'), 'entao': W('Então'), 'carteiras': W('carteiras'), 'liguem': W('liguem'), 'apresentem': W('apresentem'),
        'venda': W('venda'), 'conto': W('Conto'), 'bora2': W('Bora', 2), 'exit': SPEND + .5}
cues['card'] = cues['exit'] + .2
D = round(cues['card'] + 6.5, 1)
if '--gerar' in sys.argv:
    def post(url, body, out):
        req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={'xi-api-key': KEY, 'Content-Type': 'application/json'})
        try: open(out, 'wb').write(urllib.request.urlopen(req, timeout=900).read())
        except urllib.error.HTTPError as e: print(e.read()[:400]); raise
    B = [0, max(3.0, T0), cues['entao'] - .3, D]
    plan = {'positive_global_styles': ['premium animated feature film score', 'warm, hopeful, elegant, subtle holiday sparkle', 'felt piano, soft plucked strings, celesta, light glockenspiel, gentle brushed percussion', 'modern minimal tech-keynote warmth', 'instrumental'],
            'negative_global_styles': ['vocals', 'choir', 'EDM', 'heavy drums', 'kids song', 'cheesy christmas jingle', 'sleigh bells loud'],
            'sections': [{'section_name': 'Opening', 'positive_local_styles': ['quiet suspended opening after an announcement chime, soft warm pad and a gentle piano note, serious but kind'], 'negative_local_styles': ['loud'], 'duration_ms': round((B[1] - B[0]) * 1000), 'lines': []},
                         {'section_name': 'Explainer', 'positive_local_styles': ['light steady optimistic groove, quiet underscore for narration, gentle plucks and piano, consistent and unobtrusive'], 'negative_local_styles': ['loud', 'busy melody', 'big changes'], 'duration_ms': round((B[2] - B[1]) * 1000), 'lines': []},
                         {'section_name': 'Rally', 'positive_local_styles': ['uplifting confident build, a bit more energy and warmth, then a satisfying elegant final chord and soft ending'], 'negative_local_styles': ['abrupt', 'bombastic'], 'duration_ms': round((B[3] - B[2]) * 1000), 'lines': []}]}
    post('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', {'composition_plan': plan, 'model_id': 'music_v1'}, A + 'music.mp3')
    if not os.path.exists(A + 'chime.mp3'):
        post('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_192', {'text': 'soft elegant two-tone announcement chime, like a premium airport or corporate announcement ding-dong, clean, warm, gentle', 'duration_seconds': 2.0, 'prompt_influence': .6}, A + 'chime.mp3')
    print('gerado')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', VOZ + '.mp3', '-af', 'highpass=f=80,acompressor=threshold=-18dB:ratio=2.5:attack=5:release=80', '-ar', '48000', '-ac', '1', A + 'voz.wav'], check=True)
x = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', A + 'voz.wav', '-f', 'f32le', '-ac', '1', '-ar', '48000', '-'], capture_output=True).stdout, np.float32); hop = 48000 // FPS
env = [float(np.sqrt((x[i:i + hop] ** 2).mean())) for i in range(0, len(x), hop)]; mx = max(env)
json.dump({'t0': T0, 'dur': D, 'chars': CH, 'start': ST, 'end': EN, 'env': [round(e / mx, 3) for e in env], 'words': words, 'cues': {k: round(v, 3) for k, v in cues.items()}},
          open('src/dz.json', 'w'), ensure_ascii=False)
C = cues
FX = [('audio/dz/chime', .3, -9), ('pop', 1.0, -17), ('pop', C['recado'], -14), ('pop', C['dezembro'], -15), ('pop', C['melhor'], -16), ('pop', C['bem'], -16),
      ('dash', C['bora'] + .3, -12), ('pop', C['cA'], -15), ('pop', C['a15'], -15), ('pop', C['cB'], -15), ('pop', C['b50'], -15), ('alert', C['atencao'], -14),
      ('pop', C['ex'], -15), ('pop', C['tres'], -15), ('check', C['regra'] + .3, -14), ('pop', C['troca'], -15), ('pop', C['sp'], -16), ('pop', C['outras'], -16),
      ('alert', C['ponto'] + .2, -15), ('pop', C['confianca'], -15), ('check', C['palavra'], -15), ('pop', C['carteiras'], -16), ('pop', C['liguem'], -16), ('pop', C['apresentem'], -16),
      ('check', C['bora2'], -12), ('audio/lb2/shimmer', C['card'], -11), ('pop', C['card'] + .5, -17), ('pop', C['card'] + .9, -17), ('pop', C['card'] + 1.3, -17)]
src = lambda k: (k if '/' in k else S + k) + '.mp3'
ins = ['-i', A + 'voz.wav', '-i', A + 'music.mp3'] + sum([['-i', src(k)] for k, _, _ in FX], [])
ms = int(T0 * 1000); a1, b2 = T0 - .4, SPEND + .15
vol = f"if(lt(t,{a1:.3f}),0.22,if(lt(t,{a1 + .4:.3f}),0.22-(t-{a1:.3f})/0.4*0.175,if(lt(t,{b2:.3f}),0.045,if(lt(t,{b2 + .6:.3f}),0.045+(t-{b2:.3f})/0.6*0.175,0.22))))"
fc = [f'[0:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay={ms}|{ms},apad,atrim=0:{D}[v]',
      f"[1:a]atrim=0:{D},aformat=sample_rates=48000:channel_layouts=stereo,volume='{vol}':eval=frame,afade=t=out:st={D - 1.4:.2f}:d=1.4[m]"]
for i, (k, t, db) in enumerate(FX, 2):
    d = int(t * 1000); fc.append(f'[{i}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={db}dB,adelay={d}|{d}[s{i}]')
fc.append('[v][m]' + ''.join(f'[s{i}]' for i in range(2, len(FX) + 2)) + f'amix=inputs={len(FX) + 2}:normalize=0:duration=first,atrim=0:{D}[x]')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', ';'.join(fc), '-map', '[x]', A + 'mix_raw.wav'], check=True)
j = subprocess.run(['ffmpeg', '-i', A + 'mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
m = json.loads(j[j.rindex('{'):])
af = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', A + 'mix_raw.wav', '-af', af, '-ar', '48000', 'public/dz_mix.wav'], check=True)
print('ok fala', round(END, 2), 'vídeo', D, json.dumps({k: round(v, 2) for k, v in cues.items()}))
