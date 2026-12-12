import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { load } = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => load }));
vi.mock("@/lib/recent-purchase.functions", () => ({ getRecentPurchase: vi.fn() }));

import { RecentPurchaseNotice } from "@/components/recent-purchase-notice";

async function enterStore() {
  render(<RecentPurchaseNotice />);
  await act(async () => { await Promise.resolve(); });
}

describe("Intervalo do aviso de compra", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    load.mockResolvedValue(true);
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.clearAllMocks(); });

  it("aparece ao entrar assim que a compra real é confirmada", async () => {
    await enterStore();
    expect(screen.getByLabelText("Notificação de compra recente")).toBeInTheDocument();
  });

  it("repete somente 25 segundos depois da primeira exibição", async () => {
    await enterStore();
    act(() => { vi.advanceTimersByTime(24999); });
    expect(screen.queryByLabelText("Notificação de compra recente")).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1); });
    expect(screen.getByLabelText("Notificação de compra recente")).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(24999); });
    expect(screen.queryByLabelText("Notificação de compra recente")).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1); });
    expect(screen.getByLabelText("Notificação de compra recente")).toBeInTheDocument();
  });

  it("não exibe aviso quando não há compra real", async () => {
    load.mockResolvedValue(false);
    await enterStore();
    act(() => { vi.advanceTimersByTime(50000); });
    expect(screen.queryByLabelText("Notificação de compra recente")).not.toBeInTheDocument();
  });
});