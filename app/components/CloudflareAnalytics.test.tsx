import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CloudflareAnalytics from "./CloudflareAnalytics";

describe("CloudflareAnalytics", () => {
    it("renders the beacon script with the token", () => {
        const { container } = render(<CloudflareAnalytics token="abc123"/>);

        const script = container.querySelector("script");
        expect(script).toHaveAttribute("src", "https://static.cloudflareinsights.com/beacon.min.js");
        expect(script).toHaveAttribute("data-cf-beacon", '{"token":"abc123"}');
    });

    it.each([undefined, ""])("renders nothing when the token is %j", token => {
        const { container } = render(<CloudflareAnalytics token={token}/>);

        expect(container).toBeEmptyDOMElement();
    });
});
