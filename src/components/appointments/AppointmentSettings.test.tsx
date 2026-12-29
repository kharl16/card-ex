import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AppointmentSettings from "./AppointmentSettings";
import AppointmentBookingDialog from "./AppointmentBookingDialog";
const db = vi.hoisted(() => ({ rows: {} as Record<string, any>, reads: [] as string[], upsert: vi.fn(), error: null as unknown }));
vi.mock("@/components/ui/calendar", () => ({ Calendar: ({ onSelect }: { onSelect: (date: Date) => void }) => <button onClick={() => onSelect(new Date(2027, 0, 4))}>Select next Monday</button> }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "owner" } }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  rpc: async () => ({ data: [], error: null }),
  from: (table: string) => {
    expect(table).toBe("card_availability_settings");
    return {
      select: () => ({ eq: (column: string, id: string) => {
        expect(column).toBe("card_id"); db.reads.push(id);
        return { maybeSingle: async () => ({ data: db.rows[id] ?? null, error: db.error }) };
      } }), upsert: db.upsert,
    };
  },
} }));
const schedule = (start: string) => ({ booking_enabled: true, working_days: ["monday"], start_time: start, end_time: "17:00", meeting_duration_minutes: 30, buffer_minutes: 15, meeting_purposes: ["Consultation"] });
afterEach(cleanup);
beforeEach(() => {
  db.rows = { a: schedule("08:00"), b: schedule("11:00") }; db.reads = []; db.error = null;
  db.upsert.mockReset().mockImplementation(async (payload, options) => {
    expect(options).toEqual({ onConflict: "card_id" });
    db.rows[payload.card_id] = payload; return { error: null };
  });
});
const wrap = (node: React.ReactNode) => <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{node}</QueryClientProvider>;
it("saves changed hours only for the selected card and loads another card's own schedule", async () => {
  const view = render(wrap(<AppointmentSettings cardId="a" />));
  await screen.findByText("08:00");
  fireEvent.click(screen.getByRole("button", { name: "Tue" }));
  fireEvent.click(screen.getByRole("button", { name: "Save Settings" }));
  await waitFor(() => expect(db.upsert).toHaveBeenCalledTimes(1));
  expect(db.rows.a.working_days).toEqual(["monday", "tuesday"]);
  expect(db.rows.b).toEqual(schedule("11:00"));
  view.unmount();
  render(wrap(<AppointmentSettings cardId="b" />));
  await screen.findByText("11:00");
  expect(db.reads).toContain("b");
});
it("disables booking on one card without disabling its sibling", async () => {
  render(wrap(<AppointmentSettings cardId="a" />));
  const toggle = await screen.findByRole("switch", { name: "Enable appointment booking" });
  fireEvent.click(toggle);
  fireEvent.click(screen.getByRole("button", { name: "Save Settings" }));
  await waitFor(() => expect(db.rows.a.booking_enabled).toBe(false));
  expect(db.rows.b.booking_enabled).toBe(true);
});
it("new cards use default hours without inheriting another card's schedule", async () => {
  render(wrap(<AppointmentSettings cardId="new" />));
  await screen.findByText("09:00");
  fireEvent.click(screen.getByRole("button", { name: "Save Settings" }));
  await waitFor(() => expect(db.rows.new.start_time).toBe("09:00"));
  expect(db.reads.every(id => id === "new")).toBe(true);
  expect(db.rows.a).toEqual(schedule("08:00"));
});
it("failed reads do not allow overwriting a card with defaults", async () => {
  db.error = new Error("Offline");
  render(wrap(<AppointmentSettings cardId="a" />));
  await screen.findByRole("alert");
  expect(screen.queryByRole("button", { name: "Save Settings" })).toBeNull();
  expect(db.upsert).not.toHaveBeenCalled();
});
it("visitor booking reads the chosen card instead of its owner-wide hours", async () => {
  render(wrap(<AppointmentBookingDialog open onOpenChange={vi.fn()} cardId="b" cardOwnerUserId="owner" cardOwnerName="Owner" />));
  await screen.findByText("Select a date for your appointment");
  expect(db.reads).toEqual(["b"]);
});

it("visitor booking cannot use another card's enabled state when this card is disabled", async () => {
  db.rows.b.booking_enabled = false;
  render(wrap(<AppointmentBookingDialog open onOpenChange={vi.fn()} cardId="b" cardOwnerUserId="owner" cardOwnerName="Owner" />));
  await screen.findByText("Appointment booking is disabled for this card.");
  expect(screen.queryByText("Select a date for your appointment")).toBeNull();
  expect(db.reads).toEqual(["b"]);
  expect(db.rows.a.booking_enabled).toBe(true);
});

it("shows the selected card's start time instead of another card's hours", async () => {
  render(wrap(<AppointmentBookingDialog open onOpenChange={vi.fn()} cardId="b" cardOwnerUserId="owner" cardOwnerName="Owner" />));
  await screen.findByText("Select a date for your appointment");
  fireEvent.click(screen.getByRole("button", { name: "Select next Monday" }));
  await screen.findByRole("button", { name: "11:00 AM" });
  expect(screen.queryByRole("button", { name: "8:00 AM" })).toBeNull();
  expect(db.reads).toEqual(["b"]);
});
