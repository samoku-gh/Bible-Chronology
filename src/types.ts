export type Precision = 'exact' | 'approx' | 'before' | 'after' | 'range';
export type EventTier = 'major' | 'minor';

export interface Era {
  id: string;
  name: string;
  rangeLabel: string;
  yearStart: number;
  yearEnd: number;
  color: string;
}

export interface TimelineEvent {
  id: string;
  eraId: string;
  dateLabel: string;
  yearStart: number;
  yearEnd?: number;
  precision: Precision;
  tier: EventTier;
  title: string;
  sourceTitle: string;
  sourceUrl: string;
  scriptures: string[];
  summary: string;
}

export interface Person {
  id: string;
  name: string;
  birthYear?: number;
  deathYear?: number;
  datesConfirmed: boolean;
  parents?: string[];
  spouses?: string[];
  children?: string[];
  roles?: string[];
  sourceUrl: string;
}

export type ActiveTab = 'timeline' | 'genealogy';
export type ScaleMode = 'even' | 'proportional';
