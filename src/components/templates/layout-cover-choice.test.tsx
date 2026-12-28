import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ChangeTemplateDialog } from "./ChangeTemplateDialog";
import { LayoutCoverChoice } from "./LayoutCoverChoice";
import type { Tables } from "@/integrations/supabase/types";

const db = vi.hoisted(() => ({ update: vi.fn(), eq: vi.fn(), select: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ update: db.update }) } }));
const backup = vi.hoisted(() => ({ backupCardLayouts: vi.fn(), fillMissingLogo: vi.fn(), getLayoutBackup: vi.fn(), undoCardLayout: vi.fn() }));
vi.mock("@/lib/layoutBackup", () => backup);
const auth = vi.hoisted(() => ({ isAdminAccount: false }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "owner" }, isPermanentSuperAdmin: auth.isAdminAccount }) }));
vi.mock("./TemplateGallery", () => ({ TemplateGallery: ({ onSelectTemplate, currentLayout }: any) => <><p role="status">Current layout: {currentLayout.name || currentLayout.id || "Custom design"}</p><button onClick={() => onSelectTemplate({ id: "layout", name: "Ocean", layout_data: { theme: { primary: "blue" }, cover_url: "/layout.jpg", logo_url: "/layout-logo.png" } })}>Select Ocean</button></> }));
const card = {
  id: "card",
  user_id: "owner",
  cover_url: "/mine.jpg",
  image_carousels: {
    cover: { items: [{ url: "/mine-2.jpg" }] },
    avatar: { items: [{ url: "/avatar-2.jpg" }] },
    logo: { items: [{ url: "/logo-2.png" }] },
  },
} as unknown as Tables<"cards">;
afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  auth.isAdminAccount = false;
  db.update.mockReturnValue({ eq: db.eq });
  db.eq.mockReturnValue({ select: db.select });
  db.select.mockResolvedValue({ data: [{ id: "card" }], error: null });
  backup.backupCardLayouts.mockResolvedValue(["card"]);
  backup.fillMissingLogo.mockResolvedValue(undefined);
  backup.getLayoutBackup.mockResolvedValue(null);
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
  expect(db.update.mock.calls[0][0]).not.toHaveProperty("image_carousels");
  expect(db.update.mock.calls[0][0]).toMatchObject({ theme: { layoutKeepCover: true }, linked_template_id: "layout" });
  expect(db.eq).toHaveBeenCalledWith("id", "card");
});

it("replaces the cover only after explicitly choosing the layout photo", async () => {
  const applied = open();
  fireEvent.click(screen.getByRole("radio", { name: "Use this layout’s cover photo" }));
  fireEvent.click(screen.getByRole("button", { name: "Apply Template" }));
  await waitFor(() => expect(applied).toHaveBeenCalledOnce());
  expect(db.update.mock.calls[0][0]).toMatchObject({
    cover_url: "/layout.jpg",
    theme: { layoutKeepCover: false },
    image_carousels: {
      avatar: { items: [{ url: "/avatar-2.jpg" }] },
      logo: { items: [{ url: "/logo-2.png" }] },
    },
  });
});

it("gives a member no way to change their other cards", async () => {
  const applied = open();
  expect(screen.queryByText("Apply to all my cards", { exact: true })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Apply Template" }));
  await waitFor(() => expect(applied).toHaveBeenCalledOnce());
  expect(db.eq).toHaveBeenCalledExactlyOnceWith("id", "card");
});

it("keeps each cover separately when the admin account targets all of its cards", async () => {
  auth.isAdminAccount = true;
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

it("saves a copy of the design before applying and never overwrites the owner's logo", async () => {
  const applied = open();
  fireEvent.click(screen.getByRole("button", { name: "Apply Template" }));
  await waitFor(() => expect(applied).toHaveBeenCalledOnce());
  expect(backup.backupCardLayouts).toHaveBeenCalledWith({ cardId: "card", userId: "owner", allOwned: false }, "Ocean");
  expect(backup.backupCardLayouts.mock.invocationCallOrder[0]).toBeLessThan(db.update.mock.invocationCallOrder[0]);
  expect(db.update.mock.calls[0][0]).not.toHaveProperty("logo_url");
  expect(backup.fillMissingLogo).toHaveBeenCalledWith(["card"], "/layout-logo.png");
});

it("doesn't apply a layout when the undo copy can't be saved", async () => {
  backup.backupCardLayouts.mockRejectedValue(new Error("Offline"));
  const applied = open();
  fireEvent.click(screen.getByRole("button", { name: "Apply Template" }));
  await waitFor(() => expect(screen.getByRole("alert")).toBeVisible());
  expect(db.update).not.toHaveBeenCalled();
  expect(applied).not.toHaveBeenCalled();
});

it("offers Undo only when a layout was applied, then restores and offers Redo", async () => {
  const applied = vi.fn();
  const view = render(<ChangeTemplateDialog card={card} open onOpenChange={() => {}} onApplied={applied} />);
  await waitFor(() => expect(backup.getLayoutBackup).toHaveBeenCalledWith("card"));
  expect(screen.queryByRole("button", { name: "Undo last layout change" })).toBeNull();
  view.unmount();

  backup.getLayoutBackup.mockResolvedValue({ layoutName: "Ocean", isRedo: false, createdAt: "2026-12-16T07:00:00Z" });
  backup.undoCardLayout.mockResolvedValue({ id: "card" });
  render(<ChangeTemplateDialog card={card} open onOpenChange={() => {}} onApplied={applied} />);
  fireEvent.click(await screen.findByRole("button", { name: "Undo last layout change" }));
  await waitFor(() => expect(applied).toHaveBeenCalledOnce());
  expect(backup.undoCardLayout).toHaveBeenCalledWith("card");
  cleanup();

  backup.getLayoutBackup.mockResolvedValue({ layoutName: "Ocean", isRedo: true, createdAt: "2026-12-16T07:05:00Z" });
  render(<ChangeTemplateDialog card={card} open onOpenChange={() => {}} onApplied={applied} />);
  expect(await screen.findByRole("button", { name: "Redo layout change" })).toBeVisible();
});

it("keeps the Undo choice when undoing fails", async () => {
  backup.getLayoutBackup.mockResolvedValue({ layoutName: "Ocean", isRedo: false, createdAt: "2026-12-16T07:00:00Z" });
  backup.undoCardLayout.mockRejectedValue(new Error("Offline"));
  const applied = vi.fn();
  render(<ChangeTemplateDialog card={card} open onOpenChange={() => {}} onApplied={applied} />);
  fireEvent.click(await screen.findByRole("button", { name: "Undo last layout change" }));
  await waitFor(() => expect(screen.getByRole("alert")).toBeVisible());
  expect(screen.getByRole("button", { name: "Undo last layout change" })).toBeEnabled();
  expect(applied).not.toHaveBeenCalled();
});


it("records the current layout even when Stay linked is turned off", async () => {
  const applied = open();
  fireEvent.click(screen.getByText("Stay linked", { exact: true }));
  fireEvent.click(screen.getByRole("button", { name: "Apply Template" }));
  await waitFor(() => expect(applied).toHaveBeenCalledOnce());
  expect(db.update.mock.calls[0][0]).toMatchObject({ linked_template_id: null, theme: { layoutTemplateId: "layout", layoutTemplateName: "Ocean" } });
  expect(screen.getByRole("status")).toHaveTextContent("Current layout: Ocean");
});

it("updates the name immediately after Undo and Redo from returned card data", async () => {
  backup.getLayoutBackup.mockResolvedValue({ layoutName: "Ocean", isRedo: false, createdAt: "2026-12-16T07:00:00Z" });
  backup.undoCardLayout.mockImplementationOnce(async () => {
    backup.getLayoutBackup.mockResolvedValue({ layoutName: "Ocean", isRedo: true, createdAt: "2026-12-16T07:00:00Z" });
    return { ...card, theme: { layoutTemplateId: "earlier", layoutTemplateName: "Earlier Layout" } };
  }).mockImplementationOnce(async () => {
    backup.getLayoutBackup.mockResolvedValue({ layoutName: "Ocean", isRedo: false, createdAt: "2026-12-16T07:00:00Z" });
    return { ...card, theme: { layoutTemplateId: "layout", layoutTemplateName: "Ocean" } };
  });
  render(<ChangeTemplateDialog card={{ ...card, theme: { layoutTemplateName: "Ocean" } }} open onOpenChange={() => {}} onApplied={vi.fn()} />);
  fireEvent.click(await screen.findByRole("button", { name: "Undo last layout change" }));
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Current layout: Earlier Layout"));
  fireEvent.click(await screen.findByRole("button", { name: "Redo layout change" }));
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Current layout: Ocean"));
});
