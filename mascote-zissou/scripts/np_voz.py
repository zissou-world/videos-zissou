"""Nosso Padrão: gera as falas (Marcio = voz clonada; Little Blue = Jonas), com tempos por letra, e confere por STT.
Uso: python3 scripts/np_voz.py [ids...]   (sem ids = todas)"""
import json, os, sys, base64, urllib.request
KEY = os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected')
MAR = 'cJSKs33JAhtkV2YLS9Cd'; LBV = 'IGmfzACCDHYu8YfQJuVi'
WARM = dict(stability=.58, similarity_boost=.74, style=.2, speed=1.03, use_speaker_boost=True)
CALM = dict(stability=.62, similarity_boost=.74, style=.15, speed=1.02, use_speaker_boost=True)
LBS = dict(stability=.34, similarity_boost=.8, style=.55, speed=1.0, use_speaker_boost=True)
LINES = [
  ('m1', MAR, WARM, "Olá, time! Tudo bem? Hoje eu trouxe uma companhia especial."),
  ('l1', LBV, LBS, "Little Blue, anfitrião da Ziçu, ao seu dispor!"),
  ('m2', MAR, WARM, "A Ziçu está crescendo. E quanto mais a gente cresce, mais importante é ter um padrão de excelência em todas as lojas."),
  ('l2', LBV, LBS, "O cliente precisa viver a mesma experiência, em qualquer loja que escolher!"),
  ('m3', MAR, WARM, "Exatamente."),
  ('l3', LBV, dict(LBS, stability=.4, style=.45), "Só que... eu ouvi umas coisas nos atendimentos."),
  ('m4', MAR, CALM, "Essas são questões internas, Little Blue. A gente resolve aqui dentro, sem transferir os nossos desafios para o cliente."),
  ('l4', LBV, LBS, "Então, no lugar do problema..."),
  ('m5', MAR, WARM, "a gente apresenta a solução. O nosso papel é transmitir segurança e proporcionar a melhor experiência possível."),
  ('l5', LBV, LBS, "E todo produto que a gente apresenta..."),
  ('m6', MAR, WARM, "carrega a nossa marca, a nossa identidade e o nosso compromisso com a qualidade. O cliente está comprando Ziçu. E é essa marca que a gente valoriza em cada atendimento."),
  ('l6', LBV, LBS, "Agora imagina: o cliente entra, experimenta, se encanta... e, na hora de comprar, não tem."),
  ('m7', MAR, CALM, "Isso a gente não pode permitir. Se um produto saiu de linha ou não está disponível para venda, ele sai da exposição. É responsabilidade de todos, especialmente dos nossos líderes: a loja precisa estar pronta para vender tudo o que apresenta."),
  ('l7', LBV, LBS, "Regra fácil de lembrar: se está exposto..."),
  ('jm', MAR, dict(WARM, style=.3), "precisa estar à venda!"),
  ('jl', LBV, LBS, "precisa estar à venda!"),
  ('m8', MAR, WARM, "Construir uma grande marca vai muito além de vender bons produtos. É cuidar de cada detalhe, de cada palavra e de cada experiência. Queremos abrir mais lojas, conquistar mais clientes e crescer cada vez mais. E isso a gente constrói junto, com uma cultura de excelência. Conto com todos vocês!"),
  ('l8', LBV, LBS, "Pode contar comigo também!"),
]
def stt(path):
    bd = '----np'; data = (f'--{bd}\r\nContent-Disposition: form-data; name="model_id"\r\n\r\nscribe_v1\r\n--{bd}\r\nContent-Disposition: form-data; name="language_code"\r\n\r\npt\r\n--{bd}\r\nContent-Disposition: form-data; name="file"; filename="a.mp3"\r\nContent-Type: audio/mpeg\r\n\r\n').encode() + open(path, 'rb').read() + f'\r\n--{bd}--\r\n'.encode()
    q = urllib.request.Request('https://api.elevenlabs.io/v1/speech-to-text', data=data, headers={'xi-api-key': KEY, 'Content-Type': f'multipart/form-data; boundary={bd}'})
    return json.loads(urllib.request.urlopen(q, timeout=300).read())['text']
only = sys.argv[1:]
for i, (k, v, vs, txt) in enumerate(LINES):
    if only and k not in only: continue
    body = {'text': txt, 'model_id': 'eleven_multilingual_v2', 'language_code': 'pt', 'voice_settings': vs}
    if i > 0: body['previous_text'] = LINES[i - 1][3]
    if i + 1 < len(LINES): body['next_text'] = LINES[i + 1][3]
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{v}/with-timestamps?output_format=mp3_44100_192', data=json.dumps(body).encode(), headers={'xi-api-key': KEY, 'Content-Type': 'application/json'})
    r = json.loads(urllib.request.urlopen(req, timeout=300).read())
    out = f'audio/np/{k}'; open(out + '.mp3', 'wb').write(base64.b64decode(r['audio_base64'])); json.dump(dict(r['alignment'], text=txt), open(out + '.json', 'w'), ensure_ascii=False)
    print(f'{k} {r["alignment"]["character_end_times_seconds"][-1]:.2f}s | {stt(out + ".mp3")}', flush=True)
