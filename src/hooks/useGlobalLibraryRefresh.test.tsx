import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useGlobalLibraryRefresh } from "./useGlobalLibraryRefresh";

const mocks = vi.hoisted(() => ({ removeChannel: vi.fn(), subscribe: vi.fn(), on: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    channel: () => ({ on: mocks.on }),
    removeChannel: mocks.removeChannel,
  },
}));

describe("open-card Global order refresh", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    mocks.on.mockReturnValue({ subscribe: mocks.subscribe });
    mocks.subscribe.mockReturnValue({});
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
  });
  afterEach(() => vi.useRealTimers());

  it("re-reads Global Videos after 15 seconds even without Realtime events", () => {
    const reload = vi.fn();
    const { unmount } = renderHook(() => useGlobalLibraryRefresh("global_videos", reload));
    act(() => vi.advanceTimersByTime(14999));
    expect(reload).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(reload).toHaveBeenCalledTimes(1);
    unmount();
    act(() => vi.advanceTimersByTime(15000));
    expect(reload).toHaveBeenCalledTimes(1);
    expect(mocks.removeChannel).toHaveBeenCalledTimes(1);
  });

  it("pauses hidden-page polling and refreshes when the Actual Card becomes visible", () => {
    const reload = vi.fn();
    const { unmount } = renderHook(() => useGlobalLibraryRefresh("global_videos", reload));
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    act(() => vi.advanceTimersByTime(30000));
    expect(reload).not.toHaveBeenCalled();
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(reload).toHaveBeenCalledTimes(1);
    unmount();
  });
});