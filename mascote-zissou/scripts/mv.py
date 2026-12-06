"""Little Blue em movimento (30 a 45 s): frases da voz posicionadas cena a cena, legenda por palavra, marcas da coreografia,
trilha em seis movimentos, efeitos e mixagem. Saída: src/mv.json e public/mv_mix.wav.
Uso: python3 scripts/mv.py [--gerar]   (--gerar pede trilha e efeitos novos à ElevenLabs)"""
import json, os, subprocess, sys, urllib.request, urllib.error, numpy as np
VOZ, A, FPS = 'audio/mv/voz3', 'audio/mv/', 30
KEY = os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected')
al = json.load(open(VOZ + '.json')); CH, ST, EN = al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']
# cenas (s) e onde cada frase começa no filme
SC = {'s1': 0, 's2': 5.9, 's3': 9.3, 's4': 16.9, 's5': 24.3, 's6': 29.0, 's7': 35.0}
D = 45.0
PH = [('Todo', 'escolha...', 1.9), ('E', 'mexer!', 6.4), ('Um', 'outro.', 9.7), ('Não', 'constante.', 12.6), ('Força', 'peso.', 17.3), ('É', 'amanhã.', 21.3),
      ('Água.', 'Respiro.', 24.6), ('Porque', 'noite.', 29.4), ('Se', 'time!', 35.4), ('Dormir', 'dias.', 37.0)]
# palavras da tomada (tempo na tomada)
src, cur = [], None
for i, c in enumerate(CH):
    if c == ' ': cur = None; continue
    if cur is None: cur = {'raw': '', 'i0': i}; src.append(cur)
    cur['raw'] += c; cur['i1'] = i
phrases, words = [], []
k = 0
for a, b, T in PH:
    while src[k]['raw'] != a: k += 1
    j = k
    while src[j]['raw'] != b: j += 1
    i0, i1 = src[k]['i0'], src[j]['i1']; s0, s1 = ST[i0], EN[i1]
    phrases.append({'t0': round(T - s0, 4), 's0': s0, 's1': s1, 'a': T, 'b': round(T + s1 - s0, 3), 'chars': CH[i0:i1 + 1], 'start': [round(x - 0, 4) for x in ST[i0:i1 + 1]], 'end': [round(x, 4) for x in EN[i0:i1 + 1]]})
    for w in src[k:j + 1]:
        words.append({'raw': w['raw'], 'txt': w['raw'].replace('Ziçu', 'Zissou'), 'a': round(T + ST[w['i0']] - s0, 3), 'b': round(T + EN[w['i1']] - s0, 3)})
    k = j + 1
def join(seq, txt):
    n = len(seq)
    for q in range(len(words) - n + 1):
        if [w['raw'].strip('.,!?:') for w in words[q:q + n]] == seq:
            punct = words[q + n - 1]['raw'][len(seq[-1]):]
            words[q]['txt'] = txt + punct; words[q]['b'] = words[q + n - 1]['b']; del words[q + 1:q + n]; return
    raise SystemExit('não achei ' + ' '.join(seq))
join(['trezentas', 'e', 'sessenta', 'e', 'cinco'], '365'); join(['trezentos', 'e', 'sessenta', 'e', 'cinco'], '365')
for w in words: w['txt'] = w['txt'].replace('...', '…')
def W(raw, n=1): return [w['a'] for w in words if w['raw'].strip('.,!?:…') == raw][n - 1]
cues = dict(SC, **{f'p{i + 1}': p['a'] for i, p in enumerate(phrases)}, **{f'e{i + 1}': p['b'] for i, p in enumerate(phrases)},
            escolha=W('escolha'), mexer=W('mexer'), passo=W('passo'), outro=W('outro'), constante=W('constante'), peso=W('peso'), voltar=W('voltar'), amanha=W('amanhã'),
            agua=W('Água'), along=W('Alongamento'), resp=W('Respiro'), dia=W('dia', 2), dorme=W('dorme'), noite=W('noite'), cuida=W('cuida', 2), time=W('time'), dormir=W('Dormir'), viver=W('Viver'))
SND = {  # efeitos gerados (texto para a ElevenLabs, duração)
    'alarme': ('gentle modern smartphone morning alarm, soft marimba melody, two short phrases, clean, no voice', 2.2),
    'buzz': ('smartphone vibrating on a soft mattress, short buzz', 1.0),
    'whoosh': ('fast cinematic whoosh transition, airy, clean, short', .8),
    'snap': ('elastic sports headband snapping into place, soft fabric snap with a tiny swish', .6),
    'passo': ('single light sneaker footstep on rubber running track, crisp, close', .3),
    'clank': ('heavy iron weight plates clanking onto a barbell, metallic, short', .9),
    'pop': ('soft cartoon pop, playful, short, clean', .4),
    'bottle': ('plastic water bottle placed on the ground with a light liquid slosh', .7),
    'grilos': ('calm night ambience in a quiet bedroom, distant soft crickets, very gentle', 10.0),
    'colchao': ('soft body landing on a plush mattress, gentle fabric thump and cozy rustle', .9),
    'coberta': ('soft blanket being pulled up, fabric rustle, cozy', 1.0),
    'brilho': ('warm magical shimmer sparkle, elegant, soft', 2.0),
}
if '--gerar' in sys.argv:
    def post(url, body, out):
        req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={'xi-api-key': KEY, 'Content-Type': 'application/json'})
        try: open(out, 'wb').write(urllib.request.urlopen(req, timeout=900).read())
        except urllib.error.HTTPError as e: print(e.read()[:400]); raise
    for name, (txt, dur) in SND.items():
        if not os.path.exists(A + name + '.mp3'):
            post('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_192', {'text': txt, 'duration_seconds': max(.5, dur), 'prompt_influence': .55}, A + name + '.mp3')
    B = [0, SC['s2'], SC['s3'], SC['s5'], SC['s6'], SC['s7'], D]
    sec = lambda n, pos, neg, a, b: {'section_name': n, 'positive_local_styles': pos, 'negative_local_styles': neg, 'duration_ms': round((B[b] - B[a]) * 1000), 'lines': []}
    plan = {'positive_global_styles': ['animated feature film score, Pixar trailer quality', 'hopeful, inspiring, warm, heartfelt', 'orchestral strings, felt piano, warm brass swells, cinematic percussion', 'instrumental'],
            'negative_global_styles': ['vocals', 'choir', 'EDM drop', 'dubstep', 'kids song', 'cheesy'],
            'sections': [sec('Dawn', ['intimate quiet dawn, solo felt piano motif, soft sustained strings, sleepy and tender'], ['drums', 'loud'], 0, 1),
                         sec('Ignite', ['determined build, pulsing low strings, a rising swell, heartbeat kick drum enters'], ['abrupt'], 1, 2),
                         sec('Drive', ['driving uplifting cinematic sports anthem, steady energetic drums, string ostinato, bright brass hits, inspiring momentum, consistent energy'], ['chaotic', 'tempo changes'], 2, 3),
                         sec('Breathe', ['drums drop out, warm golden sunset, sustained strings and gentle piano, deep breath, peaceful'], ['drums'], 3, 4),
                         sec('Night', ['gentle lullaby, celesta and soft piano, calm moonlight, cozy'], ['drums', 'loud'], 4, 5),
                         sec('Resolve', ['warm uplifting final statement of the piano motif with strings, gentle swell, elegant final chord and soft ending'], ['abrupt', 'bombastic'], 5, 6)]}
    post('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', {'composition_plan': plan, 'model_id': 'music_v1'}, A + 'music.mp3')
    print('gerado')
# voz: cada frase recortada da tomada e colocada no seu tempo
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', VOZ + '.mp3', '-af', 'highpass=f=80,acompressor=threshold=-18dB:ratio=2.5:attack=5:release=80', '-ar', '48000', '-ac', '1', A + 'voz_full.wav'], check=True)
full = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', A + 'voz_full.wav', '-f', 'f32le', '-ac', '1', '-ar', '48000', '-'], capture_output=True).stdout, np.float32)
R = 48000; trk = np.zeros(int(D * R), np.float32)
for p in phrases:
    a, b = max(0, int((p['s0'] - .05) * R)), min(len(full), int((p['s1'] + .22) * R)); seg = full[a:b].copy()
    f = int(.02 * R); seg[:f] *= np.linspace(0, 1, f); seg[-f * 3:] *= np.linspace(1, 0, f * 3)
    o = int((p['a'] - .05) * R); trk[o:o + len(seg)] += seg[:len(trk) - o]
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', '48000', '-ac', '1', '-i', '-', A + 'voz.wav'], input=trk.tobytes(), check=True)
hop = R // FPS; env = np.array([float(np.sqrt((trk[i:i + hop] ** 2).mean())) for i in range(0, len(trk), hop)]); env = env / env.max()
for p in phrases:
    i0 = int(p['t0'] * FPS); p['env'] = [round(float(e), 3) for e in env[max(0, i0):i0 + int((p['s1'] + 1) * FPS)]]
    if i0 < 0: p['env'] = [0.0] * (-i0) + p['env']
json.dump({'dur': D, 'phrases': phrases, 'words': words, 'cues': {k: round(v, 3) for k, v in cues.items()}}, open('src/mv.json', 'w'), ensure_ascii=False)
C = cues
steps = [C['s3'] + .32 * i + .3 for i in range(int((C['s4'] - C['s3'] - .45) / .32))]
FX = [('alarme', .55, -10), ('buzz', .6, -14), ('buzz', 1.6, -16), ('whoosh', C['s2'] - .35, -12), ('snap', C['s2'] + .38, -9), ('whoosh', C['s3'] - .25, -13),
      *[('passo', t, -17 if i % 2 else -15) for i, t in enumerate(steps)], ('whoosh', C['s4'] - .25, -13),
      ('clank', C['peso'] - .05, -9), ('pop', C['peso'] + 1.55, -12), ('whoosh', C['s5'] - .3, -15), ('bottle', C['agua'], -11),
      ('colchao', C['s6'] + .75, -10), ('coberta', C['s6'] + 1.6, -13), ('grilos', C['s6'] + .2, -24), ('grilos', C['s6'] + 9.5, -24), ('brilho', C['dormir'] - .3, -13), ('pop', C['time'] + .1, -16)]
srcf = lambda k: (k if '/' in k else A + k) + '.mp3'
ins = ['-i', A + 'voz.wav', '-i', A + 'music.mp3'] + sum([['-i', srcf(k)] for k, _, _ in FX], [])
duck = '+'.join(f"clip((t-{p['a'] - .35:.3f})/0.3,0,1)*clip(({p['b'] + .35:.3f}-t)/0.3,0,1)" for p in phrases)
vol = f"0.24-0.19*min(1,{duck})"
fc = ['[0:a]aformat=sample_rates=48000:channel_layouts=stereo[v]',
      f"[1:a]atrim=0:{D},aformat=sample_rates=48000:channel_layouts=stereo,volume='{vol}':eval=frame,afade=t=out:st={D - 1.8:.2f}:d=1.8[m]"]
for i, (k, t, db) in enumerate(FX, 2):
    d = int(t * 1000); fc.append(f'[{i}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={db}dB,adelay={d}|{d}[s{i}]')
fc.append('[v][m]' + ''.join(f'[s{i}]' for i in range(2, len(FX) + 2)) + f'amix=inputs={len(FX) + 2}:normalize=0:duration=first,atrim=0:{D}[x]')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', ';'.join(fc), '-map', '[x]', A + 'mix_raw.wav'], check=True)
j = subprocess.run(['ffmpeg', '-i', A + 'mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
m = json.loads(j[j.rindex('{'):])
af = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', A + 'mix_raw.wav', '-af', af, '-ar', '48000', 'public/mv_mix.wav'], check=True)
print('ok', D, json.dumps({k: round(v, 2) for k, v in cues.items()}))
