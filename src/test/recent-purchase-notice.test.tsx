import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RecentPurchaseNotice } from "@/components/recent-purchase-notice";

describe("Notificação de compras recentes", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it("exibe a contagem de 64 compras uma única vez e depois desaparece", () => {
    render(<RecentPurchaseNotice />);
    act(() => { vi.advanceTimersByTime(1200); });
    expect(screen.getByText("64 pessoas compraram nossos produtos nas últimas 24 horas.")).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(5200); });
    expect(screen.queryByText("64 pessoas compraram nossos produtos nas últimas 24 horas.")).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(60000); });
    expect(screen.queryByText("64 pessoas compraram nossos produtos nas últimas 24 horas.")).not.toBeInTheDocument();
  });
});
