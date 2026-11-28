'use client'
import { FiCheckCircle } from 'react-icons/fi';
import type { TimelineEntry } from '@/shared/contentTypes';
import { publicApi } from '@/lib/apiClient';
import { useApiResource } from '@/lib/useApiResource';
import LoadError from '../../components/LoadError';

function TimelineCard({ entry }: { entry: TimelineEntry }){
    return (
        <div className="relative">
            <div className="absolute -left-8 sm:-left-10 top-6 w-6 h-6 rounded-full bg-accent/15 flex items-center justify-center">
                <span className="w-2 h-2 rounded-full bg-accent"></span>
            </div>
            <div className="glass-card rounded-2xl p-6 flex flex-col gap-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                    <div>
                        <h3 className="font-display text-xl font-semibold text-ink">{entry.title}</h3>
                        <p className="text-sm font-medium text-accent">{`${entry.company} • ${entry.location}`}</p>
                    </div>
                    <span className="w-fit px-3 py-1 rounded-full bg-chip font-mono text-xs text-ink-soft">{entry.dateRange}</span>
                </div>
                <ul className="flex flex-col gap-3 text-sm leading-relaxed text-ink-soft">
                    {
                        entry.duties.map(duty =>
                            <li key={duty} className="flex items-start gap-3">
                                <FiCheckCircle className="text-accent shrink-0 mt-1" size={16}/>
                                <span>{duty}</span>
                            </li>
                        )
                    }
                </ul>
                <div className="flex flex-wrap gap-1.5">
                    {
                        entry.skills.map(skill =>
                            <span key={skill} className="tech-chip">{skill}</span>
                        )
                    }
                </div>
            </div>
        </div>
    );
}

function PlaceholderCard(){
    return (
        <div data-testid="timeline-placeholder" className="glass-card rounded-2xl p-6 space-y-3 animate-pulse">
            <div className="h-5 w-56 rounded bg-chip"></div>
            <div className="h-3 w-40 rounded bg-chip"></div>
            <div className="h-3 w-full rounded bg-chip"></div>
            <div className="h-3 w-5/6 rounded bg-chip"></div>
        </div>
    );
}

export default function TimelineSection(){
    const timeline = useApiResource(publicApi.fetchTimeline);

    return <section id="timeline" className="py-16 md:py-20 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-6">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-ink mb-2">Experience</h2>
            <p className="text-sm text-ink-soft mb-10">Professional history and independent works.</p>
            {timeline.status === "error" && (
                <LoadError message="Experience could not be loaded right now." onRetry={timeline.reload}/>
            )}
            {timeline.status !== "error" && (
                <div className="relative flex flex-col gap-10 pl-8 sm:pl-10">
                    {/* spine */}
                    <div className="absolute left-2.5 sm:left-3 top-3 bottom-3 w-0.5 bg-line"></div>
                    {timeline.status === "loading" && <><PlaceholderCard/><PlaceholderCard/></>}
                    {timeline.status === "success" && timeline.data.map(entry =>
                        <TimelineCard key={entry.id} entry={entry}/>
                    )}
                </div>
            )}
        </div>
    </section>
}
