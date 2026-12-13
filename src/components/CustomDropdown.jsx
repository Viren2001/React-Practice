import React, { useState, useRef, useEffect, useId } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Search, Check, Trash2 } from "lucide-react";
import { dropdownMenu } from "../utils/motionPresets";

const CustomDropdown = ({
  options = [],
  value,
  onChange,
  onDelete,
  label,
  icon,
  placeholder = "Select option",
  searchable = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const dropdownRef = useRef(null);
  const triggerRef = useRef(null);
  const searchInputRef = useRef(null);
  const listboxId = useId();
  const labelId = useId();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredOptions = options.filter((option) =>
    String(option).toLowerCase().includes(searchTerm.toLowerCase())
  );

  const openMenu = () => {
    setIsOpen(true);
    const currentIdx = filteredOptions.indexOf(value);
    setActiveIndex(currentIdx >= 0 ? currentIdx : 0);
    if (searchable) {
      setTimeout(() => searchInputRef.current?.focus(), 20);
    }
  };

  const closeMenu = (restoreFocus = false) => {
    setIsOpen(false);
    setSearchTerm("");
    setActiveIndex(-1);
    if (restoreFocus) triggerRef.current?.focus();
  };

  const selectOption = (opt) => {
    onChange(opt);
    closeMenu(true);
  };

  const handleKeyDown = (e) => {
    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openMenu();
      }
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      closeMenu(true);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (filteredOptions.length ? (prev + 1) % filteredOptions.length : -1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredOptions.length ? (prev - 1 + filteredOptions.length) % filteredOptions.length : -1
      );
    } else if (e.key === "Enter" && activeIndex >= 0 && filteredOptions[activeIndex] !== undefined) {
      e.preventDefault();
      selectOption(filteredOptions[activeIndex]);
    }
  };

  return (
    <div className="custom-dropdown-container" ref={dropdownRef} onKeyDown={handleKeyDown}>
      {label && (
        <label id={labelId} className="card-label">
          {label}
        </label>
      )}
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-labelledby={label ? labelId : undefined}
        aria-label={!label ? placeholder : undefined}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        className={`custom-dropdown-trigger ${isOpen ? "active" : ""}`}
        onClick={() => (isOpen ? closeMenu(false) : openMenu())}
      >
        <div className="trigger-left">
          {icon && (
            <span className="trigger-icon" aria-hidden="true">
              {icon}
            </span>
          )}
          <span className={`trigger-text ${!value ? "placeholder" : ""}`}>
            {value || placeholder}
          </span>
        </div>
        <ChevronDown
          size={18}
          className={`chevron ${isOpen ? "rotated" : ""}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="custom-dropdown-menu"
            variants={dropdownMenu}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {searchable && (
              <div className="dropdown-search">
                <Search size={14} aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  type="text"
                  aria-label="Filter options"
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setActiveIndex(0);
                  }}
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            )}
            <ul id={listboxId} role="listbox" className="dropdown-options">
              {filteredOptions.length > 0 ? (
                filteredOptions.map((opt, i) => {
                  const isSelected = value === opt;
                  const isFocused = i === activeIndex;
                  return (
                    <li
                      key={opt}
                      role="option"
                      aria-selected={isSelected}
                      className={`dropdown-option ${isSelected ? "selected" : ""} ${
                        isFocused ? "focused" : ""
                      }`}
                    >
                      <button
                        type="button"
                        className="dropdown-option-btn"
                        onClick={() => selectOption(opt)}
                      >
                        <span className="option-text" style={{ flex: 1 }}>
                          {opt}
                        </span>
                        {isSelected && <Check size={14} aria-hidden="true" />}
                      </button>
                      {onDelete && opt !== "+ Add New" && opt !== "ADD_NEW" && (
                        <button
                          type="button"
                          className="dropdown-option-delete"
                          aria-label={`Delete category ${opt}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onDelete(opt);
                          }}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  );
                })
              ) : (
                <li className="dropdown-no-results">No matching options</li>
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CustomDropdown;
