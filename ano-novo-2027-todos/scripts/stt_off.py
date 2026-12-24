"""Acha, pela transcrição de cada clipe, o instante em que a fala começa e termina; grava audio/offsets.json (início) e audio/spans.json."""
import json, os, subprocess, uuid, urllib.request
M = {'P1': [('d15', 'Oi')], 'P2': [('d16', 'Chegou')], 'A3': [('d01', 'E')], 'A4': [('d02', 'Hoje')], 'B2': [('d04', 'Pode')], 'B3': [('d05', 'Oi')], 'C3': [('d06', 'Oi')], 'C4': [('d07', 'Fechou'), ('d08', 'Fechei')],
     'D1a': [('d09', 'Filho')], 'D1b': [('d11', 'Vai')], 'D2': [('d10k', 'A')], 'F4': [('d14', 'Vamos')]}
def stt(p):
    data = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-vn', '-ac', '1', '-ar', '16000', '-f', 'wav', '-'], capture_output=True).stdout
    bd = uuid.uuid4().hex
    body = (f'--{bd}\r\nContent-Disposition: form-data; name="model_id"\r\n\r\nscribe_v1\r\n--{bd}\r\nContent-Disposition: form-data; name="file"; filename="a.wav"\r\nContent-Type: audio/wav\r\n\r\n').encode() + data + f'\r\n--{bd}--\r\n'.encode()
    r = urllib.request.Request('https://api.elevenlabs.io/v1/speech-to-text', data=body, headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': f'multipart/form-data; boundary={bd}'})
    return [w for w in json.load(urllib.request.urlopen(r, timeout=120))['words'] if w['type'] == 'word']
OFF, SP = {}, {}
OLD = json.load(open('audio/spans.json')) if os.path.exists('audio/spans.json') else {}
OFF0 = json.load(open('audio/offsets.json')) if os.path.exists('audio/offsets.json') else {}
for c, ls in M.items():
    if c in OLD and all(k in OFF0 for k, _ in ls): OFF.update({k: OFF0[k] for k, _ in ls}); SP[c] = OLD[c]; continue
    if not os.path.exists(f'audio/clip/{c}.wav'): continue
    ws = stt(f'audio/clip/{c}.wav'); print(c, ' '.join(f"{w['text']}@{w['start']:.2f}" for w in ws))
    for k, first in ls:
        w = next(w for w in ws if w['text'].strip('.,?!').startswith(first)); OFF[k] = round(w['start'], 3)
    SP[c] = {'span': [round(ws[0]['start'], 3), round(ws[-1]['end'], 3)], 'words': [[w['text'], round(w['start'], 3), round(w['end'], 3)] for w in ws]}
json.dump(OFF, open('audio/offsets.json', 'w'), indent=1); json.dump(SP, open('audio/spans.json', 'w'), indent=1)
