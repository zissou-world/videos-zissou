"""Falas sincronizadas com voz brasileira.
O som que o gerador de vídeo cria junto com a boca às vezes sai com sotaque de Portugal. Aqui, a fala gravada no ElevenLabs
(vozes pt-BR) é encaixada, frase por frase, no tempo exato em que a boca fala no clipe (tempos de audio/spans.json),
com leve ajuste de andamento quando precisa. Grava audio/br/<plano>.wav, do tamanho do clipe, que o mix usa no lugar do som do clipe.
Uso: python3 scripts/br_sync.py"""
import json, os, re, subprocess, uuid, urllib.request
SYNC = {'P1': ['d15'], 'P2': ['d16'], 'A3': ['d01'], 'A4': ['d02'], 'B2': ['d04'], 'B3': ['d05'], 'C3': ['d06'], 'C4': ['d07', 'd08'],
        'D1a': ['d09'], 'D2': ['d10k'], 'D1b': ['d11'], 'F4': ['d14']}
SP = json.load(open('audio/spans.json')); os.makedirs('audio/br', exist_ok=True)
CACHE = 'audio/br/tts_words.json'; TW = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
src = lambda k: f'audio/vo/{k}.wav' if k in ('d10k', 'd12k') else f'audio/vo/{k}.mp3'
norm = lambda w: re.sub(r'[^a-zà-ú0-9]', '', w.lower())
dur = lambda p: float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout)
def stt(p):
    data = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-vn', '-ac', '1', '-ar', '16000', '-f', 'wav', '-'], capture_output=True).stdout
    bd = uuid.uuid4().hex
    body = (f'--{bd}\r\nContent-Disposition: form-data; name="model_id"\r\n\r\nscribe_v1\r\n--{bd}\r\nContent-Disposition: form-data; name="language_code"\r\n\r\npor\r\n'
            f'--{bd}\r\nContent-Disposition: form-data; name="file"; filename="a.wav"\r\nContent-Type: audio/wav\r\n\r\n').encode() + data + f'\r\n--{bd}--\r\n'.encode()
    r = urllib.request.Request('https://api.elevenlabs.io/v1/speech-to-text', data=body, headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': f'multipart/form-data; boundary={bd}'})
    return [[w['text'], round(w['start'], 3), round(w['end'], 3)] for w in json.load(urllib.request.urlopen(r, timeout=120))['words'] if w['type'] == 'word']
for k in sorted({k for ks in SYNC.values() for k in ks}):
    if k not in TW: TW[k] = stt(src(k))
json.dump(TW, open(CACHE, 'w'), indent=1)

def phrases(ws, gap=.28):          # grupos de palavras separados por pausa ou fim de frase
    out = [[ws[0]]]
    for a, b in zip(ws, ws[1:]):
        if b[1] - a[2] > gap or a[0][-1] in '.?!': out.append([b])
        else: out[-1].append(b)
    return out

for sh, ks in SYNC.items():
    clen = dur(f'audio/clip/{sh}.wav'); cw = SP[sh]['words']; pieces = []; ci = 0
    for k in ks:
        tw = TW[k]; n = len(tw); seg = cw[ci:ci + n]; ci += n
        if [norm(w[0]) for w in seg] != [norm(w[0]) for w in tw]:
            print(f'  {sh}/{k}: palavras diferentes, encaixe da frase inteira', [w[0] for w in seg], [w[0] for w in tw])
            groups = [(tw, seg)]
        else:
            groups, i = [], 0
            for ph in phrases(seg):
                groups.append((tw[i:i + len(ph)], ph)); i += len(ph)
        tl = dur(src(k))
        for gi, (t, c) in enumerate(groups):
            t0 = max(0, t[0][1] - .04); t1 = t[-1][2] + .06
            if gi == len(groups) - 1: t1 = min(tl, t[-1][2] + .6)          # guarda o respiro ou o riso do fim
            c0 = c[0][1] - (t[0][1] - t0)
            f = (t[-1][2] - t[0][1]) / max(.05, c[-1][2] - c[0][1])          # >1: a fala gravada é mais longa e acelera
            f = min(1.3, max(.77, f))
            pieces.append((k, t0, t1, max(0, c0), f))
            print(f'{sh}/{k}: "{" ".join(w[0] for w in c)}" no clipe {c[0][1]:.2f}s, andamento x{f:.2f}')
    fc, inp = [], []
    for j, (k, t0, t1, c0, f) in enumerate(pieces):
        inp += ['-i', src(k)]; ms = int(c0 * 1000)
        fc.append(f'[{j}:a]aresample=48000,aformat=channel_layouts=mono,atrim={t0:.3f}:{t1:.3f},asetpts=PTS-STARTPTS,rubberband=tempo={f:.4f}:transients=smooth,asetpts=N/SR/TB,'
                  f'afade=t=in:d=0.02,afade=t=out:st={max(0, (t1 - t0) / f - .06):.3f}:d=0.06,adelay=delays={ms}:all=1,apad=whole_dur={clen:.3f}[p{j}]')
    fc.append(''.join(f'[p{j}]' for j in range(len(pieces))) + f'amix=inputs={len(pieces)}:normalize=0:duration=longest[o]')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inp, '-filter_complex', ';'.join(fc), '-map', '[o]', '-t', f'{clen:.3f}', '-ar', '48000', f'audio/br/{sh}.wav'], check=True)
print('ok audio/br')
