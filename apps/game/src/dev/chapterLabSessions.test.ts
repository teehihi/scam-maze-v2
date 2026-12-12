import { describe, expect, it } from "vitest";
import { labScenes, makeLabSession, type LabOptions } from "./chapterLabSessions";

const defaults: LabOptions = { scene:"00",light:"authored",meal:"empty",dish:"pork",paidDeposit:false };
const expected = {
  "00":"interview", "01":"invitation", "02":"fish", "03":"home", "04":"room", "05":"appointment", "06":"waiting",
  "07":"waiting", "08":"waiting", "09":"leavingMarket", "10":"backHome", "11":"deadline",
};
describe("the developer-only Chapter 1 scene fixtures", () => {
  it.each(labScenes)("starts %s on the intended authored beat", scene => {
    const session = makeLabSession({ ...defaults, scene });
    expect(session.restored?.state.story?.phase).toBe(expected[scene]);
    expect(session.restored?.state.status).toBe("playing");
    expect(session.sceneId).toBe(["04","11"].includes(scene) ? "apartment" : "street");
  });
  it("prepares real half-eaten portions without paying at the scene 06 entrance", () => {
    const session = makeLabSession({ ...defaults, scene:"06",meal:"half",dish:"braised" });
    expect(session.restored?.state.riceMeal?.order).toMatchObject({served:true,bites:3,paid:false,dish:"braised"});
  });
  it("shows the paid and unpaid referral scenes without conflating them", () => {
    const paid = makeLabSession({ ...defaults,scene:"11",paidDeposit:true }).restored!.state;
    const unpaid = makeLabSession({ ...defaults,scene:"11",paidDeposit:false }).restored!.state;
    expect(paid.resources.cash - unpaid.resources.cash).toBe(-2_000_000);
    expect(paid.device.items["msg.m03-tuan-referral"]).toBeDefined();
    expect(unpaid.device.items["msg.m03-tuan-referral"]).toBeDefined();
    expect(paid.persistent.safeHousing).toBe(false);
  });
});
