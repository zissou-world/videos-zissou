"""Testa vozes de personagem para o Little Blue: gera a fala com tempos por letra e confere a pronúncia de "Little Blue" em inglês (STT em inglês só no trecho do nome).
Uso: python3 scripts/lb_vozes.py ["texto da fala"]   (sem texto, usa a fala de apresentação)"""
import json, os, sys, base64, subprocess, urllib.request, urllib.error
KEY = os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected')
TXT = sys.argv[1] if len(sys.argv) > 1 else "Olá! Eu sou o Little Blue, o mascote da Ziçu. Sou feito do mesmo tecido dos nossos colchões... pra deixar o seu dia mais leve. Prazer!"
VOZES = {'jonas': 'IGmfzACCDHYu8YfQJuVi', 'zel': 'O4zHchxaTYyyLhoM3tNt', 'nikolas': 'qFUlzR6oDn8rdvk5O5jr'}
def tts(nome, vid, model, tag):
    body = {'text': TXT, 'model_id': model, 'language_code': 'pt', 'voice_settings': {'stability': .5 if model == 'eleven_v3' else .32, 'similarity_boost': .8, 'style': .55, 'use_speaker_boost': True}}
    if model == 'eleven_v3': body.pop('language_code')
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{vid}/with-timestamps?output_format=mp3_44100_192', data=json.dumps(body).encode(), headers={'xi-api-key': KEY, 'Content-Type': 'application/json'})
    try: r = json.loads(urllib.request.urlopen(req, timeout=300).read())
    except urllib.error.HTTPError as e: print(nome, model, 'ERRO', e.read()[:300]); return
    out = f'audio/lb2/{nome}_{tag}'; open(out + '.mp3', 'wb').write(base64.b64decode(r['audio_base64'])); json.dump(r['alignment'], open(out + '.json', 'w'), ensure_ascii=False)
    al = r['alignment']; s = ''.join(al['characters']); i = s.index('Little'); j = s.index('Blue') + 4
    a, b = al['character_start_times_seconds'][i] - .05, al['character_end_times_seconds'][j - 1] + .08
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', out + '.mp3', '-ss', f'{a:.3f}', '-to', f'{b:.3f}', out + '_nome.mp3'], check=True)
    def stt(f, lang):
        bd = '----lb'; data = (f'--{bd}\r\nContent-Disposition: form-data; name="model_id"\r\n\r\nscribe_v1\r\n--{bd}\r\nContent-Disposition: form-data; name="language_code"\r\n\r\n{lang}\r\n--{bd}\r\nContent-Disposition: form-data; name="file"; filename="a.mp3"\r\nContent-Type: audio/mpeg\r\n\r\n').encode() + open(f, 'rb').read() + f'\r\n--{bd}--\r\n'.encode()
        q = urllib.request.Request('https://api.elevenlabs.io/v1/speech-to-text', data=data, headers={'xi-api-key': KEY, 'Content-Type': f'multipart/form-data; boundary={bd}'})
        return json.loads(urllib.request.urlopen(q, timeout=300).read())['text']
    print(f'{nome:8} {tag:4} dur {al["character_end_times_seconds"][-1]:.2f}s | nome(en): {stt(out + "_nome.mp3", "en")!r} | frase(pt): {stt(out + ".mp3", "pt")!r}')
for nome, vid in VOZES.items():
    for model, tag in [('eleven_multilingual_v2', 'v2'), ('eleven_v3', 'v3')]:
        tts(nome, vid, model, tag)
