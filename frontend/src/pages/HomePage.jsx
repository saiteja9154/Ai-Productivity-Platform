import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SynvoraMark } from '../components/SynvoraMark';
import { SynvoraRibbon } from '../components/SynvoraRibbon';
import { FileText, CheckSquare, Bot, GitFork, ArrowRight, Sparkles } from 'lucide-react';

const modules = [
  { title: 'Documents', description: 'Keep your team’s knowledge organized with searchable notes and files.', icon: FileText, color: 'violet' },
  { title: 'Task boards', description: 'Move work forward with priorities, owners, and clear deadlines.', icon: CheckSquare, color: 'blue' },
  { title: 'AI Studio', description: 'Turn meeting notes into actions and create useful summaries.', icon: Bot, color: 'pink' },
  { title: 'Workflows', description: 'Connect repeatable steps and keep track of each execution.', icon: GitFork, color: 'mint' }
];

function WorkspacePreview() {
  return <div className="sv-art" role="img" aria-label="Synvora connects documents, tasks, AI and workflows in one workspace">
    <div className="sv-art-glow"/>
    <svg className="sv-art-orbits" viewBox="0 0 600 480" aria-hidden="true">
      <defs><linearGradient id="sv-orbit-gradient" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#a48aff" stopOpacity=".18"/><stop offset=".5" stopColor="#8b6cff" stopOpacity=".85"/><stop offset="1" stopColor="#63c9ff" stopOpacity=".25"/></linearGradient></defs>
      <g fill="none" stroke="url(#sv-orbit-gradient)"><ellipse cx="300" cy="240" rx="244" ry="112" transform="rotate(-24 300 240)"/><ellipse cx="300" cy="240" rx="244" ry="112" transform="rotate(24 300 240)"/><circle cx="300" cy="240" r="151" strokeDasharray="3 7"/></g>
      <g fill="#a88bff"><circle cx="92" cy="299" r="4"/><circle cx="492" cy="150" r="4"/><circle cx="413" cy="353" r="3"/></g>
    </svg>
    <div className="sv-art-ribbon"><SynvoraRibbon className="sv-hero-ribbon"/></div>
    {[{Icon:FileText, label:'Documents', pos:'docs'}, {Icon:CheckSquare, label:'Tasks', pos:'tasks'}, {Icon:Bot, label:'AI Studio', pos:'ai'}, {Icon:GitFork, label:'Workflows', pos:'flows'}].map(({Icon,label,pos}) =>
      <div className={'sv-art-node '+pos} key={pos}><span><Icon size={20}/></span>{label}</div>)}
    <Sparkles className="sv-art-spark" size={22} aria-hidden="true"/>
  </div>;
}

export function HomePage() {
  const { isAuthenticated } = useAuth();
  return <main className="sv-home">
    <section className="sv-hero">
      <div className="sv-hero-copy">
        <div className="sv-kicker"><span/> Intelligent workspace</div>
        <h1>Bring your work<br/><em>into focus.</em></h1>
        <p>Synvora brings documents, tasks, and workflows together in one thoughtful workspace for your team.</p>
        <div className="flex flex-wrap gap-3 mt-7">
          <Link className="sv-cta" to={isAuthenticated ? '/dashboard' : '/signup'}>{isAuthenticated ? 'Open workspace' : 'Get started'} <ArrowRight size={17}/></Link>
          <Link className="sv-secondary" to={isAuthenticated ? '/tasks' : '/login'}>{isAuthenticated ? 'View tasks' : 'Sign in'}</Link>
        </div>
      </div>
      <WorkspacePreview/>
    </section>
    <section className="sv-modules">
      <div className="sv-eyebrow">EXPLORE SYNVORA</div>
      <h2>One workspace, four ways to work.</h2>
      <p>Everything your team needs to organize knowledge and move projects forward.</p>
      <div className="sv-module-grid">{modules.map(({title,description,icon:Icon,color}) => <article className="sv-module" key={title}><div className={'sv-icon '+color}><Icon size={21}/></div><h3>{title}</h3><p>{description}</p></article>)}</div>
    </section>
    <footer className="sv-footer"><div className="flex items-center gap-2"><SynvoraMark className="h-6 w-6"/> <strong>Synvora</strong></div><span>© {new Date().getFullYear()} Synvora</span></footer>
  </main>;
}

export default HomePage;
