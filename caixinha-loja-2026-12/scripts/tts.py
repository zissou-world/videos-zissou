"""Narração da Caixinha da Loja com a voz clonada (ElevenLabs, tempos por caractere). Falas exatas do roteiro. Uso: python3 scripts/tts.py [k1 k2 ...]"""
import json, base64, os, sys, urllib.request
VOICE = 'cJSKs33JAhtkV2YLS9Cd'
WARM = dict(stability=.6, similarity_boost=.74, style=.2, speed=.95, use_speaker_boost=True)
RISE = dict(stability=.52, similarity_boost=.72, style=.3, speed=.97, use_speaker_boost=True)
PEAK = dict(stability=.45, similarity_boost=.72, style=.42, speed=.93, use_speaker_boost=True)
LINES = {
  's1': ('Recebeu dinheiro de uma compra na loja? Registre na Caixinha da Loja. Assim, você acompanha o valor recebido e o Financeiro consegue conferir o depósito.', RISE),
  's2': ('No Painel do Líder, encontre a Caixinha da Loja e clique em Registrar recebimento. Você vai registrar a loja, o pedido, o valor em dinheiro e a data do pagamento.', WARM),
  's3': ('Confira a loja e digite o número do pedido. Se o sistema mostrar a data e o total da compra, confira essas informações. Se não encontrar o pedido, revise o número antes de continuar.', WARM),
  's4': ('Aqui vai só o valor recebido em dinheiro. Por exemplo: a compra foi de mil e quinhentos reais, mas o cliente pagou seiscentos em dinheiro. Registre apenas seiscentos reais, não o total da compra.', WARM),
  's5': ('Confira a data em que o cliente entregou o dinheiro. O campo começa com a data de hoje, mas você deve informar o dia correto. A observação é opcional e pode ajudar a explicar o recebimento.', WARM),
  's6': ('Antes de salvar, confira tudo. Depois, clique uma vez em Registrar recebimento e aguarde a confirmação. O Financeiro é notificado e o lançamento fica aguardando depósito.', WARM),
  's7': ('Atenção: fazer o depósito na conta da empresa é responsabilidade do líder da loja. O Financeiro só verifica e confirma que o dinheiro entrou. Em Ver lançamentos, você acompanha o registro. Aguardando depósito significa que o Financeiro ainda não confirmou a entrada na conta. A previsão de depósito não é uma confirmação. Quando o Financeiro confirmar, a situação muda para Depósito confirmado.', WARM),
  's8': ('Digitou algo errado? Abra o lançamento pendente, clique em Corrigir e explique o motivo. Se aparecer um aviso de que esse pedido já tem registro, confira o lançamento existente antes de continuar. Não registre o mesmo recebimento duas vezes.', WARM),
  'sf': ('O Financeiro acompanha os recebimentos de todas as lojas. Ele não faz o depósito: verifica e confirma. Também pode ajustar os dados e informar a previsão do depósito. Quando o valor integral entrar na conta, confirma com a data em que o depósito aconteceu. Se houver correção depois, o motivo e as alterações ficam no histórico.', WARM),
  's9': ('Recebeu em dinheiro? Registre na Caixinha e faça o depósito. Acompanhe por aqui: o Financeiro verifica e confirma.', PEAK),
}
only = sys.argv[1:] or list(LINES)
os.makedirs('audio/vo', exist_ok=True)
for k in only:
    text, vs = LINES[k]
    body = json.dumps({'text': text, 'model_id': 'eleven_multilingual_v2', 'voice_settings': vs}).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192',
                                 data=body, headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
    d = json.load(urllib.request.urlopen(req, timeout=180))
    open(f'audio/vo/{k}.mp3', 'wb').write(base64.b64decode(d['audio_base64']))
    json.dump({'text': text, **d['alignment']}, open(f'audio/vo/{k}.json', 'w'), ensure_ascii=False)
    print(k, round(d['alignment']['character_end_times_seconds'][-1], 2))
