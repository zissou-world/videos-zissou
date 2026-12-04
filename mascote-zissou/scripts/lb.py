"""Little Blue se apresenta: voz (tempos por letra + envelope), trilha, efeitos e mixagem -> src/lb.json, public/lb_mix.wav
Uso: python3 scripts/lb.py [--gerar]   (--gerar pede trilha e efeitos novos à ElevenLabs)"""
import json, os, subprocess, sys, urllib.request, urllib.error, numpy as np
VOZ = 'audio/lb2/jonas_v2'  # voz de personagem (Jonas), "Little Blue" pronunciado em inglês
T0, FPS = 3.6, 30
KEY = os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected')
def post(url, body, out):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={'xi-api-key': KEY, 'Content-Type': 'application/json'})
    try: open(out, 'wb').write(urllib.request.urlopen(req, timeout=600).read())
    except urllib.error.HTTPError as e: print(e.read()[:400]); raise
al = json.load(open(VOZ + '.json')); END = al['character_end_times_seconds'][-1]; D = round(T0 + END + 2.5, 1)
_s = ''.join(al['characters'])
WT = lambda w: al['character_start_times_seconds'][_s.index(w)]
if '--gerar' in sys.argv:
    B = [0, T0, D - 3.0, D]
    plan = {'positive_global_styles': ['premium animated feature film score', 'warm felt piano, soft strings, delicate celesta, light pizzicato', 'charming, curious, elegant', 'instrumental'],
            'negative_global_styles': ['vocals', 'choir', 'drums', 'EDM', 'silly', 'kids song'],
            'sections': [{'section_name': 'Light', 'positive_local_styles': ['a light turns on in the dark, then a curious tiptoe pizzicato motif as a character peeks and hops in, playful but refined'], 'negative_local_styles': ['loud'], 'duration_ms': round((B[1] - B[0]) * 1000), 'lines': []},
                         {'section_name': 'Theme', 'positive_local_styles': ['gentle warm felt piano melody over soft strings, friendly and elegant, quiet underscore'], 'negative_local_styles': ['loud'], 'duration_ms': round((B[2] - B[1]) * 1000), 'lines': []},
                         {'section_name': 'Resolve', 'positive_local_styles': ['soft uplifting swell into a warm final chord, clean ending'], 'negative_local_styles': ['fade out abruptly'], 'duration_ms': round((B[3] - B[2]) * 1000), 'lines': []}]}
    post('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', {'composition_plan': plan, 'model_id': 'music_v1'}, 'audio/lb2/music.mp3')
    for k, (txt, d) in {'light': ('deep soft cinematic whoosh as a spotlight turns on in a dark room, elegant, airy', 1.6),
                        'hop': ('single soft cushioned bounce on a plush mattress, gentle springy fabric thump, quiet, cartoon foley', .6),
                        'skid': ('short soft fabric slide skid on a smooth floor, quiet, cartoon foley', .7),
                        'peek': ('tiny soft curious pop, subtle, cartoon foley', .5),
                        'shimmer': ('subtle elegant shimmer, premium logo reveal, soft sparkle', 1.4),
                        'swell': ('soft airy reverse swell, gentle, premium transition', 1.2)}.items():
        post('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_192', {'text': txt, 'duration_seconds': d, 'prompt_influence': .6}, f'audio/lb2/{k}.mp3')
    print('gerado')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', VOZ + '.mp3', '-af', 'highpass=f=80,acompressor=threshold=-18dB:ratio=2.5:attack=5:release=80', '-ar', '48000', '-ac', '1', 'audio/lb2/voz.wav'], check=True)
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', 'audio/lb2/voz.wav', '-f', 'f32le', '-ac', '1', '-ar', '48000', '-'], capture_output=True).stdout
x = np.frombuffer(raw, np.float32); hop = 48000 // FPS
env = [float(np.sqrt((x[i:i + hop] ** 2).mean())) for i in range(0, len(x), hop)]; mx = max(env)
SHOW = {'Ziçu.': 'Zissou.'}
json.dump({'t0': T0, 'dur': D, 'chars': al['characters'], 'start': al['character_start_times_seconds'], 'end': al['character_end_times_seconds'],
           'env': [round(e / mx, 3) for e in env], 'show': SHOW}, open('src/lb.json', 'w'), ensure_ascii=False)
W = lambda w: T0 + WT(w)
FX = [('light', .2, -8), ('peek', 1.08, -10), ('hop', 2.12, -9), ('hop', 2.55, -6), ('hop', 2.98, -5), ('skid', 3.0, -11), ('shimmer', W('Ziçu') - .1, -12), ('swell', W('mesmo') - .5, -16), ('swell', W('deixar') - .3, -16), ('shimmer', T0 + END + .55, -10)]
ins = ['-i', 'audio/lb2/voz.wav', '-i', 'audio/lb2/music.mp3'] + sum([['-i', f'audio/lb2/{k}.mp3'] for k, _, _ in FX], [])
ms = int(T0 * 1000)
A, B2 = T0 - .4, T0 + END + .15  # trilha a -27 dB sob a voz (folga de ~18 dB), mais presente na entrada e na cartela
vol = f"if(lt(t,{A}),0.2,if(lt(t,{A + .4}),0.2-(t-{A})/0.4*0.155,if(lt(t,{B2}),0.045,if(lt(t,{B2 + .6}),0.045+(t-{B2})/0.6*0.155,0.2))))"
fc = [f'[0:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay={ms}|{ms},apad,atrim=0:{D}[v]',
      f"[1:a]atrim=0:{D},aformat=sample_rates=48000:channel_layouts=stereo,volume='{vol}':eval=frame,afade=t=out:st={D - 1.2:.2f}:d=1.2[m]"]
for i, (k, t, db) in enumerate(FX, 2):
    d = int(t * 1000); fc.append(f'[{i}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={db}dB,adelay={d}|{d}[s{i}]')
fc.append('[v][m]' + ''.join(f'[s{i}]' for i in range(2, len(FX) + 2)) + f'amix=inputs={len(FX) + 2}:normalize=0:duration=first,atrim=0:{D}[x]')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', ';'.join(fc), '-map', '[x]', 'audio/lb2/mix_raw.wav'], check=True)
j = subprocess.run(['ffmpeg', '-i', 'audio/lb2/mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
m = json.loads(j[j.rindex('{'):])
af = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', 'audio/lb2/mix_raw.wav', '-af', af, '-ar', '48000', 'public/lb_mix.wav'], check=True)
print('ok', round(END, 2))
