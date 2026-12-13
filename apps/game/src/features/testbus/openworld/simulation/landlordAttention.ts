import { MathUtils } from "three";

/** Keep the desk routine and narrative ownership separate. An approach
 * gets one acknowledgement; active conversation owns the gaze until release. */
export function createLandlordAttention() {
  let nearby = false;
  let talking = false;
  let linger = 0;
  let gaze = 0;
  let voiceGesture = 0;
  return (dt: number, distance: number, ahead: number, seesPlayer: boolean, speaking: boolean, engaged: boolean) => {
    const near = seesPlayer && ahead > (nearby ? -.07 : .20)
      && distance < (nearby ? 2.75 : 2.30);
    if (near && !nearby) linger = 1.35;
    const conversation = speaking || engaged;
    if (talking && !conversation) linger = .70;
    if (!near && !conversation) linger = Math.min(linger, .24);
    nearby = near;
    talking = conversation;
    linger = Math.max(0, linger - dt);
    const attending = conversation || linger > 0;
    gaze = MathUtils.damp(gaze, attending ? 1 : 0, attending ? 5.3 : 2.8, dt);
    voiceGesture = MathUtils.damp(voiceGesture, speaking ? 1 : 0, 8, dt);
    return { gaze, speech: voiceGesture, attending };
  };
}
