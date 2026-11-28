// Looks up a project's latest GitHub commit date in the browser.

/** "https://github.com/Haolinc/job-tracker" gives "Haolinc/job-tracker". */
export function parseGithubRepo(githubUrl?: string): string | undefined {
    const match = githubUrl?.match(/github\.com\/([^/]+)\/([^/#?]+)/);
    if (!match)
        return undefined;
    return `${match[1]}/${match[2].replace(/\.git$/, "")}`;
}

/** Date (YYYY-MM-DD) of the latest commit on the repo's default branch, or undefined if it cannot be found. */
export async function fetchLatestCommitDate(repo?: string): Promise<string | undefined> {
    if (!repo)
        return undefined;
    try {
        const response = await fetch(`https://api.github.com/repos/${repo}/commits?per_page=1`);
        if (!response.ok)
            return undefined;
        const commits = await response.json();
        const date: string | undefined = commits?.[0]?.commit?.committer?.date;
        return date?.slice(0, 10);
    } catch {
        return undefined;
    }
}
