import { Composition } from 'remotion';
import { Episodio } from './Episodio';
import E from './ep.json';
export const Root = () => (
  <Composition id="Episodio" component={Episodio} width={1920} height={1080} fps={E.fps} durationInFrames={Math.round(E.duration * E.fps)} />
);
