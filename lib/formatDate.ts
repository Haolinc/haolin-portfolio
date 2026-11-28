const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-07-17" or "2026-07-17T10:00:00.000Z" gives "Jul 17, 2026". Anything unreadable comes back unchanged. */
export function formatDate(isoDate: string): string {
    const [year, month, day] = isoDate.slice(0, 10).split("-").map(Number);
    if (!year || !month || !day || month < 1 || month > 12)
        return isoDate;
    return `${MONTH_NAMES[month - 1]} ${day}, ${year}`;
}
