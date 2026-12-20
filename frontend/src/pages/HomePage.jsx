import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SynvoraMark } from '../components/SynvoraMark';
import { FileText, CheckSquare, Bot, GitFork, ArrowUpRight, ArrowRight, LayoutDashboard, CalendarDays, CircleCheck, Layers } from 'lucide-react';

const modules = [
  { title: 'Documents', description: 'Keep your team’s knowledge organized with searchable notes and files.', icon: FileText, color: 'violet' },
  { title: 'Task boards', description: 'Move work forward with priorities, owners, and clear deadlines.', icon: CheckSquare, color: 'blue' },
  { title: 'AI Studio', description: 'Turn meeting notes into actions and create useful summaries.', icon: Bot, color: 'pink' },
  { title: 'Workflows', description: 'Connect repeatable steps and keep track of each execution.', icon: GitFork, color: 'mint' }
];

function WorkspacePreview() {
  return <div className="sv-preview" aria-label="Illustrative workspace preview">
    <div className="sv-preview-bar"><div className="flex gap-1.5"><i/><i/><i/></div><span>Workspace overview</span><Layers size={15}/></div>
    <div className="sv-preview-body">
      <div className="sv-preview-side"><SynvoraMark className="h-8 w-8"/>{[LayoutDashboard, FileText, CheckSquare, Bot, GitFork].map((Icon, i) => <div key={i} className={i === 0 ? 'sv-preview-active' : ''}><Icon size={17}/></div>)}</div>
      <div className="sv-preview-main">
        <div className="sv-eyebrow">WORKSPACE / OVERVIEW</div>
        <h3>Team overview</h3><p>A clear view of your work.</p>
        <div className="sv-preview-stats">{[['Tasks','24'],['Documents','12'],['Workflows','4']].map(([label,value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
        <div className="sv-preview-list"><div className="flex items-center justify-between"><strong>Upcoming work</strong><CalendarDays size={15}/></div>
          {['Review project brief','Prepare sprint plan','Update team notes'].map((t,i) => <div className="sv-preview-row" key={t}><CircleCheck size={16}/><span>{t}</span><small>{['Today','Tomorrow','This week'][i]}</small></div>)}
        </div>
      </div>
    </div>
    <div className="sv-preview-caption">Illustrative workspace preview</div>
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
