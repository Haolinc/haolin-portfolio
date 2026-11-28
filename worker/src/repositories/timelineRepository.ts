import type { TimelineEntryInput } from "../../../shared/contentSchemas";
import type { TimelineEntry } from "../../../shared/contentTypes";
import { NotFoundError } from "../http/apiErrors";
import { type Clock, systemClock } from "./clock";
import { fromJsonColumn, toJsonColumn } from "./jsonColumns";

interface TimelineEntryRow {
    id: number;
    company: string;
    title: string;
    location: string;
    date_range: string;
    duties: string;
    skills: string;
    sort_order: number;
}

const ENTRY_COLUMNS = "id, company, title, location, date_range, duties, skills, sort_order";

export class TimelineRepository {
    constructor(
        private readonly database: D1Database,
        private readonly currentTime: Clock = systemClock
    ) {}

    async listEntries(): Promise<TimelineEntry[]> {
        const { results } = await this.database
            .prepare(`SELECT ${ENTRY_COLUMNS} FROM timeline_entries ORDER BY sort_order, id`)
            .all<TimelineEntryRow>();
        return results.map(toTimelineEntry);
    }

    async createEntry(input: TimelineEntryInput): Promise<TimelineEntry> {
        const now = this.currentTime();
        const row = await this.database
            .prepare(
                `INSERT INTO timeline_entries (company, title, location, date_range, duties, skills, sort_order, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                 RETURNING ${ENTRY_COLUMNS}`
            )
            .bind(...entryValues(input), now, now)
            .first<TimelineEntryRow>();
        return toTimelineEntry(row!);
    }

    async updateEntry(id: number, input: TimelineEntryInput): Promise<TimelineEntry> {
        const row = await this.database
            .prepare(
                `UPDATE timeline_entries
                 SET company = ?, title = ?, location = ?, date_range = ?, duties = ?, skills = ?, sort_order = ?, updated_at = ?
                 WHERE id = ?
                 RETURNING ${ENTRY_COLUMNS}`
            )
            .bind(...entryValues(input), this.currentTime(), id)
            .first<TimelineEntryRow>();
        if (!row)
            throw timelineEntryNotFound(id);
        return toTimelineEntry(row);
    }

    async deleteEntry(id: number): Promise<void> {
        const result = await this.database.prepare("DELETE FROM timeline_entries WHERE id = ?").bind(id).run();
        if (result.meta.changes === 0)
            throw timelineEntryNotFound(id);
    }
}

function entryValues(input: TimelineEntryInput) {
    return [
        input.company,
        input.title,
        input.location,
        input.dateRange,
        toJsonColumn(input.duties),
        toJsonColumn(input.skills),
        input.sortOrder,
    ];
}

function toTimelineEntry(row: TimelineEntryRow): TimelineEntry {
    return {
        id: row.id,
        company: row.company,
        title: row.title,
        location: row.location,
        dateRange: row.date_range,
        duties: fromJsonColumn<string>(row.duties),
        skills: fromJsonColumn<string>(row.skills),
        sortOrder: row.sort_order,
    };
}

function timelineEntryNotFound(id: number): NotFoundError {
    return new NotFoundError(`No timeline entry has id ${id}`);
}
