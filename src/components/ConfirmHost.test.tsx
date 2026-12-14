// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { ConfirmHost } from "./ConfirmHost";
import { confirmAction } from "./confirmAction";
import { Modal } from "./ui";

function ask() {
  let result: Promise<boolean> | undefined;
  act(() => {
    result = confirmAction({ message: "¿Eliminar este elemento?", confirmLabel: "Eliminar", danger: true });
  });
  return result!;
}

describe("ConfirmHost", () => {
  it("resolves true when the user confirms", async () => {
    render(<ConfirmHost locale="es" />);
    const answer = ask();
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveAccessibleName("¿Eliminar este elemento?");
    fireEvent.click(screen.getByRole("button", { name: "Eliminar" }));
    await expect(answer).resolves.toBe(true);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("focuses Cancel and resolves false on Escape", async () => {
    render(<ConfirmHost locale="en" />);
    const answer = ask();
    await screen.findByRole("alertdialog");
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    fireEvent.keyDown(document, { key: "Escape" });
    await expect(answer).resolves.toBe(false);
  });

  it("shows queued confirmations one at a time", async () => {
    render(<ConfirmHost locale="en" />);
    const first = ask();
    const second = ask();
    expect(await screen.findAllByRole("alertdialog")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await expect(first).resolves.toBe(false);
    fireEvent.click(await screen.findByRole("button", { name: "Eliminar" }));
    await expect(second).resolves.toBe(true);
  });
});

function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      {open && (
        <Modal onClose={() => setOpen(false)}>
          <h2>Edit area</h2>
          <input aria-label="Name" autoFocus />
          <button>Save</button>
        </Modal>
      )}
    </>
  );
}

describe("Modal", () => {
  it("is labelled by its heading, traps Tab and restores focus on Escape", () => {
    render(<Harness />);
    const opener = screen.getByRole("button", { name: "Open" });
    opener.focus();
    fireEvent.click(opener);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAccessibleName("Edit area");
    expect(screen.getByLabelText("Name")).toHaveFocus();

    screen.getByRole("button", { name: "Save" }).focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(screen.getByLabelText("Name")).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(screen.getByRole("button", { name: "Save" })).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });
});
