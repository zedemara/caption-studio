import React, { useState } from 'react';
import { UploadPage } from './pages/UploadPage';
import { EditorPage } from './pages/EditorPage';
import type { Word, Project } from './types';
import { DEFAULT_PARAMS } from './types';

const PROJECTS_KEY = 'caption_studio_projects_v1';
const ACTIVE_KEY   = 'caption_studio_active_v1';

function loadProjects(): Project[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function persistProjects(projects: Project[]) {
  try { localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects)); } catch { /* quota */ }
}

const App: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>(() => loadProjects());
  const [activeId, setActiveId] = useState<string | null>(() => {
    const all    = loadProjects();
    const stored = localStorage.getItem(ACTIVE_KEY);
    return stored && all.some(p => p.id === stored) ? stored : (all[0]?.id ?? null);
  });

  const activeProject = projects.find(p => p.id === activeId) ?? null;

  const handleDone = (videoSrc: string, words: Word[], fps: number, durationInFrames: number, name: string) => {
    const id = `project_${Date.now()}`;
    const project: Project = {
      id, name,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      videoSrc, words, fps, durationInFrames,
      params: DEFAULT_PARAMS,
    };
    const next = [project, ...projects];
    setProjects(next);
    persistProjects(next);
    setActiveId(id);
    localStorage.setItem(ACTIVE_KEY, id);
  };

  const updateProject = (id: string, updates: Partial<Project>) => {
    const next = projects.map(p =>
      p.id === id ? { ...p, ...updates, updatedAt: Date.now() } : p
    );
    setProjects(next);
    persistProjects(next);
  };

  const selectProject = (id: string) => {
    setActiveId(id);
    localStorage.setItem(ACTIVE_KEY, id);
  };

  const deleteProject = (id: string) => {
    const next = projects.filter(p => p.id !== id);
    setProjects(next);
    persistProjects(next);
    if (activeId === id) {
      const nextId = next[0]?.id ?? null;
      setActiveId(nextId);
      if (nextId) localStorage.setItem(ACTIVE_KEY, nextId);
      else localStorage.removeItem(ACTIVE_KEY);
    }
  };

  const handleNewVideo = () => {
    setActiveId(null);
    localStorage.removeItem(ACTIVE_KEY);
  };

  if (!activeProject) {
    return (
      <UploadPage
        onDone={handleDone}
        onBack={projects.length > 0 ? () => selectProject(projects[0].id) : undefined}
      />
    );
  }

  return (
    <EditorPage
      key={activeId!}
      project={activeProject}
      projects={projects}
      onProjectUpdate={updates => updateProject(activeId!, updates)}
      onSelectProject={selectProject}
      onDeleteProject={deleteProject}
      onNewVideo={handleNewVideo}
    />
  );
};

export default App;
