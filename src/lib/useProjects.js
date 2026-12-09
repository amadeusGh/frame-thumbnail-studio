import { useCallback, useEffect, useRef, useState } from 'react';
import { generateTemplateThumb, uid } from './editor';
import { deleteProjectRecord, loadProjects, saveProjectRecord, sortProjects } from './storage';

function cloneDoc(doc) {
  try {
    return structuredClone(doc);
  } catch {
    return JSON.parse(JSON.stringify(doc));
  }
}

async function thumbnailFor(doc) {
  try {
    return await generateTemplateThumb(doc);
  } catch {
    return '';
  }
}

/** Loads and manages the named project snapshots kept in this browser. */
export function useProjects({ notify }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const projectsRef = useRef(projects);
  projectsRef.current = projects;

  useEffect(() => {
    let cancelled = false;
    loadProjects().then((stored) => {
      if (cancelled) return;
      setProjects(stored);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Listen for cross-tab storage changes
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === 'frame.projects.v1' || event.newValue === event.oldValue) return;
      loadProjects().then((stored) => {
        setProjects(stored);
      });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const saveAs = useCallback(
    async (name, doc) => {
      const trimmed = String(name || '')
        .trim()
        .slice(0, 60);
      if (!trimmed) throw new Error('Enter a project name');
      const now = Date.now();
      const snapshot = cloneDoc(doc);
      const project = {
        id: uid(),
        name: trimmed,
        doc: snapshot,
        thumb: await thumbnailFor(snapshot),
        createdAt: now,
        updatedAt: now,
      };
      const saved = await saveProjectRecord(project);
      if (!saved) {
        throw new Error('Storage is full — delete a project or save a project file');
      }
      setProjects((current) =>
        sortProjects([saved, ...current.filter((item) => item.id !== saved.id)]),
      );
      notify(`Project “${saved.name}” saved`);
      return saved;
    },
    [notify],
  );

  const rename = useCallback(
    async (id, name) => {
      const trimmed = String(name || '')
        .trim()
        .slice(0, 60);
      if (!trimmed) return false;
      const previous = projectsRef.current;
      const target = previous.find((project) => project.id === id);
      if (!target) return false;
      const next = { ...target, name: trimmed, updatedAt: Date.now() };
      setProjects((current) => sortProjects(current.map((item) => (item.id === id ? next : item))));
      const saved = await saveProjectRecord(next);
      if (!saved) {
        setProjects(previous);
        notify('Could not rename project');
        return false;
      }
      notify(`Renamed to “${trimmed}”`);
      return true;
    },
    [notify],
  );

  const duplicate = useCallback(
    async (id) => {
      const target = projectsRef.current.find((project) => project.id === id);
      if (!target) return null;
      const now = Date.now();
      const copy = {
        ...target,
        id: uid(),
        name: `${target.name} copy`.slice(0, 60),
        doc: cloneDoc(target.doc),
        createdAt: now,
        updatedAt: now,
      };
      const saved = await saveProjectRecord(copy);
      if (!saved) {
        notify('Storage is full — delete a project first');
        return null;
      }
      setProjects((current) => sortProjects([saved, ...current]));
      notify(`Duplicated “${target.name}”`);
      return saved;
    },
    [notify],
  );

  const remove = useCallback(
    async (id) => {
      const previous = projectsRef.current;
      const target = previous.find((project) => project.id === id);
      setProjects((current) => current.filter((project) => project.id !== id));
      const ok = await deleteProjectRecord(id);
      if (!ok) {
        setProjects(previous);
        notify('Could not delete project');
        return false;
      }
      notify(target ? `Deleted “${target.name}”` : 'Project deleted');
      return true;
    },
    [notify],
  );

  return { projects, loading, saveAs, rename, duplicate, remove };
}
