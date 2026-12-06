import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LayoutPhotoUploadFlow from "./LayoutPhotoUploadFlow";

const mocks = vi.hoisted(() => ({ insert: vi.fn(), upload: vi.fn(), session: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getSession: mocks.session }, from: () => ({ insert: mocks.insert }) } }));
vi.mock("@/lib/images", () => ({ uploadOptimizedFile: mocks.upload }));

describe("layout photo saving", () => {
  afterEach(() => {
    screen.queryAllByRole("button", { name: "Remove selection" }).forEach((button) => fireEvent.click(button));
  });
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

  it("recovers when checking the session throws a network error", async () => {
    mocks.session.mockRejectedValueOnce(new Error("Network unavailable"));
    const onBusyChange = vi.fn();
    render(<LayoutPhotoUploadFlow userId="owner-1" onSaved={vi.fn()} onBusyChange={onBusyChange} />);
    select();
    fireEvent.click(screen.getByRole("button", { name: "Save photos to library" }));
    await waitFor(() => expect(onBusyChange).toHaveBeenLastCalledWith(false));
    expect(mocks.upload).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Save photos to library" })).toBeEnabled();
    expect(screen.getByRole("img")).toHaveAttribute("src", "blob:photo-preview");
  });

  it("retains selected files when the auth guard unmounts and remounts the same owner's page", () => {
    const props = { userId: "owner-1", onSaved: vi.fn(), onBusyChange: vi.fn() };
    const first = render(<LayoutPhotoUploadFlow {...props} />);
    select();
    fireEvent.change(screen.getByLabelText("Photo name"), { target: { value: "My retained scene" } });
    first.unmount();
    render(<LayoutPhotoUploadFlow {...props} />);
    expect(screen.getByLabelText("Photo name")).toHaveValue("My retained scene");
    expect(screen.getByRole("img")).toHaveAttribute("src", "blob:photo-preview");
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it("shows active uploading until the upload completes and prevents duplicate saves", async () => {
    let finish: ((value: { publicUrl: string }) => void) | undefined;
    mocks.upload.mockImplementation((_file, options) => {
      options.onStage("uploading");
      return new Promise((resolve) => { finish = resolve; });
    });
    render(<LayoutPhotoUploadFlow userId="owner-1" onSaved={vi.fn().mockResolvedValue(undefined)} onBusyChange={vi.fn()} />);
    select();
    fireEvent.click(screen.getByRole("button", { name: "Save photos to library" }));
    await waitFor(() => expect(mocks.upload).toHaveBeenCalledOnce());
    expect(screen.getByRole("button", { name: "Saving photos…" })).toBeDisabled();
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(screen.getByRole("progressbar")).toHaveAttribute("value", "0");
    await act(async () => { finish?.({ publicUrl: "https://cdn.example/scene.webp" }); });
    await waitFor(() => expect(screen.getByRole("progressbar")).toHaveAttribute("value", "1"));
    expect(mocks.insert).toHaveBeenCalledOnce();
  });

  it("does not duplicate a saved photo when refreshing the library fails", async () => {
    render(<LayoutPhotoUploadFlow userId="owner-1" onSaved={vi.fn().mockRejectedValue(new Error("Refresh failed"))} onBusyChange={vi.fn()} />);
    select();
    fireEvent.click(screen.getByRole("button", { name: "Save photos to library" }));
    await waitFor(() => expect(screen.getByRole("progressbar")).toHaveAttribute("value", "1"));
    expect(mocks.insert).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Retry unsaved photos" })).toBeNull();
  });
});