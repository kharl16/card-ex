import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TemplatePreviewDialog } from "./TemplatePreviewDialog";
import type { CardTemplate } from "@/hooks/useTemplates";

const mocks = vi.hoisted(() => ({ error: vi.fn(), cardViewProps: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: mocks.error } }));
vi.mock("@/components/CardView", () => ({
  default: (props: Record<string, unknown>) => {
    mocks.cardViewProps(props);
    return null;
  },
}));
vi.mock("@/components/ambient/AmbientThemeBackground", () => ({ default: () => null }));
const template = { id: "template-1", name: "Executive", owner_id: "owner-1", layout_data: { theme: {}, card_links: [] } } as unknown as CardTemplate;

describe("template preview save completion", () => {
  beforeEach(() => vi.clearAllMocks());
  it("waits for a successful save before closing the preview", async () => {
    let finish: ((value: boolean) => void) | undefined;
    const onSelect = vi.fn(() => new Promise<boolean>((resolve) => { finish = resolve; }));
    const close = vi.fn();
    render(<TemplatePreviewDialog template={template} open onOpenChange={close} onSelect={onSelect} selectLabel="Save scene" />);
    fireEvent.click(screen.getByRole("button", { name: "Save scene" }));
    expect(onSelect).toHaveBeenCalledWith(template);
    expect(close).not.toHaveBeenCalled();
    await act(async () => { finish?.(true); });
    expect(close).toHaveBeenCalledWith(false);
  });
  it("keeps the preview open when saving reports failure", async () => {
    const close = vi.fn();
    const onSelect = vi.fn().mockResolvedValue(false);
    render(<TemplatePreviewDialog template={template} open onOpenChange={close} onSelect={onSelect} selectLabel="Save scene" />);
    fireEvent.click(screen.getByRole("button", { name: "Save scene" }));
    await waitFor(() => expect(onSelect).toHaveBeenCalledOnce());
    expect(close).not.toHaveBeenCalled();
  });
  it("handles unexpected rejection and lets the owner try again", async () => {
    const close = vi.fn();
    render(<TemplatePreviewDialog template={template} open onOpenChange={close} onSelect={vi.fn().mockRejectedValue(new Error("Network unavailable"))} selectLabel="Save scene" />);
    fireEvent.click(screen.getByRole("button", { name: "Save scene" }));
    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith("Network unavailable"));
    expect(close).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Save scene" })).toBeEnabled();
  });
  it("matches applied card defaults for showcase mode, QR code, and industry background scene", () => {
    const legacy = {
      id: "template-pet",
      name: "Pet Care",
      owner_id: "owner-1",
      layout_data: {
        cover_url: "https://card-ex.lovable.app/__l5e/assets-v1/abc/template-pet_care.webp",
        theme: { backgroundType: "solid", background: "#202A1E" },
        card_links: [],
      },
    } as unknown as CardTemplate;
    render(<TemplatePreviewDialog template={legacy} open onOpenChange={vi.fn()} onSelect={vi.fn()} />);
    const props = mocks.cardViewProps.mock.calls.at(-1)?.[0] as { card: Record<string, any>; showQRCode: boolean };
    expect(props.card.showcase_display_mode).toBe("immersive");
    expect(props.card.public_url).toBe("https://tagex.app");
    expect(props.showQRCode).toBe(true);
    expect(props.card.theme).toMatchObject({
      backgroundType: "photo",
      backgroundPhotoUrl: legacy.layout_data.cover_url,
    });
  });
});