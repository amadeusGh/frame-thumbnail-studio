import { beforeEach, describe, expect, it } from 'vitest';
import {
  deleteProjectRecord,
  loadProjects,
  normalizeProject,
  saveProjectRecord,
  sortProjects,
} from '../../src/lib/storage';

function makeDoc(text = 'Hello') {
  return {
    background: { type: 'solid', color: '#101010' },
    layers: [{ type: 'text', text, x: 0, y: 0, w: 400, h: 120 }],
  };
}

beforeEach(() => {
  localStorage.clear();
});

describe('project records', () => {
  it('rejects records without a valid document', () => {
    expect(normalizeProject(null)).toBeNull();
    expect(normalizeProject({ name: 'Empty', doc: null })).toBeNull();
  });

  it('normalizes names, documents and thumbnails', () => {
    const project = normalizeProject({
      id: 'project-1',
      name: '  My cover  ',
      doc: makeDoc(),
      thumb: 'data:image/webp;base64,abc',
      updatedAt: 100,
    });
    expect(project.name).toBe('My cover');
    expect(project.doc.layers).toHaveLength(1);
    expect(project.thumb).toBe('data:image/webp;base64,abc');
    expect(project.createdAt).toBe(100);
  });

  it('drops non-image thumbnails and fills a missing name', () => {
    const project = normalizeProject({ name: '   ', doc: makeDoc(), thumb: 'javascript:alert(1)' });
    expect(project.name).toBe('Untitled project');
    expect(project.thumb).toBe('');
  });

  it('sorts by most recently updated without mutating the input', () => {
    const projects = [
      { id: 'a', updatedAt: 10 },
      { id: 'b', updatedAt: 30 },
      { id: 'c', updatedAt: 20 },
    ];
    expect(sortProjects(projects).map((item) => item.id)).toEqual(['b', 'c', 'a']);
    expect(projects.map((item) => item.id)).toEqual(['a', 'b', 'c']);
  });

  it('saves, loads and deletes project snapshots', async () => {
    const first = await saveProjectRecord({
      id: 'test-project-1',
      name: 'First',
      doc: makeDoc('One'),
      updatedAt: 10,
    });
    const second = await saveProjectRecord({
      id: 'test-project-2',
      name: 'Second',
      doc: makeDoc('Two'),
      updatedAt: 20,
    });
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();

    const stored = await loadProjects();
    expect(stored.map((item) => item.name)).toEqual(['Second', 'First']);

    await deleteProjectRecord('test-project-1');
    await deleteProjectRecord('test-project-2');
    expect(await loadProjects()).toEqual([]);
  });
});
