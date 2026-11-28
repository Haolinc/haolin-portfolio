// Lists are stored as JSON text in D1. These helpers keep the conversion in one place.

export function toJsonColumn(list: readonly unknown[]): string {
    return JSON.stringify(list);
}

export function fromJsonColumn<Item>(columnValue: string | null): Item[] {
    if (!columnValue)
        return [];
    const parsed: unknown = JSON.parse(columnValue);
    return Array.isArray(parsed) ? (parsed as Item[]) : [];
}

