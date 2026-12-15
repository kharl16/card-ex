import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ChangeTemplateDialog } from "./ChangeTemplateDialog";
import { LayoutCoverChoice } from "./LayoutCoverChoice";
import type { Tables } from "@/integrations/supabase/types";

const db = vi.hoisted(() => ({ update: vi.fn(), eq: vi.fn(), select: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ update: db.update }) } }));
vi.mock("./TemplateGallery", () => ({ TemplateGallery: ({ onSelectTemplate }: any) => <button onClick={() => onSelectTemplate({ id: "layout", name: "Ocean", layout_data: { theme: { primary: "blue" }, cover_url: "/layout.jpg" } })}>Select Ocean</button> }));
const card = { id: "card", user_id: "owner", cover_url: "/mine.jpg" } as Tables<"cards">;
afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  db.update.mockReturnValue({ eq: db.eq });
  db.eq.mockReturnValue({ select: db.select });
  db.select.mockResolvedValue({ data: [{ id: "card" }], error: null });
});

function open() {
  const applied = vi.fn();
  render(<ChangeTemplateDialog card={card} open onOpenChange={() => {}} onApplied={applied} />);
  fireEvent.click(screen.getByRole("button", { name: "Select Ocean" }));
  return applied;
}

it("defaults to keeping the current cover and retains linked updates", async () => {
  const applied = open();
  expect(screen.getByRole("radio", { name: "Keep my current cover photo" })).toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Apply Template" }));
  await waitFor(() => expect(applied).toHaveBeenCalledOnce());
  expect(db.update.mock.calls[0][0]).not.toHaveProperty("cover_url");
  expect(db.update.mock.calls[0][0]).toMatchObject({ theme: { layoutKeepCover: true }, linked_template_id: "layout" });
  expect(db.eq).toHaveBeenCalledWith("id", "card");
});

it("replaces the cover only after explicitly choosing the layout photo", async () => {
  const applied = open();
  fireEvent.click(screen.getByRole("radio", { name: "Use this layout’s cover photo" }));
  fireEvent.click(screen.getByRole("button", { name: "Apply Template" }));
  await waitFor(() => expect(applied).toHaveBeenCalledOnce());
  expect(db.update.mock.calls[0][0]).toMatchObject({ cover_url: "/layout.jpg", theme: { layoutKeepCover: false } });
});

it("keeps each cover separately when targeting all owned cards", async () => {
  const applied = open();
  fireEvent.click(screen.getByText("Apply to all my cards", { exact: true }));
  fireEvent.click(screen.getByRole("button", { name: "Apply Template" }));
  await waitFor(() => expect(applied).toHaveBeenCalledOnce());
  expect(db.eq).toHaveBeenCalledWith("user_id", "owner");
  expect(db.update.mock.calls[0][0]).not.toHaveProperty("cover_url");
});

it("retains the choice and dialog after a failed save", async () => {
  db.select.mockResolvedValue({ data: null, error: new Error("Offline") });
  const applied = open();
  fireEvent.click(screen.getByRole("radio", { name: "Use this layout’s cover photo" }));
  fireEvent.click(screen.getByRole("button", { name: "Apply Template" }));
  await waitFor(() => expect(screen.getByRole("alert")).toBeVisible());
  expect(screen.getByRole("radio", { name: "Use this layout’s cover photo" })).toBeChecked();
  expect(applied).not.toHaveBeenCalled();
});

it("doesn't allow replacing a cover with a missing layout photo", () => {
  render(<LayoutCoverChoice keepCover onChange={vi.fn()} layoutCover={null} />);
  expect(screen.getByRole("radio", { name: "Use this layout’s cover photo" })).toBeDisabled();
});