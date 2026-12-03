"""v6 sem render completo: renderiza só a abertura (coração) e os 5 cartões de capítulo e aproveita o resto do v4, quadro a quadro.
Uso: python3 scripts/splice_v6.py  -> out/reuniao_v6.mp4"""
import json, subprocess, os
F = json.load(open('src/film.json')); CO = round(F['co'] * 30); H2 = round(F['holds'][0] * 30); D = round(F['duration'] * 30)
OLD_CO, OLD_H1 = 129, 1267  # v4: abertura de 4,3 s e silêncio antes do recorde
new = lambda m: CO + m + 30 * (m >= H2)
old = lambda m: OLD_CO + m + 30 * (m >= OLD_H1) + 30 * (m >= H2)
cards = [(round((c['t'] - .1) * 30), round((c['t'] + 3.15) * 30)) for c in F['chapters']]
pieces = [('r', 0, CO)]
bounds = sorted({0, D, H2, OLD_H1, *[x for c in cards for x in c]})  # OLD_H1: o v4 tem 1 s preto aí
for a, b in zip(bounds, bounds[1:]):
    if a == H2: pieces.append(('o', old(H2) - 30, 30))  # 1 s preto antes de "Dezembro chegou!" (já existe no v4)
    if any(a >= c0 and b <= c1 for c0, c1 in cards): pieces.append(('r', new(a), b - a))
    else: pieces.append(('o', old(a), b - a))
count = lambda o: int(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', o], capture_output=True, text=True).stdout.strip().split(',')[0] or 0)
os.makedirs('out/v6', exist_ok=True); lst = []
for i, (k, s0, n) in enumerate(pieces):
    o = f'out/v6/p{i:02d}.mp4'; lst.append(o)
    if os.path.exists(o) and count(o) == n: print(i, 'pronto'); continue
    if k == 'r': subprocess.run(['npx', 'remotion', 'render', 'Reuniao', o, f'--frames={s0}-{s0 + n - 1}', '--muted', '--log=error'], check=True)
    else: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{s0 / 30:.6f}', '-i', 'out/reuniao_v4.mp4', '-frames:v', str(n), '-an', '-c:v', 'libx264', '-crf', '12', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', o], check=True)
    got = count(o)
    print(i, k, s0, n, 'got', got, flush=True); assert got == n, o
open('out/v6/list.txt', 'w').write(''.join(f"file '{os.path.basename(x)}'\n" for x in lst))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'out/v6/list.txt', '-i', 'public/mix_v4.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium',
                '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', 'out/reuniao_v6.mp4'], check=True)
print('ok', sum(p[2] for p in pieces), 'frames; total esperado', round(F['total'] * 30))
