"""Separa a tomada final ("Feliz Natal ... Com carinho, Ziçu.") em n8 e n9. A frase curta sozinha a voz não pronunciava bem."""
import json, subprocess
d = json.load(open('audio/vo/n8_full.json')); tx = d['text']; i = tx.index('Com carinho')
st, en = d['character_start_times_seconds'], d['character_end_times_seconds']
cut = (en[tx.index('famílias!') + 8] + st[i]) / 2
def part(name, a, b, s0):
    sub = {'text': tx[a:b].strip(' .'), 'characters': d['characters'][a:b], 'character_start_times_seconds': [x - s0 for x in st[a:b]], 'character_end_times_seconds': [x - s0 for x in en[a:b]]}
    k = 0
    while sub['text'] and not tx[a + k].strip(): k += 1
    json.dump({**sub, 'text': tx[a:b]}, open(f'audio/vo/{name}.json', 'w'), ensure_ascii=False)
part('n8', 0, tx.index('famílias!') + 9, 0); part('n9', i, len(tx), cut)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'audio/vo/n8_full.mp3', '-t', f'{cut:.3f}', '-af', 'afade=t=out:st=%.3f:d=0.08' % (cut - .08), '-b:a', '192k', 'audio/vo/n8.mp3'], check=True)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', f'{cut:.3f}', '-i', 'audio/vo/n8_full.mp3', '-af', 'afade=t=in:d=0.03', '-b:a', '192k', 'audio/vo/n9.mp3'], check=True)
print('corte', round(cut, 2))
