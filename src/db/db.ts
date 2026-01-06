import Dexie, { Table } from 'dexie';
import { Language, Path, Sentence, DailyStats, SeenWord } from '../types';

export class AppDatabase extends Dexie {
  languages!: Table<Language>;
  paths!: Table<Path>;
  sentences!: Table<Sentence>;
  stats!: Table<DailyStats>;
  seenWords!: Table<SeenWord>;

  constructor() {
    super('SentencePathsLiteDB');
    this.version(1).stores({
      languages: 'id, name',
      paths: 'id, languageId, title',
      sentences: '++id, pathId, [pathId+ordinal]', // Compound index is CRITICAL for fetching ranges
      stats: '++id, [date+pathId]',
      seenWords: '++id, [languageId+word]'
    });
  }
}

export const db = new AppDatabase();