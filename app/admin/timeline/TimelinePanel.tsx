'use client'
import { useState } from 'react';
import type { TimelineEntry } from '@/shared/contentTypes';
import { adminApi, ApiRequestError } from '@/lib/apiClient';
import { useApiResource } from '@/lib/useApiResource';
import { FormError } from '../components/FormFields';
import { confirmDelete, ListPanelBody, ListPanelHeader, RowActions } from '../components/ListPanel';
import TimelineEntryForm from './TimelineEntryForm';
import { emptyTimelineFormValues, timelineEntryToFormValues } from './timelineFormValues';

type Editing = { mode: "closed" } | { mode: "create" } | { mode: "edit", entry: TimelineEntry };

function nextSortOrder(entries: TimelineEntry[]): number {
    return entries.reduce((highest, entry) => Math.max(highest, entry.sortOrder + 1), 0);
}

export default function TimelinePanel(){
    const timeline = useApiResource(adminApi.fetchTimeline);
    const [editing, setEditing] = useState<Editing>({ mode: "closed" });
    const [deleteError, setDeleteError] = useState<string>();

    const closeAndReload = () => {
        setEditing({ mode: "closed" });
        timeline.reload();
    };

    async function deleteEntry(entry: TimelineEntry){
        const itemName = `${entry.title} at ${entry.company}`;
        if (!confirmDelete(itemName))
            return;
        setDeleteError(undefined);
        try {
            await adminApi.deleteTimelineEntry(entry.id);
            timeline.reload();
        } catch (error) {
            setDeleteError(error instanceof ApiRequestError ? error.message : "Delete failed.");
        }
    }

    return (
        <section className="flex flex-col gap-6">
            <ListPanelHeader title="Timeline" addLabel="Add entry" onAdd={() => setEditing({ mode: "create" })}/>
            {editing.mode === "create" && (
                <TimelineEntryForm
                    initialValues={emptyTimelineFormValues(timeline.status === "success" ? nextSortOrder(timeline.data) : 0)}
                    save={adminApi.createTimelineEntry}
                    onSaved={closeAndReload}
                    onCancel={() => setEditing({ mode: "closed" })}
                />
            )}
            <FormError message={deleteError}/>
            <ListPanelBody resource={timeline} emptyMessage="No timeline entries yet." onRetry={timeline.reload}>
                {entries => (
                    <ul className="flex flex-col gap-3">
                        {entries.map(entry => (
                            <li key={entry.id} className="flex flex-col gap-3">
                                <div className="glass-card rounded-xl p-4 flex items-center justify-between gap-4">
                                    <div>
                                        <p className="font-medium text-ink">{entry.title}</p>
                                        <p className="text-sm text-ink-soft">{`${entry.company} • ${entry.dateRange}`}</p>
                                    </div>
                                    <RowActions
                                        itemName={`${entry.title} at ${entry.company}`}
                                        onEdit={() => setEditing({ mode: "edit", entry })}
                                        onDelete={() => deleteEntry(entry)}
                                    />
                                </div>
                                {editing.mode === "edit" && editing.entry.id === entry.id && (
                                    <TimelineEntryForm
                                        initialValues={timelineEntryToFormValues(entry)}
                                        save={input => adminApi.updateTimelineEntry(entry.id, input)}
                                        onSaved={closeAndReload}
                                        onCancel={() => setEditing({ mode: "closed" })}
                                    />
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </ListPanelBody>
        </section>
    );
}
