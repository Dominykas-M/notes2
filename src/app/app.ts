import { Component, Injector, afterNextRender, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Note, NotesService } from './notes.service';

@Component({
  selector: 'app-root',
  imports: [FormsModule, DatePipe],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly notesService = inject(NotesService);
  private readonly injector = inject(Injector);
  protected title = '';
  protected text = '';
  protected error = '';

  // only one note can be edited at a time
  protected readonly editingId = signal<string | null>(null);
  protected editTitle = '';
  protected editText = '';
  protected editError = '';

  protected add(): void {
    const title = this.title.trim();
    const text = this.text.trim();
    if (!title && !text) {
      this.error = 'Write a title or some text first.';
      return;
    }
    this.error = '';
    this.notesService.addNote(title, text); // not awaited: offline writes resolve only after reconnecting
    this.title = '';
    this.text = '';
  }

  protected startEdit(note: Note): void {
    this.editingId.set(note.id);
    this.editTitle = note.title;
    this.editText = note.text;
    this.editError = '';
    afterNextRender(() => document.getElementById('edit-title')?.focus(), { injector: this.injector });
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
  }

  protected saveEdit(): void {
    const id = this.editingId();
    const title = this.editTitle.trim();
    const text = this.editText.trim();
    if (!id) return;
    if (!title && !text) {
      this.editError = 'A note needs a title or some text.';
      return;
    }
    this.notesService.updateNote(id, { title, text });
    this.editingId.set(null);
  }
}
