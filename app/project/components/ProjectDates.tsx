'use client'
import { useEffect, useState } from 'react';
import { formatDate } from '@/lib/formatDate';
import { fetchLatestCommitDate, parseGithubRepo } from '@/lib/githubCommits';

export default function ProjectDates({ updatedAt, githubUrl }: { updatedAt: string, githubUrl?: string }){
    const [commitDate, setCommitDate] = useState<{ repo: string, date: string }>();
    const repo = parseGithubRepo(githubUrl);

    useEffect(() => {
        let isCurrent = true;
        fetchLatestCommitDate(repo).then(date => {
            if (isCurrent && repo && date)
                setCommitDate({ repo, date });
        });
        return () => { isCurrent = false; };
    }, [repo]);

    const codeCommitDate = commitDate && commitDate.repo === repo ? commitDate.date : undefined;

    return (
        <div className="mt-6 font-mono text-xs text-ink-muted space-y-1">
            <p>Last page edit {formatDate(updatedAt)}</p>
            {codeCommitDate && <p>Last github commit {formatDate(codeCommitDate)}</p>}
        </div>
    );
}
