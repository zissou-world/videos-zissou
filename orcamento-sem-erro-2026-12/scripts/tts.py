"""Narração do treinamento de orçamento por produto (roteiro v4) com a voz clonada (ElevenLabs, tempos por caractere). Falas exatas do roteiro ("Zissou" escrito Ziçu para a pronúncia). Uso: python3 scripts/tts.py [k1 k2 ...]"""
import json, base64, os, sys, urllib.request
VOICE = 'cJSKs33JAhtkV2YLS9Cd'
WARM = dict(stability=.6, similarity_boost=.74, style=.2, speed=.95, use_speaker_boost=True)
RISE = dict(stability=.52, similarity_boost=.72, style=.3, speed=.97, use_speaker_boost=True)
PEAK = dict(stability=.45, similarity_boost=.72, style=.42, speed=.93, use_speaker_boost=True)
LINES = {
  's1': ('Agora você pode fazer um orçamento com produtos que saem da loja e produtos que saem pelo CD. Primeiro, escolha o cliente e confira a loja no topo. A opção Loja usa essa unidade. Se ela estiver errada, corrija antes de continuar.', RISE),
  's2': ('Adicione os produtos e confira modelo, variação e quantidade. Eles começam pelo CD. Agora, pergunte ao cliente quais itens ele quer retirar e quais precisam de entrega. Você vai marcar a origem de cada um.', WARM),
  's3': ('Marque CD quando o produto sair do centro de distribuição. Marque Loja quando ele sair do estoque da loja indicada, seja para retirada ou entrega pela loja. Neste exemplo, o travesseiro sai da loja e o colchão vem do CD. Tudo fica no mesmo orçamento.', WARM),
  's4': ('Colchões e bases saem sempre pelo CD. A opção Loja fica bloqueada nesses itens. Mas isso não impede que o travesseiro saia da loja no mesmo orçamento. Nesta nova função, você não precisa fazer dois orçamentos só por causa das origens diferentes.', WARM),
  's5': ('O cliente quer duas unidades do mesmo produto, uma pela loja e outra pelo CD? Coloque quantidade dois. Se a linha estiver em Loja, clique em Separar 1 para o CD. Se estiver em CD, use Separar 1 para a loja. O sistema cria duas linhas. Confira uma unidade em cada origem. Não adicione uma terceira sem querer.', WARM),
  's6': ('No resumo à direita, confira o que sai pelo CD e o que sai da loja. Tudo pelo CD coloca todos os itens no CD. Tudo que pode pela loja leva os itens permitidos para a loja, mas mantém colchões e bases no CD. Use os atalhos com cuidado e revise cada linha.', WARM),
  's7': ('Se aparecer um aviso de estoque, confira a disponibilidade antes de prometer retirada imediata ou entrega rápida. O aviso não impede o pagamento. Você pode organizar uma transferência de outra unidade. Marcar Loja não significa que o produto já está separado ou disponível.', WARM),
  's8': ('O desconto de um produto é ajustado na própria linha. Se você separou duas unidades, revise o desconto de cada linha. O desconto geral fica no total. Você continua podendo ajustar Pix e cartão diretamente, com OK ou Enter. Para igualar o cartão ao Pix, use o botão e leia a confirmação. Confira a condição final antes de enviar.', WARM),
  's9': ('Antes de usar Salvar e enviar, confira tudo: cliente, loja, produto, quantidade, origem e valor. Explique que o cliente paga uma vez, mas recebe os produtos em saídas diferentes. Combine a retirada ou entrega de cada parte. Não prometa que tudo chega junto.', WARM),
  's10': ('Depois do pagamento, acompanhe a separação. No Shopify é um pedido, com a parte da loja processada e a parte do CD pendente. Na Olist, a loja fica com os itens dela e o CD com os demais. A nota da loja autorizada permite marcar Entregue. Confira Shopify processado, nota emitida e estoque baixado separadamente.', WARM),
  's11': ('Com o produto disponível na loja, vocês têm autonomia para solicitar Lalamuvi ou outro transporte habilitado pela Ziçu. Confirme endereço, disponibilidade e prazo antes de combinar com o cliente.', WARM),
  's12': ('E atenção: depois que o cliente pagar, separe os produtos na hora. Embale com cuidado e faça um cartão bonito, agradecendo a compra. Na entrega por Lalamuvi, coloque no cartão o nome do cliente e o endereço completo, porque muitas vezes o pedido fica na portaria. Se o cliente for retirar na loja, deixe tudo separado, para que outro vendedor não venda o mesmo item e falte estoque na hora da retirada.', RISE),
  's13': ('É simples: cada produto na origem certa, um orçamento e um pagamento. Confira as duas partes e acompanhe a conclusão.', PEAK),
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
