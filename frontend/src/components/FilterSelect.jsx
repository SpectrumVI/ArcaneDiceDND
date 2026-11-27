import React, { useId, useState } from 'react';

export default function FilterSelect({ label, value, onChange, options, names }) {
  const id = useId();
  const selectedIndex = Math.max(0, options.indexOf(value));
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(selectedIndex);

  const choose = (option) => {
    onChange(option);
    setActiveIndex(options.indexOf(option));
    setIsOpen(false);
  };
  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((current) => {
        if (!isOpen) return selectedIndex;
        const step = event.key === 'ArrowDown' ? 1 : -1;
        return (current + step + options.length) % options.length;
      });
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex(event.key === 'Home' ? 0 : options.length - 1);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (isOpen) choose(options[activeIndex]);
      else setIsOpen(true);
    } else if (event.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div
      className="filter-select"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
      }}
    >
      <span id={id + '-label'}>{label}</span>
      <div className="filter-dropdown">
        <button
          type="button"
          className="filter-trigger"
          role="combobox"
          aria-labelledby={id + '-label'}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={id + '-listbox'}
          aria-activedescendant={isOpen ? id + '-option-' + activeIndex : undefined}
          onClick={() => {
            setActiveIndex(selectedIndex);
            setIsOpen((open) => !open);
          }}
          onKeyDown={handleKeyDown}
        >
          <span>{names[selectedIndex]}</span>
          <span className={'filter-caret' + (isOpen ? ' open' : '')} aria-hidden="true" />
        </button>
        {isOpen && (
          <div
            className="filter-options"
            role="listbox"
            id={id + '-listbox'}
            aria-labelledby={id + '-label'}
          >
            {options.map((option, index) => (
              <div
                id={id + '-option-' + index}
                key={option}
                className={'filter-option' + (activeIndex === index ? ' active' : '')}
                role="option"
                aria-selected={value === option}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(option)}
              >
                {names[index]}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
