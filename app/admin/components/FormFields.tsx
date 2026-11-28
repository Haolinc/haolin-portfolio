import { useId } from 'react';

const inputClass = "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/40 aria-invalid:border-red-500";

function FieldShell({ label, hint, error, inputId, children }: { label: string, hint?: string, error?: string, inputId: string, children: React.ReactNode }){
    return (
        <div className="flex flex-col gap-1">
            <label htmlFor={inputId} className="text-sm font-medium text-ink">{label}</label>
            {children}
            {hint && !error && <p className="text-xs text-ink-muted">{hint}</p>}
            {error && <p id={`${inputId}-error`} className="text-xs text-red-600">{error}</p>}
        </div>
    );
}

interface TextFieldProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
    hint?: string;
    type?: "text" | "number" | "url";
}

export function TextField({ label, value, onChange, error, hint, type = "text" }: TextFieldProps){
    const inputId = useId();
    return (
        <FieldShell label={label} hint={hint} error={error} inputId={inputId}>
            <input
                id={inputId}
                type={type}
                value={value}
                onChange={event => onChange(event.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${inputId}-error` : undefined}
                className={inputClass}
            />
        </FieldShell>
    );
}

export function TextAreaField({ label, value, onChange, error, hint, rows = 4 }: Omit<TextFieldProps, "type"> & { rows?: number }){
    const inputId = useId();
    return (
        <FieldShell label={label} hint={hint} error={error} inputId={inputId}>
            <textarea
                id={inputId}
                rows={rows}
                value={value}
                onChange={event => onChange(event.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${inputId}-error` : undefined}
                className={inputClass}
            />
        </FieldShell>
    );
}

export function CheckboxField({ label, checked, onChange }: { label: string, checked: boolean, onChange: (checked: boolean) => void }){
    return (
        <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} className="accent-accent"/>
            {label}
        </label>
    );
}

export function FormError({ message }: { message?: string }){
    if (!message)
        return null;
    return <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{message}</p>;
}

export function FormActions({ isSaving, onCancel }: { isSaving: boolean, onCancel: () => void }){
    return (
        <div className="flex gap-3">
            <button type="submit" disabled={isSaving} className="button-primary text-sm px-4! py-2! disabled:opacity-60">
                {isSaving ? "Saving..." : "Save"}
            </button>
            <button type="button" onClick={onCancel} className="button-secondary text-sm px-4! py-2!">Cancel</button>
        </div>
    );
}
