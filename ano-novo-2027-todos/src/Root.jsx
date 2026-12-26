import { Composition } from 'remotion';
import { Filme, FilmeMudo, D, FPS } from './Filme';
export const Root = () => (<>
  <Composition id="Filme" component={Filme} width={1920} height={1080} fps={FPS} durationInFrames={Math.round(D * FPS)} />
  <Composition id="FilmeMudo" component={FilmeMudo} width={1920} height={1080} fps={FPS} durationInFrames={Math.round(D * FPS)} />
</>);
