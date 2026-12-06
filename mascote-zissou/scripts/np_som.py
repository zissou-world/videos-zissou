"""Nosso Padrão: trilha (ElevenLabs Music, seções nas cenas) e efeitos. Uso: python3 scripts/np_som.py [musica|fx] [seed]"""
import json, os, sys, urllib.request
key = os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected')
def post(url, body, out, to=600):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={'xi-api-key': key, 'Content-Type': 'application/json'})
    open(out, 'wb').write(urllib.request.urlopen(req, timeout=to).read()); print('ok', out, flush=True)
what = sys.argv[1] if len(sys.argv) > 1 else 'all'
if what in ('all', 'musica'):
    G = ['premium modern brand film score', 'warm and elegant', 'felt piano, soft pizzicato strings, light marimba plucks, gentle brushed percussion', 'playful animated-film charm, optimistic', 'instrumental', '104 bpm', 'clean mix with space for dialogue']
    N = ['vocals', 'choir', 'singing', 'lyrics', 'heavy drums', 'electric guitar', 'dubstep', 'distortion', 'epic trailer', 'cheesy']
    S = [('Abertura', ['soft felt piano motif', 'intimate, welcoming'], ['drums'], 4200),
         ('Encontro', ['light playful pizzicato and marimba join', 'bouncy, curious, warm'], ['loud'], 20300),
         ('Bastidores', ['softer, reflective', 'piano and pads only', 'thoughtful'], ['percussion'], 13900),
         ('Marca', ['gradual build of pride', 'strings swell gently', 'brushed rhythm returns'], ['dark'], 20600),
         ('Exposicao', ['gentle forward motion', 'brief tender suspended moment then confident resolve'], ['tense horror'], 24000),
         ('Regra', ['bright uplifting lift', 'joyful accents'], ['slow'], 6500),
         ('Excelencia', ['inspiring emotional build', 'full warm strings and piano', 'heartfelt'], ['bombastic'], 19000),
         ('Final', ['resolving final chord with a soft bell-like shimmer', 'short natural tail'], ['fade out slowly'], 6480)]
    D_ms = int(round(json.load(open('src/np.json'))['dur'] * 1000)); k = D_ms / sum(x[3] for x in S)  # seções acompanham a duração atual
    S = [(n, pp, q, int(round(dd * k))) for n, pp, q, dd in S]; S[-1] = (*S[-1][:3], D_ms - sum(x[3] for x in S[:-1]))
    plan = {'positive_global_styles': G, 'negative_global_styles': N, 'sections': [{'section_name': n, 'positive_local_styles': p, 'negative_local_styles': q, 'duration_ms': d, 'lines': []} for n, p, q, d in S]}
    body = {'composition_plan': plan, 'model_id': 'music_v1'}
    if len(sys.argv) > 2: body['seed'] = int(sys.argv[2])
    post('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', body, 'audio/np/musica.mp3')
if what in ('all', 'fx'):
    FX = {'ding': ('a single clean ring of a chrome hotel reception desk bell, bright, crisp, natural decay', 1.4),
          'hop': ('soft cartoon hop, tiny airy whoosh, gentle and cute, very short', .5),
          'land': ('soft plush thump landing on a fluffy duvet, muffled, gentle', .5),
          'pop': ('soft glossy UI pop, elegant, subtle', .5),
          'whoosh': ('smooth elegant air whoosh transition, premium, subtle', 1.0),
          'drop': ('soft pillow dropping onto a mattress, fluffy thud', .6),
          'slide': ('soft fabric sliding across a bed sheet', .8),
          'check': ('positive gentle confirmation chime, two soft notes, premium app', .8),
          'sad': ('tiny sad descending cartoon whistle, soft, short, cute', .9)}
    for k, (txt, d) in FX.items():
        post('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_192', {'text': txt, 'duration_seconds': d, 'prompt_influence': .6}, f'audio/np/fx/{k}.mp3', 120)
