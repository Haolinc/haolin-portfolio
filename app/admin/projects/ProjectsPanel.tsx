'use client'
import { useState } from 'react';
import type { Project, ProjectSummary } from '@/shared/contentTypes';
import { adminApi, ApiRequestError } from '@/lib/apiClient';
import { projectPageHref } from '@/lib/sitePaths';
import { useApiResource } from '@/lib/useApiResource';
import { FormError } from '../components/FormFields';
import { confirmDelete, ListPanelBody, ListPanelHeader, RowActions } from '../components/ListPanel';
import ProjectForm from './ProjectForm';
import { emptyProjectFormValues, projectToFormValues } from './projectFormValues';

type Editing = { mode: "closed" } | { mode: "create" } | { mode: "edit", project: Project };

function nextSortOrder(projects: ProjectSummary[]): number {
    return projects.reduce((highest, project) => Math.max(highest, project.sortOrder + 1), 0);
}

function messageFor(error: unknown, fallback: string): string {
    return error instanceof ApiRequestError ? error.message : fallback;
}

export default function ProjectsPanel(){
    const projects = useApiResource(adminApi.fetchProjectSummaries);
    const [editing, setEditing] = useState<Editing>({ mode: "closed" });
    const [actionError, setActionError] = useState<string>();

    const closeAndReload = () => {
        setEditing({ mode: "closed" });
        projects.reload();
    };

    // Summaries leave out the long fields, so load the full project before editing.
    async function startEditing(summary: ProjectSummary){
        setActionError(undefined);
        try {
            setEditing({ mode: "edit", project: await adminApi.fetchProject(summary.slug) });
        } catch (error) {
            setActionError(messageFor(error, "Could not open the project."));
        }
    }

    async function deleteProject(summary: ProjectSummary){
        if (!confirmDelete(summary.title))
            return;
        setActionError(undefined);
        try {
            await adminApi.deleteProject(summary.id);
            if (editing.mode === "edit" && editing.project.id === summary.id)
                setEditing({ mode: "closed" });
            projects.reload();
        } catch (error) {
            setActionError(messageFor(error, "Delete failed."));
        }
    }

    return (
        <section className="flex flex-col gap-6">
            <ListPanelHeader title="Projects" addLabel="Add project" onAdd={() => setEditing({ mode: "create" })}/>
            {editing.mode === "create" && (
                <ProjectForm
                    initialValues={emptyProjectFormValues(projects.status === "success" ? nextSortOrder(projects.data) : 0)}
                    save={adminApi.createProject}
                    onSaved={closeAndReload}
                    onCancel={() => setEditing({ mode: "closed" })}
                />
            )}
            <FormError message={actionError}/>
            <ListPanelBody resource={projects} emptyMessage="No projects yet." onRetry={projects.reload}>
                {summaries => (
                    <ul className="flex flex-col gap-3">
                        {summaries.map(summary => (
                            <li key={summary.id} className="flex flex-col gap-3">
                                <div className="glass-card rounded-xl p-4 flex items-center justify-between gap-4">
                                    <div>
                                        <p className="font-medium text-ink">{summary.title}</p>
                                        <a href={projectPageHref(summary.slug)} target="_blank" rel="noopener noreferrer" className="font-mono text-xs text-accent hover:underline">
                                            {projectPageHref(summary.slug)}
                                        </a>
                                    </div>
                                    <RowActions itemName={summary.title} onEdit={() => startEditing(summary)} onDelete={() => deleteProject(summary)}/>
                                </div>
                                {editing.mode === "edit" && editing.project.id === summary.id && (
                                    <ProjectForm
                                        initialValues={projectToFormValues(editing.project)}
                                        savedSlug={editing.project.slug}
                                        save={input => adminApi.updateProject(summary.id, input)}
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
