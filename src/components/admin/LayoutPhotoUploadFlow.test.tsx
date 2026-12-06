import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LayoutPhotoUploadFlow from "./LayoutPhotoUploadFlow";

const mocks = vi.hoisted(() => ({ insert: vi.fn(), upload: vi.fn(), session: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getSession: mocks.session }, from: () => ({ insert: mocks.insert }) } }));
vi.mock("@/lib/images", () => ({ uploadOptimizedFile: mocks.upload }));

describe("layout photo saving", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    URL.createObjectURL = vi.fn(() => "blob:photo-preview");
    URL.revokeObjectURL = vi.fn();
    mocks.session.mockResolvedValue({ data: { session: { user: { id: "owner-1" } } } });
    mocks.insert.mockResolvedValue({ error: null });
    mocks.upload.mockImplementation(async (_file, options) => {
      options.onStage("preparing"); options.onStage("uploading"); options.onStage("uploaded");
      return { publicUrl: "https://cdn.example/scene.webp" };
    });
  });
  const select = () => fireEvent.change(screen.getByLabelText("Choose background photos"), { target: { files: [new File(["photo"], "scene.jpg", { type: "image/jpeg" })] } });

  it("keeps previews local until Save and persists the chosen name and owner", async () => {
    const saved = vi.fn().mockResolvedValue(undefined);
    render(<LayoutPhotoUploadFlow userId="owner-1" onSaved={saved} onBusyChange={vi.fn()} />);
    select();
    expect(mocks.upload).not.toHaveBeenCalled();
    expect(mocks.insert).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Photo name"), { target: { value: "City scene" } });
    fireEvent.click(screen.getByRole("button", { name: "Save photos to library" }));
    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(mocks.insert).toHaveBeenCalledWith({ url: "https://cdn.example/scene.webp", title: "City scene", created_by: "owner-1" });
    expect(screen.getByRole("progressbar")).toHaveAttribute("value", "1");
  });

  it("keeps a failed save retryable without uploading the same photo again", async () => {
    mocks.insert.mockResolvedValueOnce({ error: new Error("Temporary connection failure") });
    render(<LayoutPhotoUploadFlow userId="owner-1" onSaved={vi.fn().mockResolvedValue(undefined)} onBusyChange={vi.fn()} />);
    select();
    fireEvent.click(screen.getByRole("button", { name: "Save photos to library" }));
    await screen.findByRole("button", { name: "Retry unsaved photos" });
    fireEvent.click(screen.getByRole("button", { name: "Retry unsaved photos" }));
    await waitFor(() => expect(screen.getByRole("progressbar")).toHaveAttribute("value", "1"));
    expect(mocks.upload).toHaveBeenCalledOnce();
    expect(mocks.insert).toHaveBeenCalledTimes(2);
  });

  it("does not upload when the sign-in has ended", async () => {
    mocks.session.mockResolvedValue({ data: { session: null } });
    render(<LayoutPhotoUploadFlow userId="owner-1" onSaved={vi.fn()} onBusyChange={vi.fn()} />);
    select();
    fireEvent.click(screen.getByRole("button", { name: "Save photos to library" }));
    await screen.findByRole("link", { name: "Sign in again" });
    expect(mocks.upload).not.toHaveBeenCalled();
    expect(mocks.insert).not.toHaveBeenCalled();
  });
});