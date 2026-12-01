import { Composition } from 'remotion';
import { EntregaFutura } from './EntregaFutura';
import T from './timeline.json';
export const Root = () => (
  <Composition id="EntregaFutura" component={EntregaFutura} width={1920} height={1080} fps={T.fps} durationInFrames={Math.round(T.duration * T.fps)} />
);
