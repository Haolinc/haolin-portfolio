import type { ResourceState } from '@/lib/useApiResource';
import LoadError from '../../components/LoadError';

/** Shared header, loading, error, and empty states for the admin lists. */
export function ListPanelHeader({ title, addLabel, onAdd }: { title: string, addLabel?: string, onAdd?: () => void }){
    return (
        <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold text-ink">{title}</h2>
            {addLabel && onAdd && (
                <button type="button" onClick={onAdd} className="button-primary text-sm px-4! py-2!">{addLabel}</button>
            )}
        </div>
    );
}

export function ListPanelBody<Item>({ resource, emptyMessage, onRetry, children }: {
    resource: ResourceState<Item[]>,
    emptyMessage: string,
    onRetry: () => void,
    children: (items: Item[]) => React.ReactNode,
}){
    if (resource.status === "loading")
        return <p className="text-sm text-ink-muted">Loading...</p>;
    if (resource.status === "error")
        return <LoadError message={resource.error.message} onRetry={onRetry}/>;
    if (resource.data.length === 0)
        return <p className="text-sm text-ink-muted">{emptyMessage}</p>;
    return <>{children(resource.data)}</>;
}

export function RowActions({ itemName, onEdit, onDelete }: { itemName: string, onEdit?: () => void, onDelete: () => void }){
    return (
        <div className="flex gap-2 shrink-0">
            {onEdit && <button type="button" onClick={onEdit} aria-label={`Edit ${itemName}`} className="button-secondary text-xs px-3! py-1.5!">Edit</button>}
            <button type="button" onClick={onDelete} aria-label={`Delete ${itemName}`} className="text-xs px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50">Delete</button>
        </div>
    );
}

/** Asks before deleting. Returns false when the admin backs out. */
export function confirmDelete(itemName: string): boolean {
    return window.confirm(`Delete ${itemName}? This cannot be undone.`);
}
