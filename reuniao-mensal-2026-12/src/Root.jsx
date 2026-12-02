import { Composition } from 'remotion';
import { Reuniao } from './Reuniao';
import F from './film.json';
export const Root = () => (
  <Composition id="Reuniao" component={Reuniao} width={1920} height={1080} fps={F.fps} durationInFrames={Math.round(F.duration * F.fps)} />
);
