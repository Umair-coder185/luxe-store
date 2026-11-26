'use client';

import { useState, useRef, useEffect } from 'react';

export default function SearchableSelect({
  id,
  label,
  options = [],
  value = '',
  onChange,
  placeholder = 'Select an option',
  searchPlaceholder = 'Search...',
  error = null,
  required = false,
  disabled = false,
  onCreateOption = null,
  createLabel = 'Add',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const selectedOption = options.find((opt) => String(opt._id) === String(value));

  const filteredOptions = options.filter((opt) =>
    opt.name?.toLowerCase().includes(searchTerm.trim().toLowerCase())
  );

  const handleSelect = (optionId) => {
    onChange(optionId);
    setIsOpen(false);
    setSearchTerm('');
  };

  return (
    <div className="relative" ref={containerRef}>
      {label && (
        <label htmlFor={id} className={`block text-sm font-medium mb-1.5 ${disabled ? 'text-gray-400' : 'text-gray-700'}`}>
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      {/* Trigger Button */}
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`w-full rounded-lg border px-3 py-2.5 text-sm text-left flex items-center justify-between transition-colors ${disabled
            ? 'bg-gray-50 text-gray-400 border-gray-200 cursor-not-allowed'
            : error
              ? 'border-red-300 ring-1 ring-red-500/20 bg-white'
              : isOpen
                ? 'border-gray-900 ring-2 ring-gray-900/20 bg-white'
                : 'border-gray-300 hover:border-gray-400 bg-white'
          }`}
      >
        <span className={selectedOption ? 'text-gray-900 font-medium truncate' : 'text-gray-400'}>
          {selectedOption ? selectedOption.name : placeholder}
        </span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`shrink-0 ml-2 transition-transform duration-200 ${disabled ? 'text-gray-300' : isOpen ? 'rotate-180 text-gray-700' : 'text-gray-400'}`}
        >
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </button>

      {/* Floating Searchable Dropdown */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden">
          {/* Search Input Box */}
          <div className="p-2.5 border-b border-gray-100 bg-gray-50/80">
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-gray-400">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
              </span>
              <input
                ref={inputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-8 pr-7 py-1.5 text-xs rounded-md border border-gray-200 bg-white placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-900 focus:border-gray-900"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute inset-y-0 right-0 pr-2 flex items-center text-gray-400 hover:text-gray-600 text-xs font-bold"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Options List */}
          <ul
            role="listbox"
            className="max-h-56 overflow-y-auto divide-y divide-gray-50 py-1 text-sm select-none"
          >
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-gray-400">
                No matching results found
              </li>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = String(opt._id) === String(value);
                return (
                  <li
                    key={opt._id}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(opt._id)}
                    className={`px-3 py-2 flex items-center justify-between cursor-pointer transition-colors text-xs ${isSelected
                        ? 'bg-neutral-900 text-white font-medium'
                        : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                      }`}
                  >
                    <span className="truncate">{opt.name}</span>
                    {isSelected && (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="shrink-0 ml-2">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    )}
                  </li>
                );
              })
            )}

            {/* Quick Create Option if searchTerm doesn't match an existing option */}
            {onCreateOption && searchTerm.trim() && !options.some((o) => o.name?.toLowerCase() === searchTerm.trim().toLowerCase()) && (
              <li
                role="button"
                onClick={() => {
                  const term = searchTerm.trim();
                  setIsOpen(false);
                  setSearchTerm('');
                  onCreateOption(term);
                }}
                className="px-3 py-2.5 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 flex items-center gap-1.5 cursor-pointer border-t border-amber-200/80 transition-colors"
              >
                <span className="text-amber-600 font-bold text-sm leading-none">+</span>
                <span>{createLabel} &ldquo;<strong>{searchTerm.trim()}</strong>&rdquo;</span>
              </li>
            )}
          </ul>
        </div>
      )}

      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

