# Entrega futura · qual data preencher (38 s, 16:9)

**Ferramentas:** Remotion + @remotion/three (ícone Zissou, calendário, telefone e caminhão em 3D), voz clonada do Marcio, trilha original (ElevenLabs) e legendas na tela.
**Visual:** fundo claro, azul Zissou como cor principal, detalhes em coral, textos grandes e poucas palavras por tela.
**Som:** trilha cerca de 18 dB abaixo da voz em cada fala. Loudness final de −14 LUFS.

| Tempo | Cena | Tela | Locução |
|---|---|---|---|
| 0:00 | Abertura | O ícone Zissou 3D entra girando, vai para a direita e o calendário 3D aparece. "TIME, ATENÇÃO!" / "Entrega futura: qual data preencher?" | "Time, atenção ao registrar uma entrega futura! A data que você preenche tem uma função muito importante." |
| 0:07 | Orientação | "Data registrada = contato do pós-venda". O calendário 3D se liga ao telefone 3D, que toca. O caminhão 3D aparece com um ✕ e o selo "Não é a data em que o pedido chega". | "Esse campo indica quando o pós-venda deve entrar em contato com o cliente, para dar continuidade à entrega. Não é a data em que o pedido vai chegar." |
| 0:15 | Regra prática | "Contato: 7 a 10 dias antes". Linha do tempo com "cliente deseja receber" e a janela coral "contato do pós-venda". | "Por isso, registre uma data de contato entre sete e dez dias antes de quando o cliente deseja receber." |
| 0:21 | Exemplo | Os dois blocos ficam juntos na tela: "Deseja receber: dia 20" (com o caminhão) → "Registrar contato: dia 10 a 13" (com o telefone). Embaixo, os dias de dezembro, com o 20 em azul e do 10 ao 13 em coral. Selo: "O pós-venda alinha os próximos passos e confirma o prazo". | "Por exemplo: se o cliente deseja receber no dia vinte, registre o contato entre os dias dez e treze. Assim, o pós-venda pode alinhar os próximos passos e confirmar o prazo." |
| 0:32 | Encerramento | Ícone Zissou 3D. "Data certa no registro. Time alinhado. Cliente bem atendido." e o selo "Confira a data antes de salvar". | "Data certa no registro, time alinhado e cliente bem atendido. Contamos com vocês!" |

## Gerar
`python3 scripts/tts.py` → `python3 scripts/music.py audio/music.mp3 5` → `python3 scripts/mix.py && cp audio/mix.wav public/mix.wav` → `npx remotion render EntregaFutura out/entrega_futura.mp4`.
