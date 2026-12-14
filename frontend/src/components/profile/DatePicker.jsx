import React, { useState, useRef, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  ChevronDown, 
  ChevronUp, 
  X 
} from 'lucide-react';

const DAYS_OF_WEEK = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

export default function DatePicker({ value, onChange, placeholder = "Select a date...", disabled = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(value ? new Date(value) : null);
  
  // Sync selectedDate state when value prop changes
  useEffect(() => {
    const nextDate = value ? new Date(value) : null;
    setSelectedDate(prev => {
      if (!prev && !nextDate) return null;
      if (prev && nextDate && prev.getTime() === nextDate.getTime()) return prev;
      return nextDate;
    });
  }, [value]);
  
  // View Modes: 'day' | 'month' | 'year'
  const [viewMode, setViewMode] = useState('day');

  // Currently displayed date context
  const [currentViewDate, setCurrentViewDate] = useState(
    value ? new Date(value) : new Date()
  );

  const containerRef = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        setViewMode('day'); // Reset view back to day grid on close
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const viewYear = currentViewDate.getFullYear();
  const viewMonth = currentViewDate.getMonth();

  // Calendar calculations for day grid
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();

  // Generate a range of 16 years centered around viewYear for the year grid
  const startYear = Math.floor(viewYear / 12) * 12 - 4;
  const yearsGrid = Array.from({ length: 16 }, (_, i) => startYear + i);

  // Navigation arrows
  const handlePrev = () => {
    if (viewMode === 'day') {
      setCurrentViewDate(new Date(viewYear, viewMonth - 1, 1));
    } else if (viewMode === 'year') {
      setCurrentViewDate(new Date(viewYear - 12, viewMonth, 1));
    }
  };

  const handleNext = () => {
    if (viewMode === 'day') {
      setCurrentViewDate(new Date(viewYear, viewMonth + 1, 1));
    } else if (viewMode === 'year') {
      setCurrentViewDate(new Date(viewYear + 12, viewMonth, 1));
    }
  };

  // Selection handlers
  const handleDateSelect = (day) => {
    const newDate = new Date(viewYear, viewMonth, day);
    setSelectedDate(newDate);
    if (onChange) onChange(newDate);
    setIsOpen(false);
  };

  const handleMonthSelect = (monthIndex) => {
    setCurrentViewDate(new Date(viewYear, monthIndex, 1));
    setViewMode('day'); // Return to day grid view
  };

  const handleYearSelect = (year) => {
    setCurrentViewDate(new Date(year, viewMonth, 1));
    setViewMode('day'); // Return to day grid view
  };

  const clearSelection = (e) => {
    e.stopPropagation();
    setSelectedDate(null);
    if (onChange) onChange(null);
  };

  const isToday = (day) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      viewMonth === today.getMonth() &&
      viewYear === today.getFullYear()
    );
  };

  const isSelected = (day) => {
    if (!selectedDate) return false;
    return (
      day === selectedDate.getDate() &&
      viewMonth === selectedDate.getMonth() &&
      viewYear === selectedDate.getFullYear()
    );
  };

  const formatDateLabel = (date) => {
    if (!date) return null;
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="relative w-full font-sans text-slate-800" ref={containerRef}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between px-3.5 py-2.5 border rounded-xl shadow-sm transition-all ${
          disabled 
            ? 'bg-slate-50 border-slate-100 text-slate-400 cursor-not-allowed' 
            : isOpen 
            ? 'bg-white border-indigo-500 ring-2 ring-indigo-500/20' 
            : 'bg-white border-slate-200 hover:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500'
        }`}
      >
        <div className="flex items-center gap-2.5 text-slate-600 truncate">
          <CalendarIcon className="w-4 h-4 text-slate-400 shrink-0" />
          <span className={`text-sm ${selectedDate ? 'text-slate-900 font-medium' : 'text-slate-400'}`}>
            {selectedDate ? formatDateLabel(selectedDate) : placeholder}
          </span>
        </div>
        {selectedDate && !disabled && (
          <div
            onClick={clearSelection}
            className="p-1 rounded-md hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </div>
        )}
      </button>

      {/* Popover */}
      {isOpen && (
        <div className="absolute z-50 top-full left-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-100 p-4 transition-all">
          
          {/* Header Controls */}
          <div className="flex items-center justify-between mb-3">
            
            {/* Separate Month & Year Toggle Buttons */}
            <div className="flex items-center gap-1">
              
              {/* Month Grid Trigger */}
              <button
                type="button"
                onClick={() => setViewMode(viewMode === 'month' ? 'day' : 'month')}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  viewMode === 'month' 
                    ? 'bg-indigo-50 text-indigo-600' 
                    : 'text-slate-800 hover:bg-slate-100'
                }`}
              >
                <span>{MONTHS[viewMonth]}</span>
                {viewMode === 'month' ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>

              {/* Year Grid Trigger */}
              <button
                type="button"
                onClick={() => setViewMode(viewMode === 'year' ? 'day' : 'year')}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  viewMode === 'year' 
                    ? 'bg-indigo-50 text-indigo-600' 
                    : 'text-slate-800 hover:bg-slate-100'
                }`}
              >
                <span>{viewYear}</span>
                {viewMode === 'year' ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>

            </div>

            {/* Navigation Arrows */}
            {viewMode !== 'month' && (
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="border-b border-slate-100 mb-3" />

          {/* VIEW 1: DAYS GRID */}
          {viewMode === 'day' && (
            <>
              <div className="grid grid-cols-7 mb-1 text-center">
                {DAYS_OF_WEEK.map((day) => (
                  <span key={day} className="text-[11px] font-semibold text-slate-400 py-1">
                    {day}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                  <div key={`empty-${i}`} className="h-8" />
                ))}

                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1;
                  const active = isSelected(day);
                  const current = isToday(day);

                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => handleDateSelect(day)}
                      className={`h-8 rounded-lg text-xs font-medium relative flex items-center justify-center transition-all ${
                        active
                          ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                          : current
                          ? 'bg-indigo-50 text-indigo-600 font-semibold hover:bg-indigo-100'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {day}
                      {current && !active && (
                        <span className="absolute bottom-1 w-1 h-1 bg-indigo-600 rounded-full" />
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* VIEW 2: MONTHS GRID */}
          {viewMode === 'month' && (
            <div className="grid grid-cols-3 gap-2 py-2">
              {MONTHS_SHORT.map((m, idx) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleMonthSelect(idx)}
                  className={`py-2.5 rounded-xl text-xs font-medium transition-all ${
                    idx === viewMonth
                      ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          )}

          {/* VIEW 3: YEARS GRID */}
          {viewMode === 'year' && (
            <div className="grid grid-cols-4 gap-2 py-2 max-h-52 overflow-y-auto">
              {yearsGrid.map((year) => (
                <button
                  key={year}
                  type="button"
                  onClick={() => handleYearSelect(year)}
                  className={`py-2 rounded-xl text-xs font-medium transition-all ${
                    year === viewYear
                      ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                      : year === new Date().getFullYear()
                      ? 'bg-indigo-50 text-indigo-600 font-semibold'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {year}
                </button>
              ))}
            </div>
          )}

        </div>
      )}
    </div>
  );
}