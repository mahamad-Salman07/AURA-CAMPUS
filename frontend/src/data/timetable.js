
/*
 * ============================================================
 * AURA CAMPUS — TIMETABLE DATA
 * ============================================================
 *
 * Section mapping:
 *   001 - 058 -> Section A
 *   059 - 114 -> Section B
 *
 * Timetable period:
 *   2026-06-29 -> 2026-11-03
 *
 * Entry format:
 *   [startTime, endTime, subject, type]
 *
 * Time format: 24-hour HH:mm
 * Types: "class", "lab", "other"
 * ============================================================
 */

export const START_DATE = "2026-06-29";
export const END_DATE = "2026-11-03";

/*
 * ============================================================
 * SECTION A — ORIGINAL TIMETABLE
 * ============================================================
 */

export const SECTION_A = {

};

/*
 * ============================================================
 * SECTION B — CORRECTED FROM YOUR ORIGINAL SCREENSHOTS
 * ============================================================
 */

export const SECTION_B = {
  
};

/*
 * ============================================================
 * HOLIDAYS
 * ============================================================
 */

export const HOLIDAYS = {
  "2026-08-15": "Independence Day",
  "2026-08-28": "Sri Krishna Janmashtami",
  "2026-09-04": "Vinayaka Chavithi",
  "2026-10-02": "Gandhi Jayanti",
  "2026-10-20": "Dasara Holiday",
  "2026-10-21": "Dasara Holiday",
};

/*
 * ============================================================
 * TIMETABLE DAYS
 * ============================================================
 *
 * These keys match date-fns format(date, "EEE").
 * Sunday is handled separately by the application.
 * ============================================================
 */

export const TIMETABLE_DAYS = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
];

/*
 * ============================================================
 * DEFAULT EXPORT
 * ============================================================
 */

const TIMETABLE = {
  startDate: START_DATE,
  endDate: END_DATE,

  sections: {
    A: SECTION_A,
    B: SECTION_B,
  },

  holidays: HOLIDAYS,
  days: TIMETABLE_DAYS,
};

export default TIMETABLE;
