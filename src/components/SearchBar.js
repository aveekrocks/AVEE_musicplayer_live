import React, { useState, useEffect, useRef, useCallback } from 'react';

const SearchBar = ({ onSearch }) => {
    const [query, setQuery] = useState('');
    const inputRef = useRef(null);
    const onSearchRef = useRef(onSearch);

    // Keep the callback ref updated
    useEffect(() => {
        onSearchRef.current = onSearch;
    }, [onSearch]);

    // Debounce search - only depends on query, not onSearch
    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            if (onSearchRef.current) {
                onSearchRef.current(query);
            }
        }, 500);

        return () => clearTimeout(delayDebounceFn);
    }, [query]); // Only re-run when query changes, not when onSearch changes

    const handleClear = useCallback(() => {
        setQuery('');
    }, []);

    return (
        <div className="search-bar-wrapper">
            <div className="search-icon">
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
            </div>
            <div className="search-form">
                <input
                    ref={inputRef}
                    type="text"
                    className="search-input"
                    placeholder="What's on your mind?"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    spellCheck="false"
                />
            </div>
            {query && (
                <button
                    className="search-clear"
                    onClick={handleClear}
                    aria-label="Clear search"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            )}
        </div>
    );
};

export default SearchBar;
