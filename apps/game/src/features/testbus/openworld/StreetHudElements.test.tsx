import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { STREET_ACTION, StreetActionPrompt } from "./StreetHudElements";

it("gives the rice shortcut the same keycap and label as normal street prompts, while allowing taps", () => {
  const open = vi.fn();
  render(<>
    <StreetActionPrompt prompt="[E] Nói chuyện với Cô Ba · Nhân vật phỏng vấn Q.5" />
    <StreetActionPrompt prompt="[E] Xem thực đơn · Quán cơm" onActivate={open} />
  </>);
  const prompts = screen.getAllByTestId("street-action-prompt");
  expect(prompts.map(prompt => prompt.querySelector("kbd")?.className))
    .toEqual([STREET_ACTION.keycap, STREET_ACTION.keycap]);
  expect(prompts[0].querySelector("button")).toBeNull();
  expect(screen.getByText("Xem thực đơn").className).toBe(STREET_ACTION.label);
  fireEvent.click(screen.getByRole("button", { name: "Xem thực đơn · Quán cơm" }));
  expect(open).toHaveBeenCalledOnce();
});
