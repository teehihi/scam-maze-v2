import type { BusTicketView } from "./busTicketVisit";

export const BUS_CONDUCTOR_KEY = "street-bus-conductor:";

export const BUS_CONDUCTOR_LINES = {
  offer: {
    clip: "ask", vi: "Em ơi, cho chị xin tiền vé nha. Bảy ngàn.",
    en: "Could I get your fare, please? Seven thousand dong.", seconds: 2.4,
  },
  paid: {
    clip: "paid", vi: "Rồi, chị gửi vé nè. Cảm ơn em nha.",
    en: "Here's your ticket. Thank you.", seconds: 2.4,
  },
  insufficient: {
    clip: "short", vi: "Em coi lại giùm chị nha, vé bảy ngàn lận.",
    en: "Could you check again? The fare is seven thousand dong.", seconds: 2.55,
  },
} as const;

const clips = import.meta.glob("../voice/assets/bus06/*/*.mp3", {
  eager: true, query: "?url", import: "default",
}) as Record<string, string>;

export function busConductorClip(view: BusTicketView, locale: "vi" | "en") {
  return clips[`../voice/assets/bus06/${locale}/conductor.${BUS_CONDUCTOR_LINES[view].clip}.mp3`] ?? null;
}

const smooth = (n: number) => {
  const t = Math.max(0, Math.min(n, 1));
  return t * t * (3 - 2 * t);
};

/** Keep payment and dialogue authoritative; these cues animate props only. */
export function conductorHandoff(seconds: number) {
  const collect = smooth(seconds / .22) * (1 - smooth((seconds - .31) / .24));
  const draw = smooth((seconds - .39) / .20) * (1 - smooth((seconds - .76) / .22));
  const drawn = smooth((seconds - .57) / .22);
  const present = smooth((seconds - .77) / .27) * (1 - smooth((seconds - 1.58) / .32));
  const pickup = smooth((seconds - 1.44) / .20);
  return { collect, draw, drawn, present, pickup, ticket: seconds >= .34 && seconds < 1.87 };
}

/** Low-cost viseme approximation; use the clip playback clock when a real voice is playing. */
export function conductorVisemes(view: BusTicketView, seconds: number, length: number = BUS_CONDUCTOR_LINES[view].seconds) {
  const t = seconds / Math.max(.1, length);
  if (t <= 0 || t >= 1) return [0, 0, 0] as const;
  const syllables = view === "paid" ? 9 : 10;
  const phase = t * syllables;
  const n = Math.floor(phase);
  const strength = (n === 5 ? .28 : .75) * Math.pow(Math.sin(Math.PI * (phase - n)), 1.25)
    * smooth(t * 20) * smooth((1 - t) * 18);
  const shape = n % 4;
  return [strength * (shape === 0 ? .49 : .79), shape === 1 ? strength * .47 : 0,
    shape === 3 ? strength * .43 : 0] as const;
}
