'use client'
import { useState } from 'react';
import { projectInputSchema, type ProjectInput } from '@/shared/contentSchemas';
import type { Project } from '@/shared/contentTypes';
import { CheckboxField, FormActions, FormError, TextAreaField, TextField } from '../components/FormFields';
import ImageField from '../components/ImageField';
import { errorFor, type FieldErrors } from '../formHelpers';
import { useFormSubmission } from '../useFormSubmission';
import {
    emptyKeyFeature,
    emptyWalkthroughStep,
    formValuesToProjectDraft,
    type KeyFeatureValues,
    type ProjectFormValues,
    suggestSlug,
    type WalkthroughStepValues,
} from './projectFormValues';

interface ProjectFormProps {
    initialValues: ProjectFormValues;
    /** The slug when the form opened. Set when editing, so the form can warn about breaking links. */
    savedSlug?: string;
    save: (input: ProjectInput) => Promise<Project>;
    onSaved: (project: Project) => void;
    onCancel: () => void;
}

type ScalarField = Exclude<keyof ProjectFormValues, "keyFeatures" | "walkthrough" | "inDevelopment">;

function replaceAt<Item>(items: Item[], index: number, item: Item): Item[] {
    return items.map((current, currentIndex) => (currentIndex === index ? item : current));
}

function removeAt<Item>(items: Item[], index: number): Item[] {
    return items.filter((_, currentIndex) => currentIndex !== index);
}

export default function ProjectForm({ initialValues, savedSlug, save, onSaved, onCancel }: ProjectFormProps){
    const [values, setValues] = useState(initialValues);
    const { submit, fieldErrors, formError, isSaving } = useFormSubmission(projectInputSchema, save, onSaved);

    const setField = (field: ScalarField) => (value: string) => setValues(current => ({ ...current, [field]: value }));
    const setKeyFeatures = (keyFeatures: KeyFeatureValues[]) => setValues(current => ({ ...current, keyFeatures }));
    const setWalkthrough = (walkthrough: WalkthroughStepValues[]) => setValues(current => ({ ...current, walkthrough }));

    const isNewProject = savedSlug === undefined;
    const slugChanged = !isNewProject && values.slug !== savedSlug;

    return (
        <form
            aria-label="Project"
            className="glass-card rounded-2xl p-6 flex flex-col gap-6"
            onSubmit={event => {
                event.preventDefault();
                submit(formValuesToProjectDraft(values));
            }}
        >
            <div className="grid md:grid-cols-2 gap-4">
                <TextField
                    label="Title"
                    value={values.title}
                    error={errorFor(fieldErrors, "title")}
                    onChange={title => setValues(current => ({
                        ...current,
                        title,
                        slug: isNewProject && current.slug === suggestSlug(current.title) ? suggestSlug(title) : current.slug,
                    }))}
                />
                <div className="flex flex-col gap-1">
                    <TextField label="Slug" value={values.slug} onChange={setField("slug")} error={errorFor(fieldErrors, "slug")} hint="Used in the page address"/>
                    {slugChanged && (
                        <p role="status" className="text-xs text-amber-700">Changing the slug breaks links that use {savedSlug}.</p>
                    )}
                </div>
                <TextField label="Subtitle" value={values.subtitle} onChange={setField("subtitle")} error={errorFor(fieldErrors, "subtitle")}/>
                <TextField label="Sort order" type="number" value={values.sortOrderText} onChange={setField("sortOrderText")} error={errorFor(fieldErrors, "sortOrder")} hint="Lower numbers show first"/>
                <TextField label="Live website" type="url" value={values.liveUrl} onChange={setField("liveUrl")} error={errorFor(fieldErrors, "liveUrl")}/>
                <TextField label="GitHub repository" type="url" value={values.githubUrl} onChange={setField("githubUrl")} error={errorFor(fieldErrors, "githubUrl")}/>
            </div>
            <TextAreaField label="Description" value={values.description} onChange={setField("description")} error={errorFor(fieldErrors, "description")} rows={2}/>
            <TextAreaField label="Overview" value={values.overview} onChange={setField("overview")} error={errorFor(fieldErrors, "overview")} rows={5}/>
            <ImageField label="Cover image" value={values.coverImage} onChange={setField("coverImage")} error={errorFor(fieldErrors, "coverImage")}/>
            <TextAreaField label="Tech stack" value={values.techStackText} onChange={setField("techStackText")} error={errorFor(fieldErrors, "techStack")} hint="One technology per line"/>
            <CheckboxField label="In development" checked={values.inDevelopment} onChange={inDevelopment => setValues(current => ({ ...current, inDevelopment }))}/>

            <KeyFeaturesEditor keyFeatures={values.keyFeatures} fieldErrors={fieldErrors} onChange={setKeyFeatures}/>
            <WalkthroughEditor walkthrough={values.walkthrough} fieldErrors={fieldErrors} onChange={setWalkthrough}/>

            <FormError message={formError}/>
            <FormActions isSaving={isSaving} onCancel={onCancel}/>
        </form>
    );
}

function ListEditorHeader({ title, addLabel, onAdd }: { title: string, addLabel: string, onAdd: () => void }){
    return (
        <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
            <button type="button" onClick={onAdd} className="text-sm font-medium text-accent hover:underline">{addLabel}</button>
        </div>
    );
}

function RemoveButton({ label, onRemove }: { label: string, onRemove: () => void }){
    return <button type="button" onClick={onRemove} className="w-fit text-xs text-red-700 hover:underline">{label}</button>;
}

function KeyFeaturesEditor({ keyFeatures, fieldErrors, onChange }: { keyFeatures: KeyFeatureValues[], fieldErrors: FieldErrors, onChange: (keyFeatures: KeyFeatureValues[]) => void }){
    return (
        <fieldset className="flex flex-col gap-3">
            <ListEditorHeader title="Key features" addLabel="Add feature" onAdd={() => onChange([...keyFeatures, emptyKeyFeature()])}/>
            {keyFeatures.map((feature, index) => (
                <div key={index} className="rounded-xl border border-line p-4 flex flex-col gap-3">
                    <TextField label={`Feature ${index + 1} header`} value={feature.header} error={errorFor(fieldErrors, `keyFeatures.${index}.header`)}
                        onChange={header => onChange(replaceAt(keyFeatures, index, { ...feature, header }))}/>
                    <TextAreaField label={`Feature ${index + 1} body`} value={feature.body} rows={2} error={errorFor(fieldErrors, `keyFeatures.${index}.body`)}
                        onChange={body => onChange(replaceAt(keyFeatures, index, { ...feature, body }))}/>
                    <RemoveButton label={`Remove feature ${index + 1}`} onRemove={() => onChange(removeAt(keyFeatures, index))}/>
                </div>
            ))}
        </fieldset>
    );
}

function WalkthroughEditor({ walkthrough, fieldErrors, onChange }: { walkthrough: WalkthroughStepValues[], fieldErrors: FieldErrors, onChange: (walkthrough: WalkthroughStepValues[]) => void }){
    return (
        <fieldset className="flex flex-col gap-3">
            <ListEditorHeader title="Walkthrough" addLabel="Add step" onAdd={() => onChange([...walkthrough, emptyWalkthroughStep()])}/>
            {walkthrough.map((step, index) => {
                const updateStep = (changes: Partial<WalkthroughStepValues>) => onChange(replaceAt(walkthrough, index, { ...step, ...changes }));
                const stepLabel = `Step ${index + 1}`;
                return (
                    <div key={index} className="rounded-xl border border-line p-4 flex flex-col gap-3">
                        <div className="grid md:grid-cols-2 gap-3">
                            <TextField label={`${stepLabel} header`} value={step.header} error={errorFor(fieldErrors, `walkthrough.${index}.header`)} onChange={header => updateStep({ header })}/>
                            <TextField label={`${stepLabel} subheader`} value={step.subheader} error={errorFor(fieldErrors, `walkthrough.${index}.subheader`)} onChange={subheader => updateStep({ subheader })}/>
                        </div>
                        <TextAreaField label={`${stepLabel} description`} value={step.description} rows={3} error={errorFor(fieldErrors, `walkthrough.${index}.description`)} onChange={description => updateStep({ description })}/>
                        <ImageField label={`${stepLabel} image`} value={step.imagePath} error={errorFor(fieldErrors, `walkthrough.${index}.imagePath`)} onChange={imagePath => updateStep({ imagePath })}/>
                        <TextAreaField label={`${stepLabel} key terms`} value={step.keyTermsText} rows={2} hint="One term per line" error={errorFor(fieldErrors, `walkthrough.${index}.keyTerms`)} onChange={keyTermsText => updateStep({ keyTermsText })}/>
                        <RemoveButton label={`Remove step ${index + 1}`} onRemove={() => onChange(removeAt(walkthrough, index))}/>
                    </div>
                );
            })}
        </fieldset>
    );
}
