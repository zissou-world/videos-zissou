import { Composition } from 'remotion';
import { Novembro } from './Novembro';
import T from './timeline.json';
export const Root = () => (
  <Composition id="Novembro" component={Novembro} width={1920} height={1080} fps={T.fps} durationInFrames={Math.round((T.duration + T.intro) * T.fps)} />
);
