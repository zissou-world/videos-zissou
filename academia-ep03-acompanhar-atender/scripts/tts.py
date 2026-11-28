"""Falas com a voz clonada (ElevenLabs, com tempos por caractere). Uso: python3 scripts/tts.py [l1 l2 ...]"""
import json, base64, os, sys, urllib.request
VOICE = 'cJSKs33JAhtkV2YLS9Cd'
CALM = dict(stability=.65, similarity_boost=.72, style=.15, speed=.93, use_speaker_boost=True)
WARM = dict(stability=.63, similarity_boost=.72, style=.18, speed=.94, use_speaker_boost=True)
HOT = dict(stability=.58, similarity_boost=.72, style=.25, speed=.95, use_speaker_boost=True)
LINES = {
  'l1': ('Está vendo essa receita em risco? É dinheiro que já está na sua mão. Só falta você chamar o cliente.', dict(stability=.62, similarity_boost=.72, style=.2, speed=.9, use_speaker_boost=True)),
  'l2': ('Todo orçamento parado é uma venda esperando um retorno. Neste vídeo, você aprende a não deixar nenhum escapar, e a responder o cliente antes que ele esfrie.', WARM),
  'l3': ('Em Orçamentos, o Foco do dia já ordena tudo por urgência e valor. No card do topo: o cliente, o valor, os dias sem contato e uma dica de abordagem. Toque em WhatsApp ou em Ligar, e depois diga se o cliente atendeu. Precisa de mais tempo? Toque em Adiar.', WARM),
  'l4': ('O Modo Foco mostra um orçamento por vez, sem distração. Fez o contato, registrou, e o próximo aparece. É o jeito mais rápido de zerar a fila.', dict(stability=.64, similarity_boost=.72, style=.16, speed=.89, use_speaker_boost=True)),
  'l5': ('Mais abaixo ficam as listas completas: Follow-up; Meus; Da loja; Fechados; e Perdidos. Orçamento perdido também tem valor: registre o motivo.', CALM),
  'l6': ('Na aba WhatsApp, você vê quem recebeu o PDF, quem abriu e quem respondeu. Abriu e não respondeu? Esse é o melhor momento de chamar.', WARM),
  'l7': ('A Recuperação manda ao cliente uma condição especial, com prazo. Use os filtros e ache quem está há dias sem responder. Quem comprou há pouco, ou está com conversa ativa, fica de fora sozinho, e não atrapalha uma negociação.', WARM),
  'l8': ('Escolha cinco ou dez por cento. Se o orçamento já tem desconto, o sistema avisa antes. O desconto total nunca passa da alçada do líder ou da coordenação. Passou? Precisa de aprovação, com justificativa. Os envios saem em fila: cem a cada dez minutos.', CALM),
  'l9': ('No menu Recuperação ficam os orçamentos e as visitas perdidos dos últimos noventa dias, com o motivo. O cliente que disse não no mês passado pode ser a venda deste mês.', WARM),
  'l10': ('Agora, as conversas. WhatsApp, Instagram e Messenger chegam todos aqui, em tempo real. Velocidade de resposta é venda.', HOT),
  'l11': ('O robô faz a triagem. Quem quer comprar entra na fila de Vendas da loja. Todos os vendedores da loja recebem o aviso, e o primeiro que aceitar leva. Se ninguém aceitar em vinte minutos, com a loja aberta, o cliente entra na fila geral.', WARM),
  'l12': ('Toque em Aceitar, e a conversa é sua. Responda logo. Se um colega aceitou antes, aparece o aviso, e a conversa some da sua fila. Do lado, você vê o cliente, o último orçamento e o que ele já comprou. Fora da janela de vinte e quatro horas, use um modelo aprovado.', dict(stability=.64, similarity_boost=.72, style=.16, speed=.89, use_speaker_boost=True)),
  'l13': ('Se o cliente tem dúvida de entrega, nota fiscal, troca ou garantia, o robô encaminha ao time de Pós-Venda, com o histórico completo. Você não precisa resolver sozinho.', CALM),
  'l14': ('Em Clientes em negociação ficam todos os seus clientes em andamento, como num quadro. Arraste o card até a próxima etapa, conforme a conversa avança.', WARM),
  'l15': ('Combinou de ligar na sexta? Agende um follow-up, e o sistema te lembra no dia.', WARM),
  'l16': ('A Agenda junta os contatos prioritários do dia, separados em urgentes, atenção e em dia. Comece pelos vermelhos.', HOT),
  'l17': ('Rotina vencedora: Foco do dia, Recuperação de quem sumiu, aceitar rápido e agendar o retorno. Antes de ir, confira o checklist e faça cada item no seu portal.', HOT),
  'l19': ('E isso tem pesquisa. Um estudo do MIT mostrou que quem responde o cliente em até cinco minutos tem vinte e uma vezes mais chance de avançar na venda do que quem demora trinta minutos. Cada minuto conta.', WARM),
  'l18': ('No próximo vídeo: os seus clientes e os seus resultados. Até lá!', HOT),
}
only = sys.argv[1:] or list(LINES)
key = os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected')
os.makedirs('audio/vo', exist_ok=True)
for k in only:
    text, vs = LINES[k]
    body = json.dumps({'text': text, 'model_id': 'eleven_multilingual_v2', 'voice_settings': vs}).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192',
                                 data=body, headers={'xi-api-key': key, 'Content-Type': 'application/json'})
    d = json.load(urllib.request.urlopen(req, timeout=120))
    open(f'audio/vo/{k}.mp3', 'wb').write(base64.b64decode(d['audio_base64']))
    json.dump(d['alignment'], open(f'audio/vo/{k}.json', 'w'), ensure_ascii=False)
    print(k, round(d['alignment']['character_end_times_seconds'][-1], 2))
