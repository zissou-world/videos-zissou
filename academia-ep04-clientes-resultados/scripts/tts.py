"""Falas com a voz clonada (ElevenLabs, com tempos por caractere). Uso: python3 scripts/tts.py [l1 l2 ...]"""
import json, base64, os, sys, urllib.request
VOICE = 'cJSKs33JAhtkV2YLS9Cd'
CALM = dict(stability=.65, similarity_boost=.72, style=.15, speed=.93, use_speaker_boost=True)
WARM = dict(stability=.63, similarity_boost=.72, style=.18, speed=.94, use_speaker_boost=True)
HOT = dict(stability=.58, similarity_boost=.72, style=.25, speed=.95, use_speaker_boost=True)
LINES = {
  'l1': ('A sua próxima venda pode já estar na sua lista de clientes. E o seu painel mostra onde você pode crescer.', dict(stability=.62, similarity_boost=.72, style=.2, speed=.9, use_speaker_boost=True)),
  'l2': ('Nem toda venda começa com um cliente novo. Muitas começam com quem já comprou e confia na Ziçu. E no final do vídeo, você vai saber ler os seus números como um gerente.', WARM),
  'l3': ('No Atendimento VIP, a inteligência artificial seleciona todos os dias clientes de alto valor e com intenção real de compra. Em Disponíveis, toque em Pegar lead, e ele vai para Meus leads: agora é seu. Entre em contato rápido; quanto mais rápido você responde, maior a conversão. Depois, registre o resultado. Não deu certo? Marque o motivo. Os atendidos ficam em Concluídos.', WARM),
  'l4': ('A Minha Carteira reúne os seus clientes, priorizados por oportunidade de recompra. No topo, você vê quantos clientes tem, quantos estão prontos para um contato, e quanto a carteira já gerou de vendas nos últimos trinta dias.', WARM),
  'l5': ('Na campanha Black, o cliente que escolheu retirar o presente na loja aparece aqui. Veja os agendados do dia, separe, e toque em Entregar presente, conferindo o cliente pelo QR ou pelo código. Essa tela só vale enquanto a campanha estiver no ar.', WARM),
  'l6': ('Em Minha Evolução, você vê a sua conversão, a sua receita e o seu tíquete médio, e a setinha mostra se subiu ou caiu em relação ao mês anterior. Logo abaixo, o seu melhor mês, o seu melhor dia e as premiações dos últimos seis meses. Troque o período: três meses, seis meses, um ano ou dois anos.', CALM),
  'l7': ('Os gráficos mostram a tendência. A taxa de conversão mostra quantas visitas você atendeu, e quantas viraram venda. A receita por mês conta só os pedidos atribuídos a você, online e na loja, com as trocas descontadas e as canceladas fora. Conversão caindo? Reveja o follow-up. Tíquete caindo? Ofereça o ritual completo.', HOT),
  'l8': ('No Top cinco produtos do mês estão os itens que você mais vendeu. O alerta laranja avisa quando o estoque está abaixo da média de vendas da última semana. E em O que você mais atende, você vê em que categoria ainda pode crescer.', WARM),
  'l9': ('Abra o Ziirênk: lá está o ranking. No topo ficam as premiações do mês, a sua posição e quanto está em jogo; em Ranking e regras, você vê como funciona. Abaixo, o ranking dos vendedores, com visitas, vendas, conversão e score. A posição vem só das vendas pagas, descontados os reembolsos. Veja quanto falta, e suba no ranking.', WARM),
  'l10': ('Em Feedback fica a linha do tempo com as orientações, os reconhecimentos e os pontos de melhoria que a sua liderança enviou. Leia, e use cada um deles na sua evolução.', CALM),
  'l11': ('Quando a coordenação vier fazer a auditoria, abra o QR Check-in da Auditoria e mostre esta tela. O coordenador escaneia o QR com o celular, e isso valida a presença na loja. O código muda a cada poucos segundos, e a auditoria é liberada automaticamente depois do check-in.', WARM),
  'l12': ('Todo dia: um VIP e cinco contatos da carteira. Uma vez por dia, os seus números. Uma vez por semana, o ranking. Antes de ir, confira o checklist e faça cada item no seu portal.', HOT),
  'l14': ('Na lateral ficam os segmentos: aniversário, hora de trocar o colchão, um ano de colchão, quem comprou colchão e não levou travesseiro ou lençol, o VIP silencioso, quem sumiu, e os clientes perto da sua loja. Escolha um segmento, e a lista mostra só esses clientes.', WARM),
  'l15': ('Em Fale com estes cinco hoje, o sistema já separa os cinco contatos mais importantes do seu dia. E os filtros mostram quem está sem contato, quem você já contatou, quem é hora de retomar, e quem foi adiado.', WARM),
  'l16': ('Toque no cliente. Do lado aparecem o motivo do contato, o desconto sugerido, o que aconteceu no último contato e o histórico de compras. A mensagem já vem pronta pelo segmento, e você pode editar antes de enviar. Depois do contato, toque em Registrar novo desfecho.', WARM),
  'l17': ('Em Premiações conquistadas, mês a mês, você vê o que ganhou. E nos meses sem premiação, quanto da meta você atingiu.', WARM),
  'l18': ('Na Auditoria, você confere, pedido a pedido, tudo o que está sendo computado na sua comissão nos últimos noventa dias. É o lugar certo para tirar qualquer dúvida sobre comissão.', WARM),
  'l19': ('Ficou alguma dúvida? As mais comuns: venda cancelada não conta, e troca é descontada. A sua comissão, você confere na Auditoria, pedido a pedido. E o ranking usa só venda paga, sem os reembolsos.', WARM),
  'l13': ('Parabéns: você concluiu a trilha do vendedor! Se você é líder, o vídeo cinco é o seu. Bora vender!', HOT),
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
