import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { onValue, push, ref, remove, serverTimestamp, set, update } from 'firebase/database';
import { db } from './firebase';

export interface Note {
  id: string;
  title: string;
  text: string;
  completed: boolean;
  createdAt: number;
  updatedAt?: number;
}

const TASKS = 'tasks';

@Injectable({ providedIn: 'root' })
export class NotesService {
  readonly notes = signal<Note[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly offline = signal(false);

  constructor() {
    const stopNotes = onValue(
      ref(db, TASKS),
      snapshot => {
        const data: Record<string, Omit<Note, 'id'>> = snapshot.val() ?? {};
        this.notes.set(
          Object.entries(data)
            .map(([id, note]) => ({ ...note, id }))
            .sort((a, b) => b.createdAt - a.createdAt),
        );
        this.loading.set(false);
      },
      err => this.fail(err),
    );
    const stopConnected = onValue(ref(db, '.info/connected'), snapshot => this.offline.set(snapshot.val() === false));

    const stop = () => { stopNotes(); stopConnected(); };
    inject(DestroyRef).onDestroy(stop);
    addEventListener('pagehide', stop);
  }

  addNote(title: string, text: string): Promise<void> {
    const note = { title, text, completed: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
    return this.run(set(push(ref(db, TASKS)), note));
  }

  updateNote(id: string, changes: Partial<Pick<Note, 'title' | 'text' | 'completed'>>): Promise<void> {
    return this.run(update(ref(db, `${TASKS}/${id}`), { ...changes, updatedAt: serverTimestamp() }));
  }

  deleteNote(id: string): Promise<void> {
    return this.run(remove(ref(db, `${TASKS}/${id}`)));
  }

  private run(write: Promise<void>): Promise<void> {
    this.error.set('');
    return write.catch(err => this.fail(err));
  }

  private fail(err: Error): void {
    this.loading.set(false);
    this.error.set(err.message.includes('permission_denied')
      ? 'Permission denied: check your database rules.'
      : `Something went wrong: ${err.message}`);
  }
}
