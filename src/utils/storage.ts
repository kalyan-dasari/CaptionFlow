import { Project } from '../types';

const DB_NAME = 'CaptionFlowDB';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_AUDIO = 'audioBlobs';

/**
 * Initializes IndexedDB for CaptionFlow
 */
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_AUDIO)) {
        db.createObjectStore(STORE_AUDIO, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Retrieves all saved projects ordered by latest updated
 */
export async function getAllProjects(): Promise<Project[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const store = tx.objectStore(STORE_PROJECTS);
      const request = store.getAll();

      request.onsuccess = () => {
        const projects = (request.result as Project[]) || [];
        projects.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        resolve(projects);
      };
      request.onerror = () => reject(request.error);
    });
  } catch {
    // Fallback to localStorage if IndexedDB is blocked
    try {
      const local = localStorage.getItem('captionflow_projects');
      if (local) {
        const parsed = JSON.parse(local) as Project[];
        parsed.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        return parsed;
      }
    } catch {}
    return [];
  }
}

/**
 * Saves or updates a project in database
 */
export async function saveProject(project: Project, audioBlob?: Blob): Promise<void> {
  project.updatedAt = new Date().toISOString();
  
  try {
    const db = await openDB();
    const tx = db.transaction([STORE_PROJECTS, STORE_AUDIO], 'readwrite');
    
    // Save project metadata & captions
    const projStore = tx.objectStore(STORE_PROJECTS);
    projStore.put(project);

    // Save audio blob if provided
    if (audioBlob) {
      const audioStore = tx.objectStore(STORE_AUDIO);
      audioStore.put({ id: project.id, blob: audioBlob });
    }

    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback to localStorage for project data
    try {
      const existing = await getAllProjects();
      const idx = existing.findIndex((p) => p.id === project.id);
      if (idx >= 0) {
        existing[idx] = project;
      } else {
        existing.unshift(project);
      }
      localStorage.setItem('captionflow_projects', JSON.stringify(existing));
    } catch {}
  }
}

/**
 * Retrieves audio blob for a project
 */
export async function getProjectAudioBlob(projectId: string): Promise<Blob | null> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_AUDIO, 'readonly');
      const store = tx.objectStore(STORE_AUDIO);
      const request = store.get(projectId);

      request.onsuccess = () => {
        if (request.result && request.result.blob) {
          resolve(request.result.blob);
        } else {
          resolve(null);
        }
      };
      request.onerror = () => reject(request.error);
    });
  } catch {
    return null;
  }
}

/**
 * Deletes a project and its associated audio
 */
export async function deleteProject(projectId: string): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction([STORE_PROJECTS, STORE_AUDIO], 'readwrite');
    tx.objectStore(STORE_PROJECTS).delete(projectId);
    tx.objectStore(STORE_AUDIO).delete(projectId);

    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      const existing = await getAllProjects();
      const filtered = existing.filter((p) => p.id !== projectId);
      localStorage.setItem('captionflow_projects', JSON.stringify(filtered));
    } catch {}
  }
}
