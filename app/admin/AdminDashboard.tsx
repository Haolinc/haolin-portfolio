'use client'
import Link from 'next/link';
import { useState } from 'react';
import { adminApi } from '@/lib/apiClient';
import { useApiResource } from '@/lib/useApiResource';
import ImagesPanel from './images/ImagesPanel';
import ProjectsPanel from './projects/ProjectsPanel';
import TimelinePanel from './timeline/TimelinePanel';

const TABS = [
    { id: "timeline", label: "Timeline" },
    { id: "projects", label: "Projects" },
    { id: "images", label: "Images" },
] as const;

type TabId = typeof TABS[number]["id"];

function SessionBadge(){
    const session = useApiResource(adminApi.fetchSession);
    if (session.status === "loading")
        return <span className="text-xs text-ink-muted">Checking sign in...</span>;
    if (session.status === "error")
        return <span role="alert" className="text-xs text-red-700">{session.error.message}</span>;
    return <span className="text-xs text-ink-soft">Signed in as {session.data.email}</span>;
}

export default function AdminDashboard(){
    const [activeTab, setActiveTab] = useState<TabId>("timeline");

    return (
        <div className="min-h-screen">
            <header className="border-b border-line bg-canvas/80 backdrop-blur-xl">
                <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <Link href="/home" className="font-mono text-sm text-accent hover:underline">← Site</Link>
                        <h1 className="font-display text-lg font-semibold text-ink">Admin</h1>
                    </div>
                    <SessionBadge/>
                </div>
            </header>
            <main className="max-w-5xl mx-auto px-6 py-10 flex flex-col gap-8">
                <div role="tablist" aria-label="Content type" className="flex gap-2 border-b border-line">
                    {TABS.map(tab => (
                        <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={"px-4 py-2 text-sm font-medium -mb-px border-b-2 " + (activeTab === tab.id ? "border-accent text-accent" : "border-transparent text-ink-soft hover:text-ink")}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
                <div role="tabpanel">
                    {activeTab === "timeline" && <TimelinePanel/>}
                    {activeTab === "projects" && <ProjectsPanel/>}
                    {activeTab === "images" && <ImagesPanel/>}
                </div>
            </main>
        </div>
    );
}
