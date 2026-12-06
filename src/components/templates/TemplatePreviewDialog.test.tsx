import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TemplatePreviewDialog } from "./TemplatePreviewDialog";
import type { CardTemplate } from "@/hooks/useTemplates";

const mocks = vi.hoisted(() => ({ error: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: mocks.error } }));
vi.mock("@/components/CardView", () => ({ default: () => null }));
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
});