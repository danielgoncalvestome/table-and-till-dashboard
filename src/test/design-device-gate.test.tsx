import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DesignDeviceGate } from "@/components/menu/DesignDeviceGate";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("Design device access", () => {
  function device(width: number) {
    vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
      matches: width < 768, media: query, onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
  }
  it("blocks the editor on phones and explains the supported devices", () => {
    device(402);
    const editor = vi.fn(() => <button>Editor</button>);
    const Editor = editor;
    render(<DesignDeviceGate lang="pt"><Editor /></DesignDeviceGate>);
    expect(screen.getByRole("status")).toHaveTextContent("Design no computador ou tablet");
    expect(editor).not.toHaveBeenCalled();
  });
  it.each([768, 1024, 1280])("keeps editing available at %i pixels", (width) => {
    device(width);
    render(<DesignDeviceGate lang="pt"><button>Editor</button></DesignDeviceGate>);
    expect(screen.getByRole("button", { name: "Editor" })).toBeVisible();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});