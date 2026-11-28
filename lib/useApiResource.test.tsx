import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApiRequestError } from "./apiClient";
import { useApiResource } from "./useApiResource";

function deferred<Value>() {
    let resolve!: (value: Value) => void;
    let reject!: (reason: unknown) => void;
    const promise = new Promise<Value>((onResolve, onReject) => {
        resolve = onResolve;
        reject = onReject;
    });
    return { promise, resolve, reject };
}

describe("useApiResource", () => {
    it("starts loading, then returns the data", async () => {
        const request = deferred<string[]>();
        const load = () => request.promise;
        const { result } = renderHook(() => useApiResource(load));

        expect(result.current.status).toBe("loading");
        await act(async () => request.resolve(["a"]));

        expect(result.current).toMatchObject({ status: "success", data: ["a"] });
    });

    it("returns the ApiRequestError when loading fails", async () => {
        const failure = new ApiRequestError(500, "internal_error", "Something went wrong");
        const load = vi.fn(() => Promise.reject(failure));

        const { result } = renderHook(() => useApiResource(load));

        await waitFor(() => expect(result.current.status).toBe("error"));
        expect(result.current).toMatchObject({ status: "error", error: failure });
    });

    it("wraps other errors in an ApiRequestError", async () => {
        const load = vi.fn(() => Promise.reject(new Error("boom")));

        const { result } = renderHook(() => useApiResource(load));

        await waitFor(() => expect(result.current.status).toBe("error"));
        const state = result.current;
        expect(state.status === "error" && state.error).toMatchObject({ code: "unexpected_response", message: "boom" });
    });

    it("loads again when reload is called", async () => {
        const load = vi.fn().mockResolvedValueOnce("first").mockResolvedValueOnce("second");
        const { result } = renderHook(() => useApiResource(load));
        await waitFor(() => expect(result.current).toMatchObject({ data: "first" }));

        act(() => result.current.reload());

        await waitFor(() => expect(result.current).toMatchObject({ data: "second" }));
        expect(load).toHaveBeenCalledTimes(2);
    });

    it("ignores a slow answer for a loader that has since been replaced", async () => {
        const slow = deferred<string>();
        const loadOld = () => slow.promise;
        const loadNew = () => Promise.resolve("new");
        const { result, rerender } = renderHook(({ load }) => useApiResource(load), { initialProps: { load: loadOld } });

        rerender({ load: loadNew });
        await waitFor(() => expect(result.current).toMatchObject({ data: "new" }));
        await act(async () => slow.resolve("old"));

        expect(result.current).toMatchObject({ data: "new" });
    });
});
