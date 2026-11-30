import { Composition } from 'remotion';
import { MilPedidos } from './MilPedidos';
import T from './timeline.json';
export const Root = () => (
  <Composition id="MilPedidos" component={MilPedidos} width={1920} height={1080} fps={T.fps} durationInFrames={Math.round(T.duration * T.fps)} />
);
