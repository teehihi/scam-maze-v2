/** Ambient call on the landlord's own handset and earbuds. Never starts a real
 * call, synthesizes dialogue, or takes over Alex's mission audio channel. */
const answer = 1.15, hangUp = 9.1;
const inactive = {
  active: false, phase: "none", pitch: 0, touch: 0, reach: 0, elapsed: 0, seconds: 0,
} as const;

function smooth(t: number, start: number, end: number) {
  const x = Math.min(1, Math.max(0, (t - start) / (end - start)));
  return x * x * (3 - 2 * x);
}

/** All cues use the same saved job clock as the two right-index contacts.
 * The left hand, phone socket, earbud sockets and seated pose remain authoritative. */
export function landlordCallPose(kind?: string, elapsed = 0, interrupted = false) {
  if (kind !== "call" || interrupted || !Number.isFinite(elapsed) || elapsed < 0) return inactive;
  const delta = elapsed - (elapsed < 5 ? answer : hangUp);
  const reach = smooth(delta, -.73, -.18) * (1 - smooth(delta, .20, .72));
  const touch = smooth(delta, -.135, -.03) * (1 - smooth(delta, .065, .175));
  const listening = smooth(elapsed, 1.5, 2.35) * (1 - smooth(elapsed, 7.92, 8.57));
  const acknowledgment = .031 * Math.exp(-((elapsed - 4.75) ** 2) / .065);
  return {
    active: true, elapsed, reach, touch,
    phase: elapsed < answer ? "incoming" : elapsed < hangUp ? "listening" : "ended",
    pitch: listening === 0 ? 0 : listening * (-.18 + acknowledgment),
    seconds: Math.max(0, Math.floor(Math.min(hangUp, elapsed) - answer)),
  } as const;
}

export type LandlordCallPose = ReturnType<typeof landlordCallPose>;

/** Paint over the feed inside its existing native OLED panel. All coordinates are
 * in 452×983 feed pixels. The right-hand button is derived from the true glass UV. */
export function drawLandlordCall(
  ctx: CanvasRenderingContext2D, call: LandlordCallPose, x: number, y: number,
) {
  if (!call.active) return;
  const incoming = call.phase === "incoming", ended = call.phase === "ended";
  ctx.save();
  const gradient = ctx.createLinearGradient(0, 0, 452, 983);
  gradient.addColorStop(0, "#254248");
  gradient.addColorStop(1, "#111c2d");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 452, 983);
  const text = (label:string, cx:number, cy:number, size:number, weight:number, color="#f4fffc") => {
    ctx.fillStyle = color;
    ctx.font = weight + " " + size + "px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, cx, cy);
  };
  const circle = (cx:number, cy:number, radius:number, color:string) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.fill();
  };
  // Re-use the exact island and home indicator bounds of the underlying feed.
  ctx.fillStyle = "#06080b";
  ctx.beginPath(); ctx.roundRect(165,14,122,34,17); ctx.fill();
  ctx.fillStyle = "#e6fbff";
  ctx.beginPath(); ctx.roundRect(147,963,158,5,2.5); ctx.fill();
  text(incoming ? "Cuộc gọi đến" : ended ? "Đã kết thúc" : "Đang nghe", 226, 153, 28, 500, "#bce1df");
  circle(226, 297, 84, "#567979");
  circle(226, 279, 25, "#e2edeb");
  ctx.fillStyle = "#e2edeb";
  ctx.beginPath(); ctx.arc(226,345,42,Math.PI, Math.PI * 2); ctx.fill();
  text(incoming ? "Di động" : "00:" + String(call.seconds).padStart(2, "0"), 226, 464, 43, 600);
  if (!ended) {
    const handset = (cx: number, accept: boolean, label: string) => {
      const radius = 53 - (cx === x ? call.touch * 5 : 0);
      circle(cx, y, radius, accept ? "#15965b" : "#c4423e");
      ctx.save();
      ctx.translate(cx, y);
      if (accept) ctx.rotate(-2.27);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.moveTo(-28, 5);
      ctx.bezierCurveTo(-28,-19,28,-19,28,5);
      ctx.lineTo(27,10); ctx.lineTo(15,10); ctx.lineTo(12,1);
      ctx.quadraticCurveTo(0,-4,-12,1);
      ctx.lineTo(-15,10); ctx.lineTo(-27,10);
      ctx.closePath(); ctx.fill(); ctx.restore();
      text(label,cx,y+91,21,550);
    };
    if (incoming) handset(452 - x, false, "Từ chối");
    handset(x, incoming, incoming ? "Nghe" : "Kết thúc");
    text("Âm thanh · AirPods Pro",226,838,20,500,"#c2d9dd");
  }
  ctx.restore();
}
