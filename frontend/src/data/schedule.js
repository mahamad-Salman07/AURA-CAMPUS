
/*
 * ============================================================
 * AURA CAMPUS — SCHEDULE & STUDENT VALIDATION UTILITIES
 * Academic timetable: III B.Tech II Sem AI & DS
 * Validity: 02 December 2026 — 17 May 2027
 * ============================================================
 */

import {
  START_DATE,
  END_DATE,
  SECTION_A,
  SECTION_B,
  TIMETABLE_DAYS,
  HOLIDAYS,
} from "./timetable.js";

/*
 * ------------------------------------------------------------
 * CONFIGURATION
 * ------------------------------------------------------------
 */

export const ROLL_PREFIX = "24AFAID";

export const MIN_ROLL_NUMBER = 1;
export const MAX_ROLL_NUMBER = 114;

export const SECTION_A_START = 1;
export const SECTION_A_END = 58;

export const SECTION_B_START = 59;
export const SECTION_B_END = 114;

/*
 * ------------------------------------------------------------
 * DATE UTILITIES
 * ------------------------------------------------------------
 */

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function parseLocalDate(value) {
  if (value instanceof Date) {
    return new Date(
      value.getFullYear(),
      value.getMonth(),
      value.getDate()
    );
  }

  if (typeof value !== "string" || !DATE_PATTERN.test(value)) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

export function isValidDate(value) {
  return parseLocalDate(value) !== null;
}

/*
 * ------------------------------------------------------------
 * TIMETABLE DATE CONSTRAINTS
 * ------------------------------------------------------------
 */

export function isWithinTimetableDates(value) {
  const date = parseLocalDate(value);
  const start = parseLocalDate(START_DATE);
  const end = parseLocalDate(END_DATE);

  if (!date || !start || !end) return false;

  return date >= start && date <= end;
}

export function isBeforeTimetable(value) {
  const date = parseLocalDate(value);
  const start = parseLocalDate(START_DATE);

  if (!date || !start) return false;

  return date < start;
}

export function isAfterTimetable(value) {
  const date = parseLocalDate(value);
  const end = parseLocalDate(END_DATE);

  if (!date || !end) return false;

  return date > end;
}

/*
 * ------------------------------------------------------------
 * ROLL NUMBER VALIDATION
 * ------------------------------------------------------------
 */

export function getRollNumber(roll) {
  if (typeof roll !== "string") return null;

  const normalized = roll.trim().toUpperCase();

  const match = normalized.match(/^24AFAID(\d{3})$/);

  if (!match) return null;

  const number = Number(match[1]);

  if (number < MIN_ROLL_NUMBER || number > MAX_ROLL_NUMBER) {
    return null;
  }

  return number;
}

export function isValidRoll(roll) {
  return getRollNumber(roll) !== null;
}

/*
 * ------------------------------------------------------------
 * SECTION DETECTION
 * ------------------------------------------------------------
 */

export function getSection(roll) {
  const number = getRollNumber(roll);

  if (number === null) return null;

  if (number >= SECTION_A_START && number <= SECTION_A_END) {
    return "A";
  }

  if (number >= SECTION_B_START && number <= SECTION_B_END) {
    return "B";
  }

  return null;
}

export function getSectionTimetable(roll) {
  const section = getSection(roll);

  if (!section) return null;

  return section === "A" ? SECTION_A : SECTION_B;
}

/*
 * ------------------------------------------------------------
 * DAY UTILITIES
 * ------------------------------------------------------------
 */

const DAY_KEYS = {
  0: "Sun",
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
};

const FULL_DAY_NAMES = {
  Sun: "Sunday",
  Mon: "Monday",
  Tue: "Tuesday",
  Wed: "Wednesday",
  Thu: "Thursday",
  Fri: "Friday",
  Sat: "Saturday",
};

export function getDayKey(value) {
  const date = parseLocalDate(value);

  if (!date) return null;

  return DAY_KEYS[date.getDay()];
}

export function getDayName(value) {
  const key = getDayKey(value);

  return key ? FULL_DAY_NAMES[key] : null;
}

export function isSunday(value) {
  return getDayKey(value) === "Sun";
}

/*
 * ------------------------------------------------------------
 * HOLIDAY UTILITIES
 * ------------------------------------------------------------
 */

export function getHoliday(value) {
  const date = parseLocalDate(value);

  if (!date) return null;

  const dateKey = formatDate(date);

  if (isSunday(dateKey)) {
    return {
      date: dateKey,
      name: "Sunday Holiday",
      type: "weekly",
    };
  }

  const holiday = HOLIDAYS?.[dateKey];

  if (!holiday) return null;

  return typeof holiday === "string"
    ? {
        date: dateKey,
        name: holiday,
        type: "official",
      }
    : {
        date: dateKey,
        name: holiday.name || "University Holiday",
        type: holiday.type || "official",
      };
}

export function isHoliday(value) {
  return getHoliday(value) !== null;
}

/*
 * ------------------------------------------------------------
 * DAILY SCHEDULE
 * ------------------------------------------------------------
 */

export function getDailySchedule(roll, value) {
  if (!isValidRoll(roll)) {
    return {
      valid: false,
      reason: "INVALID_ROLL",
      message: "Invalid student roll number.",
      classes: [],
    };
  }

  if (!isValidDate(value)) {
    return {
      valid: false,
      reason: "INVALID_DATE",
      message: "Invalid date.",
      classes: [],
    };
  }

  if (isBeforeTimetable(value)) {
    return {
      valid: false,
      reason: "BEFORE_TIMETABLE",
      message: "Timetable is not available yet.",
      classes: [],
    };
  }

  if (isAfterTimetable(value)) {
    return {
      valid: false,
      reason: "AFTER_TIMETABLE",
      message: "No data available.",
      classes: [],
    };
  }

  const holiday = getHoliday(value);

  if (holiday) {
    return {
      valid: true,
      reason: "HOLIDAY",
      message: holiday.name,
      holiday,
      classes: [],
    };
  }

  const section = getSection(roll);
  const day = getDayKey(value);

  const timetable = section === "A" ? SECTION_A : SECTION_B;

  const classes = timetable?.[day] || [];

  return {
    valid: true,
    reason: classes.length ? "SCHEDULE_AVAILABLE" : "NO_CLASSES",
    message: classes.length
      ? "Schedule available."
      : "No classes scheduled.",
    section,
    day,
    date: formatDate(parseLocalDate(value)),
    classes,
  };
}

/*
 * ------------------------------------------------------------
 * AVAILABLE TIMETABLE DAYS
 * ------------------------------------------------------------
 */

export function getTimetableDays() {
  return [...TIMETABLE_DAYS];
}

/*
 * ------------------------------------------------------------
 * REGISTRATION VALIDATION
 * ------------------------------------------------------------
 */

export function validateStudentRoll(roll) {
  const number = getRollNumber(roll);

  if (number === null) {
    return {
      valid: false,
      message:
        "Enter a valid roll number between 24AFAID001 and 24AFAID114.",
    };
  }

  return {
    valid: true,
    roll: `${ROLL_PREFIX}${String(number).padStart(3, "0")}`,
    section: number <= SECTION_A_END ? "A" : "B",
    message: "Valid student roll number.",
  };
}

/*
 * ------------------------------------------------------------
 * DEFAULT EXPORT
 * ------------------------------------------------------------
 */

const scheduleUtils = {
  isValidRoll,
  getRollNumber,
  getSection,
  getSectionTimetable,

  formatDate,
  parseLocalDate,
  isValidDate,

  isWithinTimetableDates,
  isBeforeTimetable,
  isAfterTimetable,

  getDayKey,
  getDayName,
  isSunday,

  getHoliday,
  isHoliday,

  getDailySchedule,
  getTimetableDays,

  validateStudentRoll,
};

export default scheduleUtils;
