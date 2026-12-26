"""Falas e locução do filme de Ano Novo, versão para todo o time (ElevenLabs v3, português do Brasil, com tempos por caractere).
Uso: python3 scripts/tts.py [chave ...]"""
import json, base64, os, sys, urllib.request
NAR = 'GIuLCSVfgJaUuh7hYOY8'   # Lucas: locutor grave e calmo
LU = 'oi8rgjIfLgJRsQ6rbZh3'    # Amanda Kelly: doce e quente
CO = 'xWdpADtEio43ew1zGxUQ'    # Matheus Santos: amigável e calmo
AN = 'KHmfNHtEjHhLK9eER20w'    # Fernanda: natural e acolhedora
FI = 'y9CNRBALdlEecGD3RnmT'    # Carla, voz infantil; o tom sobe um pouco no mix
BIA = 'ULARcx5IOVrzfOc22U8k'   # Mariana Versace: quente, atendente do pós-venda
L = {
 # cena 1
 'd01': (CO, '[gently] E aí, como foi?'),
 'd02': (LU, '[tired, soft sigh] Hoje não fechou... [softly] Amanhã eu ligo pra ela.'),
 'd03': (CO, '[warmly] Bora? Te acompanho até lá fora.'),
 'n1':  (NAR, '[softly] Tem dia em que "de novo" sai baixinho. Quase só pra gente ouvir. [whispers] "Amanhã eu tento de novo."'),
 # cena 2
 'd04': (CO, '[warmly] Pode ligar. Eu atendo aqui.'),
 'd05': (LU, '[warm, a bit nervous] Oi, Ana. É a Lu, da Ziçu. Ontem você ficou em dúvida entre aqueles dois colchões. Ficou alguma coisa que eu posso te ajudar a decidir?'),
 'n2':  (NAR, 'A motivação dá o primeiro passo. A disciplina é cumprir aquele "amanhã eu te ligo"... mesmo quando o dia aperta.'),
 # cena 3
 'n3':  (NAR, 'A constância vai se construindo assim, de um dia pro outro. [softly] E, às vezes... ela volta pela porta da frente.'),
 'd06': (AN, '[smiling, warm] Oi, Lu. Voltei pra fechar com você.'),
 'd07': (CO, '[hopeful, whispering] Fechou?'),
 'd08': (LU, '[excited, laughing] Fechei! [laughs]'),
 # cena 3b · a corrente: ninguém fecha sozinho
 'nc1': (NAR, '[softly] Só que nenhum "fechei" é de uma pessoa só.'),
 'nc2': (NAR, 'Por trás de cada venda, tem um time inteiro. Gente que planeja, confere, separa, responde... e cuida. Gente que o cliente nem sempre vê, mas sente.'),
 # cena 4
 'd09': (LU, '[emotional, smiling] Filho... lembra daquela praia que você desenhou?'),
 'd10': (FI, '[excited, hopeful] A gente vai mesmo?'),
 'd11': (LU, '[tearful, smiling] Vai. Pode começar a contar os dias.'),
 'd12': (FI, '[shouting with joy] A gente vai viajar!'),
 # cena 4b · a promessa entregue
 'd15': (BIA, '[warm, smiling] Oi, Ana! Aqui é a Bia, do pós-venda da Ziçu. O colchão chegou direitinho?'),
 'd16': (AN, 'Chegou! Faz anos que eu não durmo tão bem!'),
 'nc3': (NAR, 'Cada um de nós tem o seu "amanhã eu te ligo". E é assim, de promessa cumprida em promessa cumprida, que a gente vira um time.'),
 # cena 5
 'n4':  (NAR, 'Pra dois mil e vinte e sete, a gente deseja muitas conquistas a cada um de vocês. E muitos dias em que a melhor parte do trabalho... seja ligar pra casa e contar o que, enfim, vai dar pra fazer.'),
 'n5':  (NAR, 'Que vocês tenham saúde pra viver esses momentos, paz pra deitar a cabeça no travesseiro... e prosperidade pra realizar os sonhos que ainda estão no papel.'),
 # cena 6
 'n6':  (NAR, 'Dois mil e vinte e seis foi um ano muito especial. E foi assim por causa de cada um de vocês. De quem vende, de quem entrega, de quem cuida... de quem faz acontecer.'),
 'd13': (CO, '[smiling] Vamos de novo?'),
 'd14': (LU, '[smiling, confident] Vamos.'),
 'n7':  (NAR, '[with emotion] Em dois mil e vinte e sete, a gente vai quebrar todos os recordes. E fazer história. [softly] Juntos.'),
 'n8':  (NAR, '[warmly] Feliz Ano Novo. Com carinho, Ziçu.'),
 # versão 2: o filho, no abraço do Réveillon, responde ao "A gente vai mesmo?"
 'd17': (FI, '[whispering, moved] A gente veio mesmo, mãe.'),
}
# no eleven_v3 algumas falas puxaram para o sotaque de Portugal; estas usam o modelo multilíngue, que mantém o sotaque brasileiro da voz
MODEL = {'d16': 'eleven_multilingual_v2'}
only = sys.argv[1:] or list(L)
os.makedirs('audio/vo', exist_ok=True)
for k in only:
    v, text = L[k]
    st = .5 if v == NAR else .4
    m = MODEL.get(k, 'eleven_v3'); vs = {'stability': st, 'similarity_boost': .8} if m == 'eleven_v3' else {'stability': .45, 'similarity_boost': .9, 'style': .35, 'use_speaker_boost': True, 'speed': .8}
    body = json.dumps({'text': text, 'model_id': m, 'voice_settings': vs}).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{v}/with-timestamps?output_format=mp3_44100_192', data=body,
                                 headers={'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected'), 'Content-Type': 'application/json'})
    d = json.load(urllib.request.urlopen(req, timeout=180))
    open(f'audio/vo/{k}.mp3', 'wb').write(base64.b64decode(d['audio_base64']))
    json.dump({'text': text, **d['alignment']}, open(f'audio/vo/{k}.json', 'w'), ensure_ascii=False)
    print(k, round(d['alignment']['character_end_times_seconds'][-1], 2))
