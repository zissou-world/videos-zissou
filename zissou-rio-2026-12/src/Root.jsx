import { Composition } from 'remotion';
import { Marca, MARCA_DUR } from './Marca';
import { Filme, FilmeMudo, DUR } from './Filme';
export const Root = () => (<>
  <Composition id="Filme" component={Filme} width={1920} height={1080} fps={30} durationInFrames={Math.round(DUR * 30)} />
  <Composition id="FilmeMudo" component={FilmeMudo} width={1920} height={1080} fps={30} durationInFrames={Math.round(DUR * 30)} />
  <Composition id="Marca" component={Marca} width={1920} height={1080} fps={30} durationInFrames={Math.round(MARCA_DUR * 30)} />
</>);
