import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminLayoutBackgrounds from "./AdminLayoutBackgrounds";

const mocks = vi.hoisted(() => ({ update: vi.fn(), single: vi.fn(), error: vi.fn(), success: vi.fn(), auth: { user: { id: "admin-owner" }, isSuperAdmin: true, loading: false } }));
vi.mock("sonner", () => ({ toast: { error: mocks.error, success: mocks.success } }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/components/admin/LayoutPhotoUploadFlow", () => ({ default: () => null }));
vi.mock("@/lib/images", () => ({ getRenderUrl: (url: string) => url }));
vi.mock("@/components/templates/TemplatePreviewDialog", () => ({ TemplatePreviewDialog: ({ open, onSelect }: { open: boolean; onSelect: () => Promise<boolean> }) => open ? <button onClick={() => void onSelect()}>Save preview scene</button> : null }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: (table: string) => ({
    select: () => ({
      order: () => Promise.resolve({ data: [{ id: "photo-1", url: "https://cdn.example/scene.webp", title: "City scene" }] }),
      eq: () => ({ order: () => Promise.resolve({ data: [{ id: "template-1", name: "Executive", layout_data: { theme: { backgroundType: "solid" }, cover_url: "cover.jpg" } }] }) }),
    }),
    update: (payload: unknown) => { mocks.update(table, payload); return { eq: () => ({ select: () => ({ single: mocks.single }) }) }; },
  }),
} }));

describe("layout scene confirmation", () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.single.mockResolvedValue({ data: { id: "template-1" }, error: null }); });
  const preview = async () => {
    render(<MemoryRouter><AdminLayoutBackgrounds /></MemoryRouter>);
    fireEvent.click(await screen.findByRole("button", { name: "Preview City scene for Executive" }));
  };
  it("does not change the template until the preview is confirmed", async () => {
    await preview();
    expect(mocks.update).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Save preview scene" }));
    await waitFor(() => expect(mocks.single).toHaveBeenCalledOnce());
    expect(mocks.update).toHaveBeenCalledWith("card_templates", { layout_data: { cover_url: "cover.jpg", theme: { previousBackgroundType: "solid", backgroundType: "photo", backgroundPhotoUrl: "https://cdn.example/scene.webp" } } });
  });
  it("does not claim success if access policies update no template", async () => {
    mocks.single.mockResolvedValue({ data: null, error: { message: "No row returned" } });
    await preview();
    fireEvent.click(screen.getByRole("button", { name: "Save preview scene" }));
    await waitFor(() => expect(mocks.error).toHaveBeenCalled());
    expect(mocks.success).not.toHaveBeenCalled();
  });
  it("recovers after a failed network request without claiming success", async () => {
    mocks.single.mockRejectedValue(new Error("Network unavailable"));
    await preview();
    fireEvent.click(screen.getByRole("button", { name: "Save preview scene" }));
    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith("Network unavailable"));
    expect(mocks.success).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Preview City scene for Executive" })).toBeEnabled();
  });
});