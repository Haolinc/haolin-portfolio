'use client'
import { useCallback, useEffect, useState } from "react";
import { ApiRequestError } from "./apiClient";

export type ResourceState<Data> =
    | { status: "loading" }
    | { status: "success"; data: Data }
    | { status: "error"; error: ApiRequestError };

interface SettledRequest<Data> {
    load: () => Promise<Data>;
    reloadCount: number;
    outcome: ResourceState<Data>;
}

function toApiRequestError(error: unknown): ApiRequestError {
    if (error instanceof ApiRequestError)
        return error;
    return new ApiRequestError(0, "unexpected_response", error instanceof Error ? error.message : "Something went wrong");
}

/**
 * Runs `load` on mount and whenever it changes, and returns loading, success, or error.
 * Pass a stable function (module level, or wrapped in useCallback) so it does not reload on every render.
 */
export function useApiResource<Data>(load: () => Promise<Data>): ResourceState<Data> & { reload: () => void } {
    const [reloadCount, setReloadCount] = useState(0);
    const [settled, setSettled] = useState<SettledRequest<Data> | null>(null);

    useEffect(() => {
        let isCurrentRequest = true;
        const settle = (outcome: ResourceState<Data>) => {
            if (isCurrentRequest)
                setSettled({ load, reloadCount, outcome });
        };
        load().then(
            data => settle({ status: "success", data }),
            error => settle({ status: "error", error: toApiRequestError(error) })
        );
        return () => { isCurrentRequest = false; };
    }, [load, reloadCount]);

    const reload = useCallback(() => setReloadCount(count => count + 1), []);

    const belongsToCurrentRequest = settled?.load === load && settled.reloadCount === reloadCount;
    const state: ResourceState<Data> = belongsToCurrentRequest ? settled.outcome : { status: "loading" };
    return { ...state, reload };
}
