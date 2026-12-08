import { Composition } from 'remotion';
import { Mascote, DURATION, Fala, FALA_DUR, LittleBlue, LB_DUR, Sirene, SI_DUR, Recado, RC_DUR, Dezembro, DZ_DUR, EmMovimento, FIT_DUR, Movimento, MV_DUR, NossoPadrao, NP_DUR, LBNatal, NATAL_DUR } from './Mascote';
export const Root = () => (<>
  <Composition id="Mascote" component={Mascote} width={1920} height={1080} fps={30} durationInFrames={Math.round(DURATION * 30)} defaultProps={{ audio: true }} />
  <Composition id="MascoteMudo" component={Mascote} width={1920} height={1080} fps={30} durationInFrames={Math.round(DURATION * 30)} defaultProps={{ audio: false }} />
  <Composition id="Fala" component={Fala} width={1920} height={1080} fps={30} durationInFrames={Math.round(FALA_DUR * 30)} defaultProps={{ audio: true }} />
  <Composition id="BrancoCreme" component={Mascote} width={1920} height={1080} fps={30} durationInFrames={Math.round(DURATION * 30)} defaultProps={{ audio: false, skin: 'white', bg: 'cream' }} />
  <Composition id="BrancoCoral" component={Mascote} width={1920} height={1080} fps={30} durationInFrames={Math.round(DURATION * 30)} defaultProps={{ audio: false, skin: 'white', bg: 'coral' }} />
  <Composition id="BrancoNavy" component={Mascote} width={1920} height={1080} fps={30} durationInFrames={Math.round(DURATION * 30)} defaultProps={{ audio: false, skin: 'white', bg: 'navy' }} />
  <Composition id="CoralNavy" component={Mascote} width={1920} height={1080} fps={30} durationInFrames={Math.round(DURATION * 30)} defaultProps={{ audio: false, skin: 'coral', bg: 'navy' }} />
  <Composition id="FalaBranco" component={Fala} width={1920} height={1080} fps={30} durationInFrames={Math.round(FALA_DUR * 30)} defaultProps={{ audio: true, skin: 'white', bg: 'coral' }} />
  <Composition id="Pixar" component={Mascote} width={1920} height={1080} fps={30} durationInFrames={Math.round(DURATION * 30)} defaultProps={{ audio: false, skin: 'porcelana', bg: 'noite' }} />
  <Composition id="FalaPixar" component={Fala} width={1920} height={1080} fps={30} durationInFrames={Math.round(FALA_DUR * 30)} defaultProps={{ audio: true, skin: 'porcelana', bg: 'noite' }} />
  <Composition id="LittleBlue" component={LittleBlue} width={1920} height={1080} fps={30} durationInFrames={Math.round(LB_DUR * 30)} defaultProps={{ audio: true }} />
  <Composition id="LittleBlueMudo" component={LittleBlue} width={1920} height={1080} fps={30} durationInFrames={Math.round(LB_DUR * 30)} defaultProps={{ audio: false }} />
  <Composition id="PixarAlpha" component={Mascote} width={1920} height={1080} fps={30} durationInFrames={Math.round(DURATION * 30)} defaultProps={{ audio: false, skin: 'porcelana', bg: 'noite', alpha: true }} />
  <Composition id="LittleBlueAlpha" component={LittleBlue} width={1920} height={1080} fps={30} durationInFrames={Math.round(LB_DUR * 30)} defaultProps={{ audio: false, alpha: true }} />
  <Composition id="Sirene" component={Sirene} width={1920} height={1080} fps={30} durationInFrames={Math.round(SI_DUR * 30)} defaultProps={{ audio: true }} />
  <Composition id="Dezembro" component={Dezembro} width={1920} height={1080} fps={30} durationInFrames={Math.round(DZ_DUR * 30)} defaultProps={{ audio: true }} />
  <Composition id="DezembroMudo" component={Dezembro} width={1920} height={1080} fps={30} durationInFrames={Math.round(DZ_DUR * 30)} defaultProps={{ audio: false }} />
  <Composition id="RecadoConceito" component={Recado} width={1920} height={1080} fps={30} durationInFrames={Math.round(RC_DUR * 30)} />
  <Composition id="SireneMudo" component={Sirene} width={1920} height={1080} fps={30} durationInFrames={Math.round(SI_DUR * 30)} defaultProps={{ audio: false }} />
  <Composition id="EmMovimentoConceito" component={EmMovimento} width={1920} height={1080} fps={30} durationInFrames={Math.round(FIT_DUR * 30)} />
  <Composition id="Movimento" component={Movimento} width={1920} height={1080} fps={30} durationInFrames={Math.round(MV_DUR * 30)} defaultProps={{ audio: true }} />
  <Composition id="NossoPadrao" component={NossoPadrao} width={1920} height={1080} fps={30} durationInFrames={Math.round(NP_DUR * 30)} />
  <Composition id="MovimentoMudo" component={Movimento} width={1920} height={1080} fps={30} durationInFrames={Math.round(MV_DUR * 30)} defaultProps={{ audio: false }} />
  <Composition id="LBNatal" component={LBNatal} width={1920} height={1080} fps={30} durationInFrames={Math.round(NATAL_DUR * 30)} defaultProps={{ alpha: false }} />
  <Composition id="LBNatalAlpha" component={LBNatal} width={1920} height={1080} fps={30} durationInFrames={Math.round(NATAL_DUR * 30)} defaultProps={{ alpha: true }} />
</>);
