import { MathUtils, Vector3, type PerspectiveCamera } from "three";
import type { Apartment } from "./apartment";
import type { LaptopScreen } from "./screens";

/** Localized, read-only values from Alex's already compiled section 3.3. */
export interface DeadlineDraft {
  heading: string;
  paragraph: string;
  label: string;
  due: string;
  reducedMotion: boolean;
}

// No chapter actions: this is the short insert after Alex sends his reply.
// Times are absolute so a slow frame never produces a burst of stacked keys.
const strikes = [1.66, 1.81, 1.94, 2.23, 2.46, 2.58, 2.76, 3.26, 3.4, 3.68, 3.89, 4.01];
const ease = MathUtils.smoothstep;

export class DeadlineDesk {
  private seconds = 0;
  private key = 0;
  private readonly focus = new Vector3();
  private readonly bedPhone;
  private readonly room: Apartment;
  private readonly draft: DeadlineDraft;

  constructor(room: Apartment, draft: DeadlineDraft) {
    this.room = room;
    this.draft = draft;
    this.bedPhone = { pos: room.phone.position.clone(), rotation: room.phone.rotation.clone(), visible: room.phone.visible };
    room.laptop.updateWorldMatrix(true, false);
    room.phone.visible = true;
  }

  dispose() {
    const { phone } = this.room;
    phone.visible = this.bedPhone.visible;
    phone.position.copy(this.bedPhone.pos);
    phone.rotation.copy(this.bedPhone.rotation);
  }

  /** The insert cuts to the desk, never moving the player's saved position through the furniture. */
  advance(dt: number, camera: PerspectiveCamera): "key" | "space" | "end" | null {
    this.seconds += dt;
    if (this.seconds >= 4.95) return "end";
    const { laptop, phone } = this.room;
    const settle = this.draft.reducedMotion ? 1 : ease(this.seconds, 0, .52);
    const pan = this.draft.reducedMotion ? 1 : ease(this.seconds, .5, 1.62);
    // The clear patch to the right of the keyboard, behind the pen and above the note.
    laptop.localToWorld(phone.position.set(.242, .0045 + (1 - settle) * .052, -.068 + (1 - settle) * .05));
    phone.rotation.set((1 - settle) * .28, laptop.rotation.y - .09, 0);
    laptop.localToWorld(camera.position.set(.18 * (1 - pan), .264 + .057 * pan, .18 + .148 * pan));
    laptop.localToWorld(this.focus.set(.222 * (1 - pan), .018 + .073 * pan, -.069));
    camera.lookAt(this.focus);
    const fov = Math.max(43, MathUtils.radToDeg(2 * Math.atan(.47 / camera.aspect)));
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const last = this.key;
    while (this.key < strikes.length && this.seconds >= strikes[this.key]) this.key++;
    if (last === this.key) return null;
    return this.key === 4 || this.key === 8 ? "space" : "key";
  }

  /** Painted into the room's existing physical display only when it needs a redraw. */
  draw(screen: LaptopScreen, time: string) {
    const { ctx } = screen;
    const { heading, paragraph, label, due } = this.draft;
    ctx.save();
    ctx.fillStyle = "#bcc7d4"; ctx.fillRect(0, 0, 1280, 800);
    ctx.fillStyle = "#16395c"; ctx.fillRect(0, 0, 1280, 82);
    ctx.fillStyle = "#f3f8fd"; ctx.font = "bold 32px Arial, sans-serif";
    ctx.fillText(label, 56, 52);
    ctx.fillText(time, 1120, 52);
    ctx.fillStyle = "#fffdf9"; ctx.fillRect(84, 122, 1112, 678);
    ctx.fillStyle = "#122e4c"; ctx.font = "bold 43px Arial, sans-serif";
    ctx.fillText(heading, 146, 285, 978);
    ctx.fillStyle = "#162b40"; ctx.font = "500 38px Arial, sans-serif";
    let line = "", y = 358;
    for (const word of paragraph.split(" ")) {
      const next = line ? line + " " + word : word;
      if (ctx.measureText(next).width > 945) {
        ctx.fillText(line, 157, y); y += 52; line = word;
      } else line = next;
    }
    ctx.fillText(line, 157, y);
    ctx.fillStyle = "#28528d"; ctx.fillRect(157, y + 38, 4, 39);
    ctx.fillStyle = "#e1eaf4"; ctx.fillRect(84, 122, 1112, 90);
    ctx.fillStyle = "#16395c"; ctx.font = "bold 34px Arial, sans-serif";
    ctx.fillText(due, 146, 179, 1010);
    ctx.restore(); screen.tex.needsUpdate = true;
  }
}
