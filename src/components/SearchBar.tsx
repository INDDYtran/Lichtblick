import { useState, type RefObject } from 'react';
import { Plus, Search, X } from 'lucide-react';

type Props = {
  value: string;
  onChange: (value: string) => void;
  onAdd: () => void;
  inputRef: RefObject<HTMLInputElement | null>;
};

export function SearchBar({ value, onChange, onAdd, inputRef }: Props) {
  const [focused, setFocused] = useState(false);

  return (
    <div className={`search-shell ${focused ? 'is-focused' : ''}`}>
      <Search className="search-icon" size={19} strokeWidth={2.2} aria-hidden="true" />
      <input
        ref={inputRef}
        className="search-input"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder="Name, Untertitel, Zeit …"
        aria-label="Fotos durchsuchen"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="search"
      />
      {value.length > 0 && (
        <button
          type="button"
          className="search-clear"
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
          aria-label="Suche löschen"
        >
          <X size={15} strokeWidth={2.6} aria-hidden="true" />
        </button>
      )}
      <button type="button" className="search-add" onClick={onAdd} aria-label="Neue Kategorie hinzufügen">
        <Plus size={17} strokeWidth={2.8} aria-hidden="true" />
        <span>Add</span>
      </button>
    </div>
  );
}
