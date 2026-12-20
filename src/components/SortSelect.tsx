import { ArrowUpDown, ChevronDown } from 'lucide-react';
import type { SortMode } from '../types';

type Props = {
  sort: SortMode;
  onChange: (sort: SortMode) => void;
};

export function SortSelect({ sort, onChange }: Props) {
  return (
    <label className="sort-select">
      <ArrowUpDown size={13} strokeWidth={2.4} aria-hidden="true" />
      <select value={sort} onChange={(event) => onChange(event.target.value as SortMode)} aria-label="Sortierung">
        <option value="newest">Neueste</option>
        <option value="oldest">Älteste</option>
        <option value="title">Name A–Z</option>
      </select>
      <ChevronDown className="sort-chevron" size={13} strokeWidth={2.4} aria-hidden="true" />
    </label>
  );
}
