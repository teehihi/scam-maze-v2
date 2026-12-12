// @vitest-environment node
import { expect, it } from "vitest";
import { landlordRoutine } from "./landlordRoutine";

it("rests briefly from the phone to raise and lower the cigarette, without interrupting dialogue", () => {
  expect(landlordRoutine(0, 0).cigarette).toBe(0);
  expect(landlordRoutine(0, 0).tap).toBeGreaterThan(0);
  expect(landlordRoutine(25.5, 0)).toMatchObject({ smoking: 1, cigarette: 1, tap: 0 });
  expect(landlordRoutine(28, 0).smoking).toBeLessThan(1);
  expect(landlordRoutine(32, 0).cigarette).toBe(0);
  expect(landlordRoutine(25.5, 1)).toMatchObject({ smoking: 0, cigarette: 0, tap: 0 });
  expect(landlordRoutine(23, 0).phone).toBe(1);
  expect(landlordRoutine(23.8, 0).phone).toBeLessThan(1);
  expect(landlordRoutine(24.04, 0).phone).toBe(0);
  expect(landlordRoutine(28.6, 0).phone).toBe(0);
  expect(landlordRoutine(30, 0).phone).toBe(1);
  expect(landlordRoutine(25.5 + 52, 0)).toEqual(landlordRoutine(25.5, 0));
});

it("adds an occasional short scroll without competing with smoking or dialogue", () => {
  expect(landlordRoutine(6.1, 0).scroll).toBe(0);
  expect(landlordRoutine(6.64, 0).scroll).toBeGreaterThan(.99);
  expect(landlordRoutine(7.25, 0).scroll).toBe(0);
  expect(landlordRoutine(25.5, 0).scroll).toBe(0);
  expect(landlordRoutine(6.64, 1).scroll).toBe(0);
});
