'use client'
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import { ApiRequestError, publicApi } from '@/lib/apiClient';
import { useApiResource } from '@/lib/useApiResource';
import LoadError from '../components/LoadError';
import HeroSection from './components/HeroSection';
import MainContent from './components/MainContent';
import SideBar from './components/SideBar';

function ProjectNotFound(){
    return (
        <div className="max-w-6xl mx-auto px-6 pt-36 pb-24 text-center">
            <title>Project not found | Hao Lin</title>
            <h1 className="font-display text-3xl font-semibold text-ink">Project not found</h1>
            <p className="mt-4 text-ink-soft">This project does not exist or has been removed.</p>
            <Link href="/home" className="button-primary mt-8">Back to Home Page</Link>
        </div>
    );
}

export function ProjectPagePlaceholder(){
    return (
        <div data-testid="project-page-placeholder" className="max-w-6xl mx-auto px-6 pt-32 pb-16 grid md:grid-cols-2 gap-12 animate-pulse">
            <div className="space-y-4">
                <div className="h-3 w-32 rounded bg-chip"></div>
                <div className="h-10 w-64 rounded bg-chip"></div>
                <div className="h-4 w-full rounded bg-chip"></div>
                <div className="h-4 w-5/6 rounded bg-chip"></div>
            </div>
            <div className="h-64 rounded-2xl bg-panel"></div>
        </div>
    );
}

/** Reads ?slug= and shows that project. Lives inside a Suspense boundary because it reads the query string. */
export default function ProjectPageContent(){
    const slug = useSearchParams().get("slug") ?? "";
    const loadProject = useCallback(
        () => (slug ? publicApi.fetchProject(slug) : Promise.reject(new ApiRequestError(404, "not_found", "No project slug given"))),
        [slug]
    );
    const project = useApiResource(loadProject);

    if (project.status === "loading")
        return <ProjectPagePlaceholder/>;
    if (project.status === "error" && project.error.code === "not_found")
        return <ProjectNotFound/>;
    if (project.status === "error")
        return (
            <div className="max-w-6xl mx-auto px-6 pt-32 pb-24">
                <LoadError message="This project could not be loaded right now." onRetry={project.reload}/>
            </div>
        );

    const { data } = project;
    return (
        <>
            <title>{`${data.title} | Hao Lin`}</title>
            <HeroSection project={data}/>
            <div className="max-w-6xl mx-auto px-6 py-20 grid gap-12">
                <MainContent overview={data.overview} keyFeatures={data.keyFeatures} walkthrough={data.walkthrough}/>
                <SideBar techStack={data.techStack}/>
            </div>
        </>
    );
}
