"""Nosso Padrão: envia os dois takes do Marcio (aberto e close) para o HeyGen Avatar 6 e baixa o resultado.
Uso: python3 scripts/np_heygen.py submit | wait"""
import json, sys, os, time, uuid, urllib.request
H = {'x-api-key': 'proxy-injected'}
ST = 'audio/np/out/heygen_jobs.json'
def up(path):
    bd = uuid.uuid4().hex; ct = 'image/jpeg' if path.endswith('.jpg') else 'audio/wav'
    data = (f'--{bd}\r\nContent-Disposition: form-data; name="file"; filename="{os.path.basename(path)}"\r\nContent-Type: {ct}\r\n\r\n').encode() + open(path, 'rb').read() + f'\r\n--{bd}--\r\n'.encode()
    r = urllib.request.Request('https://api.heygen.com/v3/assets', data=data, headers=dict(H, **{'Content-Type': f'multipart/form-data; boundary={bd}'}))
    return json.loads(urllib.request.urlopen(r, timeout=300).read())['data']['asset_id']
MP = {
 'W': ("Locked-off static camera, no zoom, background completely still. He stands at the left of frame and is talking with a small friendly character "
       "sitting on the bed at the right side of the frame, slightly below his eye line. Keep his head and gaze turned toward screen right and slightly down, "
       "toward the bed, the whole time. Warm, relaxed, confident executive. Small natural hand gestures at waist level, never covering the face. "
       "During silent moments he listens attentively: soft smile, small nods, natural blinking, subtle breathing."),
 'C': ("Locked-off static camera, no zoom, background completely still. He speaks directly to the camera, to his team, with a warm, confident and sincere tone. "
       "Subtle natural head movements and expressions, gentle smile at the end of sentences, natural blinking. Shoulders relaxed. "
       "During silent moments he holds a soft, attentive smile."),
}
REF = {'W': 'public/np/wide.jpg', 'C': 'public/np/close.jpg'}
RES = {'W': '2k', 'C': '1080p'}
if sys.argv[1] == 'submit':
    jobs = {}
    for k in ('W', 'C'):
        img, aud = up(REF[k]), up(f'audio/np/out/heygen_{k}.wav')
        body = {'model': 'heygen-avatar-6', 'reference_images': [{'type': 'asset_id', 'asset_id': img}], 'audio': {'type': 'asset_id', 'asset_id': aud}, 'resolution': RES[k], 'motion_prompt': MP[k]}
        r = urllib.request.Request('https://api.heygen.com/v3/models/avatars', data=json.dumps(body).encode(), headers=dict(H, **{'Content-Type': 'application/json'}))
        d = json.loads(urllib.request.urlopen(r, timeout=300).read()); print(k, json.dumps(d)[:300]); jobs[k] = d['data']['video_id']
    json.dump(jobs, open(ST, 'w'))
else:
    jobs = json.load(open(ST)); left = dict(jobs)
    while left:
        for k, vid in list(left.items()):
            d = json.loads(urllib.request.urlopen(urllib.request.Request(f'https://api.heygen.com/v3/models/videos/{vid}', headers=H), timeout=60).read())['data']
            if d['status'] == 'completed':
                urllib.request.urlretrieve(d['video_url'], f'audio/np/out/take_{k}.mp4'); print(k, 'ok', d.get('duration'), d.get('width'), d.get('height'), flush=True); left.pop(k)
            elif d['status'] in ('failed', 'cancelled'): print(k, d); left.pop(k)
        if left: time.sleep(30)
