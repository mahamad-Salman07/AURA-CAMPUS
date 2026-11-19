/*
 * ============================================================
 * AURA CAMPUS — SCHEDULE UTILITY
 * ============================================================
 *
 * This utility connects the Student UI with:
 *
 *   src/data/timetable.js
 *
 * It provides:
 *
 *   - Roll number validation
 *   - Section detection
 *   - Holiday detection
 *   - Sunday detection
 *   - Second Saturday detection
 *   - Timetable date-range validation
 *   - Section-based timetable lookup
 *
 * Section rules:
 *
 *   001 - 058  -> Section A
 *   059 - 114  -> Section B
 *
 * Timetable period:
 *
 *   2026-06-29 -> 2026-11-03
 *
 * Existing API is preserved:
 *
 *   isValidRoll()
 *   getSection()
 *   isSecondSaturday()
 *   getHolidayName()
 *   getScheduleForRoll()
 *
 * ============================================================
 */

import {
  format,
  getDate,
  isSaturday,
  isSunday,
} from "date-fns";

import {
  SECTION_A,
  SECTION_B,
  HOLIDAYS,
  START_DATE,
  END_DATE,
} from "../data/timetable";

/*
 * ============================================================
 * ROLL NUMBER
 * ============================================================
 */

/**
 * Validate an AURA student roll number.
 *
 * Valid format:
 *
 *   24AFAID001
 *   24AFAID002
 *   ...
 *   24AFAID114
 *
 * The numeric portion must be between 001 and 114.
 */
export function isValidRoll(roll) {
  if (typeof roll !== "string") {
    return false;
  }

  const normalizedRoll = roll.trim().toUpperCase();

  if (!/^24AFAID\d{3}$/.test(normalizedRoll)) {
    return false;
  }

  const number = Number(
    normalizedRoll.slice(-3)
  );

  return (
    Number.isInteger(number) &&
    number >= 1 &&
    number <= 114
  );
}

/**
 * Get the numeric portion of a valid roll number.
 *
 * Example:
 *
 *   24AFAID001 -> 1
 *   24AFAID058 -> 58
 *   24AFAID114 -> 114
 *
 * Returns null for an invalid roll.
 */
export function getRollNumber(roll) {
  if (!isValidRoll(roll)) {
    return null;
  }

  const normalizedRoll = roll.trim().toUpperCase();

  return Number(
    normalizedRoll.slice(-3)
  );
}

/*
 * ============================================================
 * SECTION
 * ============================================================
 */

/**
 * Determine the student's section.
 *
 *   001 - 058 -> A
 *   059 - 114 -> B
 *
 * Invalid roll:
 *
 *   null
 */
export function getSection(roll) {
  const number = getRollNumber(roll);

  if (number === null) {
    return null;
  }

  if (number >= 1 && number <= 58) {
    return "A";
  }

  if (number >= 59 && number <= 114) {
    return "B";
  }

  return null;
}

/**
 * Return the timetable object for a section.
 *
 * This keeps the selection logic in one place.
 */
export function getSectionTimetable(section) {
  if (section === "A") {
    return SECTION_A;
  }

  if (section === "B") {
    return SECTION_B;
  }

  return null;
}

/*
 * ============================================================
 * DATE HELPERS
 * ============================================================
 */

/**
 * Safely convert a YYYY-MM-DD date string into a Date.
 *
 * Using local midnight avoids unnecessary UTC conversion
 * issues when the application is running in India.
 */
function parseDate(dateString) {
  if (
    typeof dateString !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dateString)
  ) {
    return null;
  }

  const [year, month, day] = dateString
    .split("-")
    .map(Number);

  const date = new Date(
    year,
    month - 1,
    day
  );

  /*
   * Protect against JavaScript normalizing invalid dates.
   *
   * Example:
   *
   *   2026-02-31
   *
   * should not silently become a March date.
   */
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

/**
 * Check whether a date string is valid.
 */
export function isValidDate(dateString) {
  return parseDate(dateString) !== null;
}

/**
 * Check whether the date falls inside the timetable period.
 */
export function isWithinTimetablePeriod(dateString) {
  if (!isValidDate(dateString)) {
    return false;
  }

  return (
    dateString >= START_DATE &&
    dateString <= END_DATE
  );
}

/*
 * ============================================================
 * SECOND SATURDAY
 * ============================================================
 */

/**
 * AURA treats the second Saturday as a holiday.
 *
 * Second Saturday is:
 *
 *   Saturday
 *   day 8 through day 14
 */
export function isSecondSaturday(date) {
  if (!(date instanceof Date)) {
    return false;
  }

  if (Number.isNaN(date.getTime())) {
    return false;
  }

  return (
    isSaturday(date) &&
    getDate(date) >= 8 &&
    getDate(date) <= 14
  );
}

/*
 * ============================================================
 * HOLIDAYS
 * ============================================================
 */

/**
 * Get the holiday name for a Date.
 *
 * Priority:
 *
 *   1. Sunday
 *   2. Second Saturday
 *   3. Configured holiday
 *   4. null
 */
export function getHolidayName(date) {
  if (!(date instanceof Date)) {
    return null;
  }

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  /*
   * Sunday.
   */
  if (isSunday(date)) {
    return "Sunday";
  }

  /*
   * Second Saturday.
   */
  if (isSecondSaturday(date)) {
    return "Second Saturday";
  }

  const dateKey = format(
    date,
    "yyyy-MM-dd"
  );

  /*
   * HOLIDAYS is expected to be an object:
   *
   * {
   *   "2026-08-15": "Independence Day"
   * }
   */
  if (
    HOLIDAYS &&
    typeof HOLIDAYS === "object" &&
    !Array.isArray(HOLIDAYS)
  ) {
    return HOLIDAYS[dateKey] || null;
  }

  return null;
}

/*
 * ============================================================
 * HOLIDAY CHECK
 * ============================================================
 */

/**
 * Check whether a date is a holiday.
 */
export function isHoliday(date) {
  return Boolean(
    getHolidayName(date)
  );
}

/*
 * ============================================================
 * DAY / TIMETABLE
 * ============================================================
 */

/**
 * Get the timetable day key used by timetable.js.
 *
 * date-fns format:
 *
 *   Monday    -> Mon
 *   Tuesday   -> Tue
 *   Wednesday -> Wed
 *   Thursday  -> Thu
 *   Friday    -> Fri
 *   Saturday  -> Sat
 *   Sunday    -> Sun
 */
export function getTimetableDay(date) {
  if (!(date instanceof Date)) {
    return null;
  }

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return format(date, "EEE");
}

/**
 * Return the timetable for a particular section/day.
 */
export function getScheduleForSection(
  section,
  date
) {
  const timetable =
    getSectionTimetable(section);

  if (!timetable) {
    return [];
  }

  if (!(date instanceof Date)) {
    return [];
  }

  if (Number.isNaN(date.getTime())) {
    return [];
  }

  const day = getTimetableDay(date);

  if (!day) {
    return [];
  }

  /*
   * Sunday does not contain normal classes.
   */
  if (day === "Sun") {
    return [];
  }

  const periods = timetable[day];

  return Array.isArray(periods)
    ? periods
    : [];
}

/*
 * ============================================================
 * MAIN STUDENT SCHEDULE FUNCTION
 * ============================================================
 */

/**
 * Get the schedule for a student on a particular date.
 *
 * Return values:
 *
 *   Invalid roll/date:
 *     null
 *
 *   Outside timetable period:
 *     null
 *
 *   Holiday:
 *     {
 *       holiday: true,
 *       name: "Holiday Name"
 *     }
 *
 *   Normal day:
 *     [
 *       ["10:05", "10:55", "Subject", "class"],
 *       ...
 *     ]
 */
export function getScheduleForRoll(
  roll,
  dateString
) {
  /*
   * Validate student.
   */
  if (!isValidRoll(roll)) {
    return null;
  }

  /*
   * Validate date.
   */
  if (!isValidDate(dateString)) {
    return null;
  }

  /*
   * Validate timetable period.
   */
  if (
    !isWithinTimetablePeriod(
      dateString
    )
  ) {
    return null;
  }

  const date = parseDate(dateString);

  if (!date) {
    return null;
  }

  /*
   * Check holidays before timetable lookup.
   */
  const holiday = getHolidayName(date);

  if (holiday) {
    return {
      holiday: true,
      name: holiday,
    };
  }

  /*
   * Resolve section.
   */
  const section = getSection(roll);

  if (!section) {
    return null;
  }

  /*
   * Get timetable.
   */
  const timetable =
    getSectionTimetable(section);

  if (!timetable) {
    return null;
  }

  /*
   * Get day key.
   */
  const day = getTimetableDay(date);

  if (!day) {
    return [];
  }

  /*
   * Sunday is already handled as a holiday,
   * but this guard keeps the function safe if
   * holiday configuration changes later.
   */
  if (day === "Sun") {
    return {
      holiday: true,
      name: "Sunday",
    };
  }

  /*
   * Return the day's periods.
   *
   * If the day has no periods, return an empty
   * array instead of undefined.
   */
  return Array.isArray(timetable[day])
    ? timetable[day]
    : [];
}

/*
 * ============================================================
 * CONVENIENCE HELPERS
 * ============================================================
 */

/**
 * Check whether the student has a timetable available
 * for the supplied date.
 */
export function hasScheduleForRoll(
  roll,
  dateString
) {
  const result =
    getScheduleForRoll(
      roll,
      dateString
    );

  if (result === null) {
    return false;
  }

  if (
    result &&
    typeof result === "object" &&
    !Array.isArray(result) &&
    result.holiday
  ) {
    return false;
  }

  return Array.isArray(result);
}

/**
 * Get the schedule or an empty array.
 *
 * Useful for UI rendering where the component expects
 * an array and should not crash.
 */
export function getSafeScheduleForRoll(
  roll,
  dateString
) {
  const result =
    getScheduleForRoll(
      roll,
      dateString
    );

  return Array.isArray(result)
    ? result
    : [];
}

/**
 * Return the configured timetable range.
 */
export function getTimetablePeriod() {
  return {
    startDate: START_DATE,
    endDate: END_DATE,
  };
}

/*
 * ============================================================
 * EXPORTS
 * ============================================================
 */

export {
  START_DATE,
  END_DATE,
};