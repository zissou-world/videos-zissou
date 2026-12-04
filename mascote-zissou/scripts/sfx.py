"""Efeitos sonoros (ElevenLabs sound generation). Uso: python3 scripts/sfx.py"""
import json, os, urllib.request, concurrent.futures as cf
key = os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected')
FX = {
  'fall': ('cartoon descending whistle whoosh, quick fall, playful animation', 0.7),
  'squish': ('soft rubbery squish landing, cute vinyl toy bounce, animation foley', 0.5),
  'boing': ('cute soft cartoon boing jump, gentle, premium animation', 0.6),
  'twinkle': ('tiny magical twinkle sparkle, wink sound, delicate glockenspiel', 0.7),
  'sparkle': ('happy sparkly chime cascade, joyful glockenspiel and celesta, short', 1.4),
  'slide_up': ('surprised cartoon slide whistle rising quickly, cute', 0.7),
  'bubble': ('single soft bubble pop, cute, gentle', 0.5),
  'ding': ('bright idea ding, light bulb moment, clean bell', 1.0),
  'swish': ('quick soft hand swish, cartoon gesture whoosh', 0.5),
  'shine': ('short gleam shine sparkle, confident ting', 0.8),
  'heart': ('cute soft heartbeat with warm magical shimmer, love', 2.6),
  'sad': ('gentle sad descending marimba notes, worried, cute, soft', 1.6),
  'sleepy': ('sleepy soft descending harp glissando, dreamy lullaby', 1.6),
  'snore': ('tiny cute cartoon snore, soft, gentle whistle exhale', 1.4),
  'spin': ('fast whooshing spin, playful cartoon twirl', 0.9),
  'confetti': ('confetti popper burst with paper flutter, celebration', 1.6),
}
os.makedirs('audio/sfx', exist_ok=True)
def go(item):
    k, (txt, d) = item
    req = urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_192',
        data=json.dumps({'text': txt, 'duration_seconds': d, 'prompt_influence': .6}).encode(),
        headers={'xi-api-key': key, 'Content-Type': 'application/json'})
    open(f'audio/sfx/{k}.mp3', 'wb').write(urllib.request.urlopen(req, timeout=180).read()); return k
with cf.ThreadPoolExecutor(4) as ex:
    for k in ex.map(go, FX.items()): print(k)
