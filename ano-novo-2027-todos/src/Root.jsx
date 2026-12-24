import { Composition } from 'remotion';
import { Filme, FilmeMudo, D } from './Filme';
export const Root = () => (<>
  <Composition id="Filme" component={Filme} width={1920} height={1080} fps={30} durationInFrames={Math.round(D * 30)} />
  <Composition id="FilmeMudo" component={FilmeMudo} width={1920} height={1080} fps={30} durationInFrames={Math.round(D * 30)} />
</>);
