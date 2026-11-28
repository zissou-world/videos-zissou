"""Mixa locução (segmentos do cues.json), trilha e efeitos; normaliza para -14 LUFS. Uso: python3 scripts/mix.py [ganho_musica_dB]"""
import json, subprocess, sys, os
PRE = float(os.environ.get('PRE', 0))   # pre-roll of the series intro (seconds); everything is delayed by it
MUS_DB = float(sys.argv[1]) if len(sys.argv) > 1 else -9
cues = json.load(open('cues.json'))
import unicodedata, re
def norm(w): return re.sub('[^a-z0-9]', '', unicodedata.normalize('NFD', w.lower()).encode('ascii', 'ignore').decode())
def Wd(si, w, n=1):
    k = 0
    for x in cues['words']:
        if x['scene'] == si and norm(x['w']) == norm(w):
            k += 1
            if k == n: return x['t']
    raise SystemExit(f'palavra {w} na cena {si}')
SC = cues['scenes']; TR = [(SC[i]['voEnd'] + SC[i + 1]['voStart']) / 2 for i in range(len(SC) - 1)]
CH = (2, 7, 13)
SFX = [('reveal', 1.4, -16), ('whoosh', 5.6, -16)] + [('whoosh', SC[i]['voStart'] - 3.6, -17) for i in CH] + [('reveal', SC[i]['voStart'] - 3.2, -21) for i in CH]
POPS = [(0, 'cedo', 'pop'), (0, 'aqui', 'pop'), (2, 'vendas', 'tick'), (2, 'meta', 'tick'), (2, 'visitas', 'tick'), (2, 'orcamentos', 'tick'), (2, 'olhinho', 'click'), (3, 'vinte', 'pop'), (3, 'bateu', 'tick'), (3, 'passado', 'click'), (4, 'realizado', 'tick'), (4, 'projecao', 'tick'), (4, 'falta', 'tick'), (5, 'orcamento', 'tick'), (5, 'esperando', 'tick'), (5, 'visita', 'tick'), (5, 'cadastrada', 'tick'), (6, 'funil', 'pop'), (6, 'ordene', 'click'), (7, 'equipe', 'click'), (7, 'pdf', 'click'), (8, 'busque', 'tick'), (8, 'transferir', 'click'), (9, 'top', 'pop'), (10, 'vinte', 'pop'), (10, 'coordenacao', 'pop'), (10, 'superadmin', 'pop'), (11, 'escala', 'pop'), (12, 'etiquetas', 'pop'), (12, 'imprima', 'click'), (13, 'reforco', 'pop'), (14, 'oportunidades', 'tick'), (14, 'risco', 'tick'), (14, 'apoiando', 'tick'), (14, 'recuperado', 'tick'), (15, 'motivo', 'pop'), (15, 'critica', 'tick'), (15, 'alta', 'tick'), (15, 'atencao', 'tick'), (16, 'ver', 'click'), (16, 'entrar', 'click'), (16, 'bonus', 'pop'), (17, 'modo', 'pop'), (17, 'desempenho', 'tick'), (17, 'configuracoes', 'tick'), (18, 'abrir', 'tick'), (18, 'aprovacoes', 'tick'), (18, 'central', 'tick')]
SFX += [(k, Wd(si, w) - .05, -21 if k in ('tick', 'type') else (-16 if k == 'click' else -18)) for si, w, k in POPS]
SFX += [('swell', SC[18]['voStart'] - 1.2, -19), ('reveal', cues['duration'] - 5.4, -17), ('pop', cues['duration'] - 3.5, -15)]
SFX = [(k, t + PRE, g) for k, t, g in SFX] + ([('swell', .4, -17), ('whoosh', 3.3, -13), ('whoosh', 4.5, -15)] if PRE else [])
DUR = cues['duration'] + PRE
inp, fc, mixv = ['-i', 'audio/music_a.mp3'], [], []
idx = 1
for i, s in enumerate(cues['segments']):
    inp += ['-i', f"audio/vo/{s['line']}.mp3"]
    d = s['to'] - s['from']
    fc.append(f"[{idx}:a]atrim={s['from']}:{s['to']},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st={max(0, d - .02):.3f}:d=0.02,"
              f"aresample=44100,aformat=channel_layouts=stereo,adelay={int((s['at'] + PRE) * 1000)}|{int((s['at'] + PRE) * 1000)}[v{i}]")
    mixv.append(f'[v{i}]'); idx += 1
fc.append(''.join(mixv) + f"amix=inputs={len(mixv)}:normalize=0,highpass=f=75,equalizer=f=3200:t=q:w=1.2:g=2,"
          "acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=3dB,asplit=2[vo][vsc]")
sx = []
for j, (k, t, g) in enumerate(SFX):
    inp += ['-i', f'audio/sfx/{k}.mp3']
    fc.append(f"[{idx}:a]aresample=44100,aformat=channel_layouts=stereo,volume={g}dB,adelay={int(t * 1000)}|{int(t * 1000)}[s{j}]")
    sx.append(f'[s{j}]'); idx += 1
MDUR = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', 'audio/music_a.mp3'], capture_output=True, text=True).stdout)
TEMPO = max(.9, min(1.0, MDUR / (DUR - PRE - .3)))
fc.append(f"[0:a]aresample=44100,aformat=channel_layouts=stereo,atempo={TEMPO:.4f},volume={MUS_DB}dB,adelay={int(PRE * 1000)}|{int(PRE * 1000)}[mus0]")
fc.append("[mus0][vsc]sidechaincompress=threshold=0.04:ratio=4:attack=30:release=400[mus]")
fc.append('[mus][vo]' + ''.join(sx) + f"amix=inputs={2 + len(sx)}:normalize=0:duration=longest,apad,atrim=0:{DUR},afade=t=out:st={DUR - 1.6}:d=1.6[out]")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inp, '-filter_complex', ';'.join(fc), '-map', '[out]', '-ar', '48000', 'audio/mix_raw.wav'], check=True)
# loudnorm 2 passes
m = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'audio/mix_raw.wav', '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(m[m.rindex('{'):m.rindex('}') + 1])
af = (f"loudnorm=I=-14:TP=-1.0:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}"
      f":measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'audio/mix_raw.wav', '-af', af, '-ar', '48000', 'audio/mix.wav'], check=True)
print('mix ok')
