"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import styles from "./asyncSelect.module.scss";
import Loader from "../loaders/loader/loader";

// Generic option type - no required fields, fully flexible
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AsyncSelectOption = Record<string, any>;

// Flexible pagination response - supports multiple API formats
export interface PaginatedResponse<T> {
  data: T[];
  // Standard format
  pagination?: {
    page: number;
    limit?: number;
    totalPages: number;
    totalItems?: number;
    hasNextPage?: boolean;
  };
  // Alternative format (your API format)
  page?: number;
  nextPage?: number | null;
  prevPage?: number | null;
  count?: number;
  totalPages?: number;
}

// Props for single select
interface SingleSelectProps<T extends AsyncSelectOption> {
  isMulti?: false;
  value?: string;
  onChange?: (option: T | null) => void;
}

// Props for multi select
interface MultiSelectProps<T extends AsyncSelectOption> {
  isMulti: true;
  value?: string[];
  onChange?: (options: T[]) => void;
}

// Base props shared by both modes
interface BaseAsyncSelectProps<T extends AsyncSelectOption> {
  id: string;
  name: string;
  placeholder?: string;
  required?: boolean;
  error?: boolean;
  apiPath: string;
  onBlur?: () => void;
  renderOption?: (option: T) => React.ReactNode;
  renderSelectedOption?: (option: T) => React.ReactNode;
  getOptionLabel: (option: T) => string;
  getOptionValue: (option: T) => string;
  searchable?: boolean;
  disabled?: boolean;
  scrollThreshold?: number;
  pageSize?: number;
}

// Combined props type
type AsyncSelectProps<T extends AsyncSelectOption> = BaseAsyncSelectProps<T> &
  (SingleSelectProps<T> | MultiSelectProps<T>);

export default function AsyncSelect<T extends AsyncSelectOption>({
  id,
  name,
  value,
  placeholder = "Select an option...",
  required = false,
  error = false,
  apiPath,
  onChange,
  onBlur,
  renderOption,
  renderSelectedOption,
  getOptionLabel,
  getOptionValue,
  searchable = true,
  disabled = false,
  scrollThreshold = 50,
  pageSize = 10,
  isMulti = false,
}: AsyncSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<T[]>([]);
  const [selectedOptions, setSelectedOptions] = useState<T[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [totalItems, setTotalItems] = useState(0);
  const [hasFetchedInitial, setHasFetchedInitial] = useState(false);
  const [lastSearchTerm, setLastSearchTerm] = useState("");

  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  // Use refs for pagination state to avoid stale closures in scroll handler
  const pageRef = useRef(1);
  const hasMoreRef = useRef(true);
  const isLoadingMoreRef = useRef(false);

  // Fetch options from API
  const fetchOptions = useCallback(
    async (pageNum: number, search?: string, isLoadMore = false) => {
      if (isLoadMore) {
        isLoadingMoreRef.current = true;
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }

      try {
        const params = new URLSearchParams({
          page: pageNum.toString(),
          limit: pageSize.toString(),
        });

        if (search) {
          params.append("search", search);
        }

        const response = await fetch(`${apiPath}?${params.toString()}`);
        const result: PaginatedResponse<T> = await response.json();

        if (result.data) {
          if (isLoadMore) {
            setOptions((prev) => [...prev, ...result.data]);
          } else {
            setOptions(result.data);
          }

          // Handle multiple pagination formats
          let hasNextPage: boolean;
          let total: number;

          if (result.pagination) {
            // Standard format: { pagination: { hasNextPage, totalItems } }
            hasNextPage = result.pagination.hasNextPage ?? (result.data.length >= pageSize);
            total = result.pagination.totalItems ?? result.data.length;
          } else if (result.nextPage !== undefined || result.count !== undefined) {
            // Alternative format: { nextPage: number | null, count: number }
            // nextPage is null when no more pages, number when there are more
            hasNextPage = result.nextPage !== null && result.nextPage !== undefined;
            total = result.count ?? result.data.length;
          } else {
            // Fallback: assume more if we got a full page
            hasNextPage = result.data.length >= pageSize;
            total = result.data.length;
          }

          hasMoreRef.current = hasNextPage;
          setHasMore(hasNextPage);
          setTotalItems(total);
          setHasFetchedInitial(true);
          setLastSearchTerm(search || "");
        }
      } catch (err) {
        console.error("Error fetching options:", err);
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
        isLoadingMoreRef.current = false;
      }
    },
    [apiPath, pageSize]
  );

  // Handle scroll to load more - uses refs to avoid stale closure issues
  const handleScroll = useCallback(() => {
    if (!dropdownRef.current) return;
    if (isLoadingMoreRef.current) return;
    if (!hasMoreRef.current) return;

    const { scrollTop, scrollHeight, clientHeight } = dropdownRef.current;
    const distanceFromBottom = scrollHeight - scrollTop - clientHeight;

    if (distanceFromBottom <= scrollThreshold) {
      const nextPage = pageRef.current + 1;
      pageRef.current = nextPage;
      fetchOptions(nextPage, searchTerm, true);
    }
  }, [searchTerm, scrollThreshold, fetchOptions]);

  // Initial fetch when dropdown opens - only if not fetched before
  useEffect(() => {
    if (isOpen && !hasFetchedInitial) {
      pageRef.current = 1;
      fetchOptions(1);
    }
  }, [isOpen, hasFetchedInitial, fetchOptions]);

  // Auto-load more if content doesn't overflow (no scrollbar) but more data exists
  useEffect(() => {
    if (!isOpen || isLoading || isLoadingMore) return;
    if (!dropdownRef.current) return;
    if (!hasMoreRef.current) return;

    const { scrollHeight, clientHeight } = dropdownRef.current;
    const hasNoScroll = scrollHeight <= clientHeight;

    if (hasNoScroll && options.length > 0) {
      const nextPage = pageRef.current + 1;
      pageRef.current = nextPage;
      fetchOptions(nextPage, searchTerm, true);
    }
  }, [isOpen, isLoading, isLoadingMore, options.length, searchTerm, fetchOptions]);

  // Search with debounce - only refetch if search term changed
  useEffect(() => {
    if (!isOpen) return;
    
    // Skip if search term hasn't changed from last fetch
    if (searchTerm === lastSearchTerm) return;

    const debounceTimer = setTimeout(() => {
      pageRef.current = 1;
      hasMoreRef.current = true;
      setHasMore(true);
      setOptions([]);
      fetchOptions(1, searchTerm);
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchTerm, isOpen, fetchOptions, lastSearchTerm]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        // Reset search when closing, but keep cached options
        setSearchTerm("");
        onBlur?.();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onBlur]);

  // Track previous value to detect external changes
  const prevValueRef = useRef<string | string[] | undefined>(value);
  const hasInitializedRef = useRef(false);

  // Sync selected options only when:
  // 1. Initial load (options first become available)
  // 2. Value prop changes externally
  // Do NOT sync when options change due to search
  useEffect(() => {
    if (options.length === 0) return;

    const prevValue = prevValueRef.current;
    const valueChanged = JSON.stringify(prevValue) !== JSON.stringify(value);
    prevValueRef.current = value;

    // Skip if already initialized and value hasn't changed
    if (hasInitializedRef.current && !valueChanged) return;

    if (isMulti) {
      const values = value as string[] | undefined;
      if (values && values.length > 0) {
        setSelectedOptions((prev) => {
          // Find options matching the value
          const found = options.filter((opt) =>
            values.includes(getOptionValue(opt))
          );
          
          if (!hasInitializedRef.current) {
            // Initial load - just use found options
            hasInitializedRef.current = true;
            return found;
          }
          
          // Value changed externally - merge with existing selections
          // Keep selections that are still in values but not in current options
          const prevStillSelected = prev.filter(
            (sel) =>
              values.includes(getOptionValue(sel)) &&
              !found.some((f) => getOptionValue(f) === getOptionValue(sel))
          );
          return [...found, ...prevStillSelected];
        });
      } else if (valueChanged) {
        setSelectedOptions([]);
      }
    } else {
      const singleValue = value as string | undefined;
      if (singleValue) {
        const found = options.find((opt) => getOptionValue(opt) === singleValue);
        if (found) {
          setSelectedOptions([found]);
        }
        hasInitializedRef.current = true;
      } else if (valueChanged) {
        setSelectedOptions([]);
      }
    }
  }, [value, options, getOptionValue, isMulti]);

  const isOptionSelected = (option: T) => {
    return selectedOptions.some(
      (selected) => getOptionValue(selected) === getOptionValue(option)
    );
  };

  const handleSelect = (option: T) => {
    if (isMulti) {
      const isAlreadySelected = isOptionSelected(option);
      let newSelected: T[];

      if (isAlreadySelected) {
        newSelected = selectedOptions.filter(
          (selected) => getOptionValue(selected) !== getOptionValue(option)
        );
      } else {
        newSelected = [...selectedOptions, option];
      }

      setSelectedOptions(newSelected);
      (onChange as (options: T[]) => void)?.(newSelected);
    } else {
      setSelectedOptions([option]);
      setIsOpen(false);
      setSearchTerm("");
      (onChange as (option: T | null) => void)?.(option);
    }
  };

  const handleRemoveOption = (e: React.MouseEvent, option: T) => {
    e.stopPropagation();
    const newSelected = selectedOptions.filter(
      (selected) => getOptionValue(selected) !== getOptionValue(option)
    );
    setSelectedOptions(newSelected);

    if (isMulti) {
      (onChange as (options: T[]) => void)?.(newSelected);
    } else {
      (onChange as (option: T | null) => void)?.(null);
    }
  };

  const handleClearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedOptions([]);
    setSearchTerm("");

    if (isMulti) {
      (onChange as (options: T[]) => void)?.([]);
    } else {
      (onChange as (option: T | null) => void)?.(null);
    }
  };

  const handleToggle = () => {
    if (disabled) return;
    setIsOpen(!isOpen);
    if (!isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setIsOpen(false);
      setSearchTerm("");
    }
  };

  // Render selected values for hidden form input
  const getHiddenInputValue = () => {
    if (isMulti) {
      return selectedOptions.map((opt) => getOptionValue(opt)).join(",");
    }
    return selectedOptions.length > 0 ? getOptionValue(selectedOptions[0]) : "";
  };

  return (
    <div
      ref={containerRef}
      className={`${styles["async-select-container"]} ${
        disabled ? styles.disabled : ""
      }`}
      onKeyDown={handleKeyDown}
    >
      <input
        type="hidden"
        name={name}
        value={getHiddenInputValue()}
        required={required}
      />

      <div
        className={`${styles["select-control"]} ${isOpen ? styles.focused : ""} ${
          error ? styles.error : ""
        } ${isMulti ? styles.multi : ""}`}
        onClick={handleToggle}
      >
        <div className={styles["value-container"]}>
          {selectedOptions.length > 0 ? (
            isMulti ? (
              <div className={styles["multi-value-container"]}>
                {selectedOptions.map((option) => (
                  <div
                    key={getOptionValue(option)}
                    className={styles["multi-value"]}
                  >
                    <span className={styles["multi-value-label"]}>
                      {renderSelectedOption
                        ? renderSelectedOption(option)
                        : getOptionLabel(option)}
                    </span>
                    <button
                      type="button"
                      className={styles["multi-value-remove"]}
                      onClick={(e) => handleRemoveOption(e, option)}
                      aria-label={`Remove ${getOptionLabel(option)}`}
                    >
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <span className={styles["selected-value"]}>
                {renderSelectedOption
                  ? renderSelectedOption(selectedOptions[0])
                  : getOptionLabel(selectedOptions[0])}
              </span>
            )
          ) : (
            <span className={styles.placeholder}>{placeholder}</span>
          )}
        </div>

        <div className={styles.indicators}>
          {selectedOptions.length > 0 && (
            <button
              type="button"
              className={styles["clear-btn"]}
              onClick={handleClearAll}
              aria-label="Clear selection"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
              </svg>
            </button>
          )}
          <div className={styles.separator} />
          <div
            className={`${styles["dropdown-indicator"]} ${isOpen ? styles.open : ""}`}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d="m6 8 4 4 4-4"
              />
            </svg>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className={styles.dropdown}>
          {searchable && (
            <div className={styles["search-container"]}>
              <input
                ref={inputRef}
                id={id}
                type="text"
                className={styles["search-input"]}
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                autoComplete="off"
              />
            </div>
          )}

          <div
            ref={dropdownRef}
            className={styles["options-container"]}
            onScroll={handleScroll}
          >
            {isLoading ? (
              <div className={styles["loading-container"]}>
                <Loader size={24} />
                <span>Loading...</span>
              </div>
            ) : options.length === 0 ? (
              <div className={styles["no-options"]}>No options found</div>
            ) : (
              <>
                {options.map((option, index) => (
                  <div
                    key={`${getOptionValue(option)}-${index}`}
                    className={`${styles.option} ${
                      isOptionSelected(option) ? styles.selected : ""
                    }`}
                    onClick={() => handleSelect(option)}
                  >
                    {isMulti && (
                      <div className={styles.checkbox}>
                        {isOptionSelected(option) && (
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                          >
                            <path
                              fillRule="evenodd"
                              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                        )}
                      </div>
                    )}
                    <div className={styles["option-content"]}>
                      {renderOption ? renderOption(option) : getOptionLabel(option)}
                    </div>
                  </div>
                ))}
                {isLoadingMore && (
                  <div className={styles["loading-more"]}>
                    <Loader size={18} />
                    <span>Loading more...</span>
                  </div>
                )}
                {!hasMore && options.length > 0 && (
                  <div className={styles["end-message"]}>
                    {totalItems} item{totalItems !== 1 ? "s" : ""} loaded
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
