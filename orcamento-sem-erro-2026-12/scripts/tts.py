"""Narração do Orçamento sem erro com a voz clonada (ElevenLabs, tempos por caractere). Falas exatas do roteiro ("Zissou" escrito Ziçu para a pronúncia). Uso: python3 scripts/tts.py [k1 k2 ...]"""
import json, base64, os, sys, urllib.request
VOICE = 'cJSKs33JAhtkV2YLS9Cd'
WARM = dict(stability=.6, similarity_boost=.74, style=.2, speed=.95, use_speaker_boost=True)
RISE = dict(stability=.52, similarity_boost=.72, style=.3, speed=.97, use_speaker_boost=True)
PEAK = dict(stability=.45, similarity_boost=.72, style=.42, speed=.93, use_speaker_boost=True)
LINES = {
  's1': ('Vamos lançar o orçamento sem confusão. Primeiro, abra Novo Orçamento e escolha o atendimento certo. Confira o nome do cliente e a loja antes de continuar.', RISE),
  's2': ('Confira de onde sai o produto. Marque Envio pelo CD quando ele sair do centro de distribuição. Colchões e bases seguem por essa opção. Com esses itens, o sistema bloqueia a saída pela loja.', WARM),
  's3': ('Se o produto vai sair da loja, escolha Retirada na Loja ou Envio pela Loja. Use essa opção tanto quando o cliente vier buscar quanto quando a loja fizer a entrega. Confira a loja de saída: precisa ser a unidade que vai entregar o produto.', WARM),
  's4': ('Agora, adicione os produtos. Confira o modelo, a variação, a quantidade e o preço. A escolha da origem precisa combinar com os itens deste orçamento.', WARM),
  's5': ('Com colchão ou base, o sistema bloqueia Retirada na Loja ou Envio pela Loja. Se outros produtos vão sair da loja, faça dois orçamentos. No primeiro, coloque o colchão ou a base e escolha Envio pelo CD. No segundo, coloque os produtos que sairão da loja. Explique para o cliente que são dois orçamentos, com dois links de pagamento e entregas combinadas separadamente.', WARM),
  's6': ('Se aparecer um aviso de estoque, pare e confira a disponibilidade. O aviso não impede o pagamento. Você pode organizar uma transferência de outra unidade, mas não prometa entrega rápida antes de confirmar que o produto estará disponível. Isso não muda a regra de colchões e bases pelo CD.', WARM),
  's7': ('Com o produto disponível na loja, vocês têm autonomia para solicitar Lalamuvi ou outro aplicativo de transportes habilitado pela Ziçu. Confirme o endereço, combine a entrega com o cliente, escolha um transporte adequado e acompanhe o recebimento. O cliente pode receber mais rápido e a Ziçu pode reduzir etapas logísticas e custos. Só prometa o horário depois de conferir a disponibilidade do transporte.', WARM),
  's8': ('Antes de enviar, confira cliente, loja de saída, produtos, quantidades, valores e condição de entrega. Depois, use Salvar e enviar. Se você fez dois orçamentos, explique que são dois links e confira o pagamento dos dois. Após o pagamento da saída pela loja, acompanhe Shopify processado, nota emitida e estoque baixado. Nota emitida não significa estoque conferido.', WARM),
  's9': ('É simples: escolha a origem certa, separe os orçamentos quando necessário e combine a entrega com clareza. Produto da loja, loja certa. Colchão e base, CD. Assim, o cliente entende a compra e a operação segue organizada.', PEAK),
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
