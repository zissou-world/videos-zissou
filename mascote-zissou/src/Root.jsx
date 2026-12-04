import { Composition } from 'remotion';
import { Mascote, DURATION } from './Mascote';
export const Root = () => (<>
  <Composition id="Mascote" component={Mascote} width={1920} height={1080} fps={30} durationInFrames={Math.round(DURATION * 30)} defaultProps={{ audio: true }} />
  <Composition id="MascoteMudo" component={Mascote} width={1920} height={1080} fps={30} durationInFrames={Math.round(DURATION * 30)} defaultProps={{ audio: false }} />
</>);
