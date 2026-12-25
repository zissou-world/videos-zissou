import { Composition } from 'remotion';
import { Filme, FilmeMudo, D } from './Filme';
export const Root = () => (<>
  <Composition id="Filme" component={Filme} width={1080} height={1920} fps={30} durationInFrames={Math.round(D * 30)} />
  <Composition id="FilmeMudo" component={FilmeMudo} width={1080} height={1920} fps={30} durationInFrames={Math.round(D * 30)} />
</>);
