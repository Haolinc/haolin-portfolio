const BEACON_SCRIPT_URL = "https://static.cloudflareinsights.com/beacon.min.js";

/**
 * Free Cloudflare Web Analytics. Renders nothing unless a site token is given
 * (Cloudflare dashboard, Analytics and Logs, Web Analytics, Add a site).
 */
export default function CloudflareAnalytics({ token }: { token?: string }){
    if (!token)
        return null;
    return <script defer src={BEACON_SCRIPT_URL} data-cf-beacon={JSON.stringify({ token })}></script>;
}
