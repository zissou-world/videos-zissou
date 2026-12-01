"""Narração do vídeo Entrega futura (data de contato) com a voz clonada (ElevenLabs, tempos por caractere). Uso: python3 scripts/tts.py [n1 n2 ...]"""
import json, base64, os, sys, urllib.request
VOICE = 'cJSKs33JAhtkV2YLS9Cd'
SOFT = dict(stability=.66, similarity_boost=.74, style=.14, speed=.9, use_speaker_boost=True)     # abertura, íntimo
WARM = dict(stability=.6, similarity_boost=.74, style=.2, speed=.94, use_speaker_boost=True)
RISE = dict(stability=.5, similarity_boost=.72, style=.32, speed=.98, use_speaker_boost=True)     # números, empolgação
PEAK = dict(stability=.42, similarity_boost=.72, style=.45, speed=.95, use_speaker_boost=True)
LINES = {
  'e1': ('Time, atenção ao registrar uma entrega futura! A data que você preenche tem uma função muito importante.', RISE),
  'e2': ('Esse campo indica quando o pós-venda deve entrar em contato com o cliente, para dar continuidade à entrega. Não é a data em que o pedido vai chegar.', WARM),
  'e3': ('Por isso, registre uma data de contato entre sete e dez dias antes de quando o cliente deseja receber.', WARM),
  'e4': ('Por exemplo: se o cliente deseja receber no dia vinte, registre o contato entre os dias dez e treze. Assim, o pós-venda pode alinhar os próximos passos e confirmar o prazo.', WARM),
  'e5': ('Data certa no registro, time alinhado e cliente bem atendido. Contamos com vocês!', PEAK),
}
only = sys.argv[1:] or list(LINES)
os.makedirs('audio/vo', exist_ok=True)
for k in only:
    text, vs = LINES[k]
    body = json.dumps({'text': text, 'model_id': 'eleven_multilingual_v2', 'voice_settings': vs}).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192',
                                 data=body, headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
    d = json.load(urllib.request.urlopen(req, timeout=120))
    open(f'audio/vo/{k}.mp3', 'wb').write(base64.b64decode(d['audio_base64']))
    json.dump(d['alignment'], open(f'audio/vo/{k}.json', 'w'), ensure_ascii=False)
    print(k, round(d['alignment']['character_end_times_seconds'][-1], 2))
