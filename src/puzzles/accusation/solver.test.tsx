// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fixtureContent, worldOf } from "./fixture";
import type { Attempt } from "./schema";
import { Solver } from "./solver";

afterEach(cleanup);

const { payload, id } = worldOf(fixtureContent);

function renderSolver(initialState: Attempt | null = null) {
  const onStateChange = vi.fn();
  const registerCheck = vi.fn();
  const requestCheck = vi.fn();
  render(
    <Solver
      payload={payload}
      initialState={initialState}
      onStateChange={onStateChange}
      registerCheck={registerCheck}
      requestCheck={requestCheck}
    />,
  );
  const read = () =>
    registerCheck.mock.calls.at(-1)?.[0] as () => unknown;
  return { onStateChange, requestCheck, read };
}

const choose = (label: string) =>
  userEvent.click(screen.getByRole("radio", { name: label }));

describe("accusation solver", () => {
  it("shows the brief and three labelled radio groups", () => {
    renderSolver();
    expect(screen.getByTestId("accusation-brief").textContent).toBe(
      fixtureContent.brief,
    );
    for (const legend of ["Who", "How", "When"]) {
      expect(screen.getByRole("group", { name: legend })).toBeTruthy();
    }
    expect(screen.getAllByRole("radio")).toHaveLength(15);
  });

  it("keeps Accuse disabled until all three are chosen, then reports the answer", async () => {
    const { read, requestCheck } = renderSolver();
    const accuse = screen.getByRole("button", { name: "Accuse" });
    expect((accuse as HTMLButtonElement).disabled).toBe(true);
    expect(read()()).toBeNull();
    await choose("Dunn");
    await choose("The cord");
    expect((accuse as HTMLButtonElement).disabled).toBe(true);
    await choose("Eight");
    expect((accuse as HTMLButtonElement).disabled).toBe(false);
    expect(read()()).toEqual({
      who: id("Dunn"),
      how: id("The cord"),
      when: id("Eight"),
    });
    await userEvent.click(accuse);
    expect(requestCheck).toHaveBeenCalledOnce();
  });

  it("saves the choices made so far and restores them", async () => {
    const { onStateChange } = renderSolver();
    await choose("Pell");
    expect(onStateChange).toHaveBeenLastCalledWith({
      choices: [{ kind: "who", optionId: id("Pell") }],
    });
    cleanup();
    renderSolver({ choices: [{ kind: "how", optionId: id("The glass") }] });
    expect(
      (screen.getByRole("radio", { name: "The glass" }) as HTMLInputElement)
        .checked,
    ).toBe(true);
  });

  it("ignores a saved choice that is not an option of that kind", () => {
    renderSolver({ choices: [{ kind: "who", optionId: id("Eight") }] });
    expect(
      screen.getAllByRole<HTMLInputElement>("radio").some(({ checked }) => checked),
    ).toBe(false);
  });
});
