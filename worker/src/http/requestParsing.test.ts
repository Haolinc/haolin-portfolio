import { describe, expect, it } from "vitest";
import { z } from "zod";
import { ValidationError } from "./apiErrors";
import { parseIdParam, parseJsonBody } from "./requestParsing";

const nameSchema = z.object({ name: z.string().min(1, "Required") });

function jsonRequest(body: string): Request {
    return new Request("https://example.com", { method: "POST", body, headers: { "Content-Type": "application/json" } });
}

async function validationDetails(action: Promise<unknown>) {
    const error = await action.catch(caught => caught);
    expect(error).toBeInstanceOf(ValidationError);
    return (error as ValidationError).details;
}

describe("parseJsonBody", () => {
    it("returns the parsed body when it is valid", async () => {
        await expect(parseJsonBody(jsonRequest('{"name":"Ada"}'), nameSchema)).resolves.toEqual({ name: "Ada" });
    });

    it("rejects a body that is not JSON", async () => {
        const details = await validationDetails(parseJsonBody(jsonRequest("{not json"), nameSchema));

        expect(details).toEqual([{ field: "", message: "Body must be valid JSON" }]);
    });

    it("rejects a body that breaks the schema and names the field", async () => {
        const details = await validationDetails(parseJsonBody(jsonRequest('{"name":""}'), nameSchema));

        expect(details).toEqual([{ field: "name", message: "Required" }]);
    });
});

describe("parseIdParam", () => {
    it.each([["1", 1], ["42", 42]])("parses %j", (rawId, expectedId) => {
        expect(parseIdParam(rawId)).toBe(expectedId);
    });

    it.each(["0", "-1", "1.5", "abc", "", "01", "1e3", "99999999999999999999"])("rejects %j", rawId => {
        expect(() => parseIdParam(rawId)).toThrow(ValidationError);
    });
});
