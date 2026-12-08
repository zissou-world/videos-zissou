import { Composition } from 'remotion';
import { Filme, FilmeMudo } from './Filme';
import F from './film.json';
export const Root = () => (<>
  <Composition id="Filme" component={Filme} width={1920} height={1080} fps={F.fps} durationInFrames={Math.round(F.duration * F.fps)} />
  <Composition id="FilmeMudo" component={FilmeMudo} width={1920} height={1080} fps={F.fps} durationInFrames={Math.round(F.duration * F.fps)} />
</>);
