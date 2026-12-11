import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { actions, getState, useAppState } from "@/lib/sanjeevani/store";

describe("Sample state subscriptions", () => {
  it("supports derived arrays and receives subsequent state updates", () => {
    const { result } = renderHook(() => useAppState((state) => state.hospitals.filter((hospital) => hospital.isActive)));
    const hospital = getState().hospitals.find((entry) => entry.isActive);
    if (!hospital) throw new Error("Expected an active sample hospital");
    expect(result.current.some((entry) => entry.id === hospital.id)).toBe(true);
    act(() => actions.toggleHospital({ email: "test", role: "SYSTEM" }, hospital.id));
    expect(result.current.some((entry) => entry.id === hospital.id)).toBe(false);
    act(() => actions.toggleHospital({ email: "test", role: "SYSTEM" }, hospital.id));
  });
});