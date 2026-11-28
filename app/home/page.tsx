import Header from './components/Header'
import HeroSection from './components/HeroSection';
import ProjectSection from './components/ProjectSection';
import TimelineSection from './components/TimelineSection';
import ContactSection from './components/ContactSection';

export default function Portfolio() {
    return (
        <div className="min-h-screen">
            <Header/>
            <HeroSection/>
            <ProjectSection/>
            <TimelineSection/>
            <ContactSection/>
        </div>
    );
}
