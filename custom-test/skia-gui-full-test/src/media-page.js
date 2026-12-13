import { AudioPlayer, VideoPlayer } from "@jayess/gui/media";
import { Hint, Panel } from "./layout.js";

export function MediaPage({ players, theme }) {
  const { video, audio, videoError, audioError } = players;
  return <group>
    <Panel x={16} w={624} h={538} title="Native video">
      {video === null ? <Hint x={16} y={50} w={592}>{videoError}</Hint>
        : <VideoPlayer id="qa-video" player={video} frameSource="videoFrame" x={16} y={50} w={592} h={333} theme={theme}/>}
    </Panel>
    <Panel x={654} w={354} h={234} title="Native audio">
      {audio === null ? <Hint x={16} y={50} w={322}>{audioError}</Hint> : <group>
        <AudioPlayer id="qa-audio" player={audio} x={16} y={50} w={322} theme={theme}/>
        <Hint x={16} y={195} w={322} h={22}>Play the bundled test tone.</Hint>
      </group>}
    </Panel>
  </group>;
}
