"""Nosso Padrão: mixagem (voz + trilha com ducking ~18 dB sob a voz + efeitos), -14 LUFS. Uso: python3 scripts/np_mix.py"""
import json, subprocess
d = json.load(open('src/np.json')); P = {p['id']: p for p in d['phrases']}; D = d['dur']
def NW(i, raw, n=1): return [w['a'] for w in d['words'] if w['id'] == i and w['raw'].strip('.,!?:…') == raw][n - 1]
NA = lambda i: P[i]['a']; NE = lambda i: P[i]['b']
e0 = .15;  # entrada no plano de abertura (NP_E0 no Mascote.jsx)
dings = [e0 + .88, NA('l7') - .42, NE('l8') + .55]
FX = []  # (arquivo, tempo, ganho dB)
FX += [('hop', e0 - .02, -14), ('land', e0 + .4, -12)]
for t in dings: FX += [('hop', t - .36, -15), ('land', t + .12, -13)]  # pulinho de ênfase (sem sininho)
FX += [('drop', NW('l5', 'produto') - .1 + .4, -10), ('drop', NW('l5', 'apresenta') - .15 + .4, -11)]
FX += [('pop', NW('m6', 'Ziçu') + .1, -22)]
FX += [('pop', t0 - .02, -15) for t0 in (NW('l3', 'ouvi') + .15, NW('l3', 'coisas') + .1, NE('l3') + .05)]
FX += [('whoosh', NW('m4', 'resolve') - .15, -18)]
FX += [('hop', NW('m8', 'junto') - .05, -19), ('land', NW('m8', 'junto') + .38, -18)]  # pulinho no corte de reação
FX += [('pop', NW('l6', 'não') + .05 + .4, -13), ('sad', NW('l6', 'não') + .25, -16)]
FX += [('slide', NW('l7', 'exposto') - .1, -13), ('drop', NW('jl', 'precisa') - .05 + .4, -11), ('check', NW('jl', 'venda') - .2 + .42, -9)]
for a in (NE('m5') - .35, NE('m6') - .25, NE('jl') - .1): FX += [('whoosh', a - .2, -19)]
FX += [('pop', NW('m8', w) + .05, -17) for w in ('detalhe', 'palavra', 'experiência')]
FX += [('whoosh', NE('l8') + 2.1, -17)]
ins = ['-i', 'audio/np/out/voz.wav', '-i', 'audio/np/musica.mp3'] + sum([['-i', f'audio/np/fx/{f}.mp3'] for f, _, _ in FX], [])
duck = '+'.join(f"clip((t-{p['a'] - .3:.3f})/0.3,0,1)*clip(({p['b'] + .45:.3f}-t)/0.4,0,1)" for p in d['phrases'])
fc = [f"[1:a]volume='0.62*(1-0.902*min(1,{duck}))':eval=frame,afade=t=out:st={D - 1.2:.2f}:d=1.2[m]"]
for i, (f, t, g) in enumerate(FX): fc.append(f"[{i + 2}:a]adelay={int(t * 1000)}|{int(t * 1000)},volume={g}dB[f{i}]")
fc.append('[0:a]volume=1.0[v]')
fc.append('[v][m]' + ''.join(f'[f{i}]' for i in range(len(FX))) + f'amix=inputs={len(FX) + 2}:normalize=0:duration=first,atrim=0:{D}[a]')
subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', ';'.join(fc), '-map', '[a]', '-ar', '48000', '-ac', '2', 'audio/np/out/mix_raw.wav'], check=True)
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'audio/np/out/mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(r[r.rindex('{'):r.rindex('}') + 1])
af = f"loudnorm=I=-14:TP=-1.2:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'audio/np/out/mix_raw.wav', '-af', af, '-ar', '48000', 'public/np/np_mix.wav'], check=True)
print('ok', D, 'dings', [round(x, 2) for x in dings])
