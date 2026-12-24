import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { TemplateGallery } from "./TemplateGallery";
import { MyTemplatesManager } from "./MyTemplatesManager";
import { AdminTemplateManager } from "./AdminTemplateManager";

const state = vi.hoisted(() => ({ user: { id: "member", email: "member@example.test" }, isAdmin: false, remove: vi.fn(), templates: [{ id: "layout", owner_id: "member", name: "Events Layout", category: "events", visibility: "global", created_at: "2026-12-24", layout_data: {} }] }));
vi.mock("@/contexts/AuthContext", () => ({ PERMANENT_SUPER_ADMIN_EMAIL: "kharl16@gmail.com", useAuth: () => ({ user: state.user, isAdmin: state.isAdmin }) }));
vi.mock("@/hooks/useTemplates", () => ({ useTemplates: () => ({ templates: state.templates, userTemplate: { ...state.templates[0], id: "personal", name: "Personal Layout" }, loading: false, deleteTemplate: state.remove, updateTemplate: vi.fn(), getAllTemplatesForAdmin: async () => state.templates }) }));
vi.mock("./TemplatePreviewDialog", () => ({ TemplatePreviewDialog: ({ open, template }: any) => open ? <div role="dialog">Viewing {template.name}</div> : null }));
vi.mock("./EditTemplateDialog", () => ({ EditTemplateDialog: () => null }));
afterEach(cleanup);
beforeEach(() => { state.user = { id: "member", email: "member@example.test" }; state.isAdmin = false; vi.clearAllMocks(); });

describe("layout account actions", () => {
  it.each(["member@example.test", "another-admin@example.test", "kharl16@gmail.com"])("%s: Apply selects the chosen layout without copying it", email => {
    state.user.email = email;
    state.isAdmin = email !== "member@example.test";
    const select = vi.fn();
    render(<TemplateGallery onSelectTemplate={select} onBuildFromScratch={vi.fn()} />);
    fireEvent.click(screen.getAllByRole("button", { name: "Apply" })[1]);
    expect(select).toHaveBeenCalledOnce();
    expect(select).toHaveBeenCalledWith(state.templates[0]);
    expect(screen.queryByTitle("Clone template")).not.toBeInTheDocument();
    expect(screen.queryAllByRole("button", { name: "Edit" })).toHaveLength(email === "kharl16@gmail.com" ? 2 : 0);
    expect(screen.queryAllByRole("button", { name: "Delete" })).toHaveLength(email === "kharl16@gmail.com" ? 2 : 0);
  });
  it("View opens the chosen preview without applying", () => {
    const select = vi.fn();
    render(<TemplateGallery onSelectTemplate={select} onBuildFromScratch={vi.fn()} />);
    fireEvent.click(screen.getAllByRole("button", { name: "View" })[1]);
    expect(screen.getByRole("dialog")).toHaveTextContent("Viewing Events Layout");
    expect(select).not.toHaveBeenCalled();
  });
  it("the owner email alone does not enable management before its role resolves", () => {
    state.user.email = "kharl16@gmail.com";
    render(<TemplateGallery onSelectTemplate={vi.fn()} onBuildFromScratch={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });
  it.each([false, true])("saved layouts follow the same management visibility (owner=%s)", owner => {
    if (owner) { state.user.email = "kharl16@gmail.com"; state.isAdmin = true; }
    render(<MemoryRouter><MyTemplatesManager open onOpenChange={vi.fn()} /></MemoryRouter>);
    expect(screen.getByRole("button", { name: "Apply" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "View" })).toBeEnabled();
    expect(screen.queryAllByRole("button", { name: "Edit" })).toHaveLength(owner ? 1 : 0);
    expect(screen.queryAllByRole("button", { name: "Delete" })).toHaveLength(owner ? 1 : 0);
  });
  it("other administrators have no Edit/Delete in the admin list", async () => {
    state.isAdmin = true;
    render(<MemoryRouter><AdminTemplateManager open onOpenChange={vi.fn()} /></MemoryRouter>);
    expect(await screen.findByRole("button", { name: "Apply" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });
});
