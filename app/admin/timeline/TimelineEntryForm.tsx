'use client'
import { useState } from 'react';
import { timelineEntryInputSchema, type TimelineEntryInput } from '@/shared/contentSchemas';
import type { TimelineEntry } from '@/shared/contentTypes';
import { FormActions, FormError, TextAreaField, TextField } from '../components/FormFields';
import { errorFor } from '../formHelpers';
import { useFormSubmission } from '../useFormSubmission';
import { formValuesToTimelineDraft, type TimelineFormValues } from './timelineFormValues';

interface TimelineEntryFormProps {
    initialValues: TimelineFormValues;
    save: (input: TimelineEntryInput) => Promise<TimelineEntry>;
    onSaved: (entry: TimelineEntry) => void;
    onCancel: () => void;
}

export default function TimelineEntryForm({ initialValues, save, onSaved, onCancel }: TimelineEntryFormProps){
    const [values, setValues] = useState(initialValues);
    const { submit, fieldErrors, formError, isSaving } = useFormSubmission(timelineEntryInputSchema, save, onSaved);

    const setField = (field: keyof TimelineFormValues) => (value: string) => setValues(current => ({ ...current, [field]: value }));

    return (
        <form
            aria-label="Timeline entry"
            className="glass-card rounded-2xl p-6 flex flex-col gap-4"
            onSubmit={event => {
                event.preventDefault();
                submit(formValuesToTimelineDraft(values));
            }}
        >
            <div className="grid md:grid-cols-2 gap-4">
                <TextField label="Company" value={values.company} onChange={setField("company")} error={errorFor(fieldErrors, "company")}/>
                <TextField label="Title" value={values.title} onChange={setField("title")} error={errorFor(fieldErrors, "title")}/>
                <TextField label="Location" value={values.location} onChange={setField("location")} error={errorFor(fieldErrors, "location")}/>
                <TextField label="Date range" value={values.dateRange} onChange={setField("dateRange")} error={errorFor(fieldErrors, "dateRange")} hint="Shown as written, for example Apr 2024 to Current"/>
            </div>
            <TextAreaField label="Duties" value={values.dutiesText} onChange={setField("dutiesText")} error={errorFor(fieldErrors, "duties")} hint="One duty per line" rows={6}/>
            <TextAreaField label="Skills" value={values.skillsText} onChange={setField("skillsText")} error={errorFor(fieldErrors, "skills")} hint="One skill per line"/>
            <TextField label="Sort order" type="number" value={values.sortOrderText} onChange={setField("sortOrderText")} error={errorFor(fieldErrors, "sortOrder")} hint="Lower numbers show first"/>
            <FormError message={formError}/>
            <FormActions isSaving={isSaving} onCancel={onCancel}/>
        </form>
    );
}
