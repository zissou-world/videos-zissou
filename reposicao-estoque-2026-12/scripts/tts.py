"""Narração do treinamento de reposição de estoque para líderes (roteiro v2) com a voz clonada (ElevenLabs, tempos por caractere). Uso: python3 scripts/tts.py [k1 k2 ...]"""
import json, base64, os, sys, urllib.request
VOICE = 'cJSKs33JAhtkV2YLS9Cd'
WARM = dict(stability=.6, similarity_boost=.74, style=.2, speed=.95, use_speaker_boost=True)
RISE = dict(stability=.52, similarity_boost=.72, style=.3, speed=.97, use_speaker_boost=True)
PEAK = dict(stability=.45, similarity_boost=.72, style=.42, speed=.93, use_speaker_boost=True)
LINES = {
  'r1': ('Oi, líder. Neste vídeo você vai aprender a pedir reposição de estoque para a sua loja, acompanhar o pedido e confirmar quando a mercadoria chegar. Tudo fica no Painel do Líder, no botão Reposição.', RISE),
  'r2': ('Esta é a tela de Reposição. Em cima, você vê a data do próximo abastecimento da loja e até que horas pode pedir. Os quatro quadros mostram em que etapa estão os seus pedidos. Para pedir produtos, toque em Nova solicitação.', WARM),
  'r3': ('Digite o nome do produto, o SKU ou o código de barras. A lista mostra quantas unidades a loja tem hoje, para você pedir só o que precisa. Achou o produto? Toque em Adicionar. Repita para cada produto que quiser incluir no mesmo pedido.', WARM),
  'r4': ('Agora informe quantas unidades precisa de cada produto. Se quiser explicar algo sobre um item, use Adicionar observação. Depois, escolha a prioridade. Use Urgente só quando for urgente de verdade, porque o sistema pede que você escreva o motivo.', WARM),
  'r5': ('Confira o resumo no rodapé e toque em Enviar solicitação. Pronto. O pedido recebe um número e a equipe de reposição é avisada na hora, no painel e por e-mail. Você não precisa mandar mensagem para ninguém.', WARM),
  'r6': ('O pedido aparece na lista com a situação atual. Ele passa por análise, preparação e envio. Toque no pedido para ver quanto foi aprovado, quanto já foi enviado e o histórico completo. A aprovação pode ser parcial, e nesse caso o motivo aparece escrito.', WARM),
  'r7': ('Quando a equipe envia a mercadoria, aparece este aviso no topo da tela: Chegou? Confirme o recebimento. Assim que a entrega chegar na loja, toque em Confirmar.', WARM),
  'r8': ('Confira produto por produto, com a mercadoria na mão. Em Chegaram em ordem, deixe a quantidade que chegou em perfeito estado. Se está tudo certo, é só confirmar. Se a entrega não chegou, ligue a chave A entrega não chegou.', WARM),
  'r9': ('Se faltou unidade, veio produto avariado ou veio o produto errado, diminua a quantidade que chegou em ordem. O sistema pergunta o que houve. Escolha a opção, descreva em poucas palavras e adicione fotos. Depois, toque em Confirmar com divergência. A equipe de reposição recebe o aviso e resolve com você.', WARM),
  'r10': ('Para ganhar tempo, use Sugestões de reposição. O sistema olha o estoque da loja, as vendas e o que já está a caminho, e sugere quanto pedir de cada produto. Você aceita, ajusta ou deixa de fora. Depois, toque em Revisar e solicitar, confira e envie.', RISE),
  'r11': ('Recapitulando: peça pelo Painel do Líder, envie, acompanhe pela lista e confirme quando a mercadoria chegar. Sempre confira antes de confirmar e registre qualquer problema com foto. Assim, a loja não fica sem produto e todo mundo sabe onde está cada pedido. Bom trabalho e boas vendas!', PEAK),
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
