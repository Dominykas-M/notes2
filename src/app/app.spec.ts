import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { App } from './app';
import { Note, NotesService } from './notes.service';

class FakeNotesService {
  notes = signal<Note[]>([]);
  loading = signal(false);
  error = signal('');
  offline = signal(false);
  addNote = vi.fn(async () => {});
  updateNote = vi.fn(async () => {});
  deleteNote = vi.fn(async () => {});
}

const note = (id: string, title: string, text = ''): Note =>
  ({ id, title, text, completed: false, createdAt: 1 });

describe('Notes app', () => {
  async function setup(notes: Note[] = []) {
    const service = new FakeNotesService();
    service.notes.set(notes);
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [{ provide: NotesService, useValue: service }],
    }).compileComponents();
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const stable = async () => { await fixture.whenStable(); await fixture.whenStable(); }; // ngModel writes a tick later
    const type = async (selector: string, value: string) => {
      const input = el.querySelector<HTMLInputElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      await stable();
    };
    const click = async (label: string, root: ParentNode = el) => {
      [...root.querySelectorAll('button')].find(b => b.textContent!.trim() === label)!.click();
      await stable();
    };
    return { service, el, type, click, stable, cards: () => [...el.querySelectorAll('.note')] };
  }

  it('shows loading, empty state and errors', async () => {
    const { service, el, stable } = await setup();
    expect(el.querySelector('.empty')?.textContent).toContain('No notes yet');
    service.loading.set(true);
    service.error.set('Permission denied: check your database rules.');
    await stable();
    expect(el.querySelector('.empty')?.textContent).toContain('Loading');
    expect(el.querySelector('.banner-error')?.textContent).toContain('Permission denied');
  });

  it('adds trimmed notes and rejects blank ones', async () => {
    const { service, el, type, click } = await setup();
    await click('Add');
    expect(service.addNote).not.toHaveBeenCalled();
    expect(el.querySelector('.error')?.textContent).toContain('Write a title');

    await type('#note-title', '  Hi  ');
    await type('#note-text', 'line1\nline2 ');
    await click('Add');
    expect(service.addNote).toHaveBeenCalledWith('Hi', 'line1\nline2');
    expect(el.querySelector<HTMLInputElement>('#note-title')!.value).toBe('');
  });

  it('renders user text as text, toggles completed and deletes', async () => {
    const { service, cards, click, stable } = await setup([note('a', '<img src=x onerror=alert(1)>')]);
    expect(cards()[0].querySelector('h3')?.textContent).toBe('<img src=x onerror=alert(1)>');
    expect(cards()[0].querySelector('img')).toBeNull();

    cards()[0].querySelector<HTMLInputElement>('input[type=checkbox]')!.click();
    await stable();
    expect(service.updateNote).toHaveBeenCalledWith('a', { completed: true });

    await click('Delete', cards()[0]);
    expect(service.deleteNote).toHaveBeenCalledWith('a');
  });

  it('edits one note at a time, trims, rejects empty, Escape cancels', async () => {
    const { service, el, type, click, cards, stable } = await setup([note('a', 'A', 'text a'), note('b', 'B')]);

    await click('Edit', cards()[0]);
    expect(el.querySelector<HTMLInputElement>('#edit-title')!.value).toBe('A');
    expect(el.querySelector<HTMLTextAreaElement>('#edit-text')!.value).toBe('text a');

    await click('Edit', cards()[1]);
    expect(el.querySelectorAll('.edit-form').length).toBe(1);
    expect(el.querySelector<HTMLInputElement>('#edit-title')!.value).toBe('B');

    await type('#edit-title', '   ');
    await click('Save');
    expect(service.updateNote).not.toHaveBeenCalled();
    expect(el.querySelector('.edit-form .error')?.textContent).toContain('needs a title');

    await type('#edit-title', '  New B ');
    await click('Save');
    expect(service.updateNote).toHaveBeenCalledWith('b', { title: 'New B', text: '' });
    expect(el.querySelector('.edit-form')).toBeNull();

    await click('Edit', cards()[0]);
    el.querySelector('#edit-title')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await stable();
    expect(el.querySelector('.edit-form')).toBeNull();
    expect(service.updateNote).toHaveBeenCalledTimes(1);
  });
});
