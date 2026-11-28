import { Suspense } from 'react';
import TopNavigation from './components/TopNavigation';
import ProjectPageContent, { ProjectPagePlaceholder } from './ProjectPageContent';

// One static page serves every project, so projects added in the admin need no rebuild.
export default function ProjectPage() {
    return (
        <div className="min-h-screen">
            <TopNavigation/>
            <Suspense fallback={<ProjectPagePlaceholder/>}>
                <ProjectPageContent/>
            </Suspense>
        </div>
    );
}
