import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import ImageUpload from "./ImageUpload";

const storage = vi.hoisted(() => ({ remove: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { storage: { from: () => storage } } }));
afterEach(cleanup);

it("removes a photo from this card without deleting the file other cards may use", () => {
  const onChange = vi.fn();
  render(<ImageUpload label="Cover" value="https://x.test/storage/v1/object/public/media/owner/cover/abc.webp" onChange={onChange} />);
  fireEvent.click(screen.getByRole("button", { name: /remove/i }));
  expect(onChange).toHaveBeenCalledWith(null);
  expect(storage.remove).not.toHaveBeenCalled();
});
