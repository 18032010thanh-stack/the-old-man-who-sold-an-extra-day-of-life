import {Composition} from 'remotion';
import {Film} from './episode/Film';
import timeline from './episode/timeline-estimated.json';

export const Root = () => (<>
  <Composition id="OldMan" component={Film} durationInFrames={timeline.frameCount} fps={timeline.fps} width={1080} height={1920} />
  <Composition id="OldManPreview" component={Film} durationInFrames={timeline.frameCount} fps={timeline.fps} width={540} height={960} />
</>);
