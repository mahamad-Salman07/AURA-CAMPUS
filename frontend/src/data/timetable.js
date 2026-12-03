
/*
 * ============================================================
 * AURA CAMPUS — OFFICIAL III B.TECH II SEM AI&DS TIMETABLE
 * ANNA MACHARYA UNIVERSITY :: RAJAMPET
 * Effective from: 02 December 2026
 * Valid through: 17 May 2027
 * ============================================================
 *
 * SECTION A: 24AFAID001 - 24AFAID058 | ROOM NBN408
 * SECTION B: 24AFAID059 - 24AFAID114 | ROOM NBN409
 *
 * Entry format:
 * [startTime, endTime, subject, type]
 *
 * Types: "class", "lab", "other"
 * Day keys: Mon, Tue, Wed, Thu, Fri, Sat
 *
 * Each timetable period is represented separately,
 * including consecutive periods in merged timetable cells.
 * ============================================================
 */

export const START_DATE = "2026-12-02";
export const END_DATE = "2027-05-17";

export const PERIODS = [
  ["09:15", "10:05"],
  ["10:05", "10:55"],
  ["10:55", "11:45"],
  ["11:45", "12:35"],
  ["13:30", "14:20"],
  ["14:20", "15:10"],
  ["15:10", "16:00"],
];

export const LUNCH_TIME = {
  start: "12:35",
  end: "13:30",
};

/*
 * ============================================================
 * SUBJECTS
 * ============================================================
 */

export const SUBJECTS = {
  "24AAID61T": "Big Data Analytics",
  "24AAID62T": "Natural Language Processing and Information Retrieval",
  "24ACSE62T": "Machine Learning",
  "24ACSM6BT": "Cryptography and Network Security",
  "24AAID61L": "Big Data Analytics Lab",
  "24AAID62L": "Natural Language Processing and Information Retrieval Lab",
  "24ACSE62L": "Machine Learning Lab",
  "24AENG61S": "Soft Skills",
  "24AMBA61T": "Technical Paper Writing and IPR",
};

/*
 * ============================================================
 * FACULTY — SECTION A
 * ============================================================
 */

export const FACULTY_A = {
  "24AAID61T": "B. Pandu Ranga Raju",
  "24AAID62T": "Dr. C. Siva Krishnaiah",
  "24ACSE62T": "B. Venkatesu Goud",
  "24ACSM6BT": "S. Ashok Kumar",
  "24AAID61L": "B. Pandu Ranga Raju",
  "24AAID62L": "Dr. C. Siva Krishnaiah",
  "24ACSE62L": "B. Venkatesu Goud",
  "24AENG61S": "Dr. M. Nagaraju Kumar",
  "24AMBA61T": "Dr. Ramabhopal",
};

/*
 * ============================================================
 * FACULTY — SECTION B
 * ============================================================
 */

export const FACULTY_B = {
  "24AAID61T": "A. Ramesh Babu",
  "24AAID62T": "Dr. K. Uday Kumar Reddy",
  "24ACSE62T": "P. Mabjan",
  "24ACSM6BT": "B. Hema",
  "24AAID61L": "A. Ramesh Babu",
  "24AAID62L": "Dr. K. Uday Kumar Reddy",
  "24ACSE62L": "P. Mabjan",
  "24AENG61S": "P. Sunitha Naidu",
  "24AMBA61T": "V. Haneef",
};

/*
 * ============================================================
 * SECTION A — NBN408
 * ============================================================
 */

export const SECTION_A = {
  Mon: [
    ["09:15", "10:05", SUBJECTS["24AAID62L"], "lab"],
    ["10:55", "11:45", SUBJECTS["24ACSM6BT"], "class"],
    ["11:45", "12:35", SUBJECTS["24AAID61T"], "class"],
    ["14:20", "15:10", SUBJECTS["24AMBA61T"], "other"],
    ["15:10", "16:00", SUBJECTS["24ACSE62T"], "class"],
  ],

  Tue: [
    ["10:05", "10:55", SUBJECTS["24AAID61T"], "class"],
    ["10:55", "11:45", SUBJECTS["24AENG61S"], "other"],
    ["11:45", "12:35", SUBJECTS["24AENG61S"], "other"],
    ["13:30", "14:20", SUBJECTS["24AAID62T"], "class"],
    ["14:20", "15:10", SUBJECTS["24ACSE62T"], "class"],
    ["15:10", "16:00", SUBJECTS["24AENG61S"], "other"],
  ],

  Wed: [
    ["10:05", "10:55", SUBJECTS["24AAID62T"], "class"],
    ["10:55", "11:45", SUBJECTS["24ACSM6BT"], "class"],
    ["11:45", "12:35", SUBJECTS["24ACSE62T"], "class"],
    ["13:30", "14:20", SUBJECTS["24ACSE62L"], "lab"],
    ["14:20", "15:10", SUBJECTS["24ACSE62L"], "lab"],
  ],

  Thu: [
    ["09:15", "10:05", SUBJECTS["24AMBA61T"], "other"],
    ["10:05", "10:55", SUBJECTS["24ACSM6BT"], "class"],
    ["10:55", "11:45", SUBJECTS["24AAID61T"], "class"],
    ["11:45", "12:35", SUBJECTS["24AAID62T"], "class"],
  ],

  Fri: [
    ["09:15", "10:05", SUBJECTS["24AAID61L"], "lab"],
    ["10:05", "10:55", SUBJECTS["24AAID61L"], "lab"],
    ["10:55", "11:45", SUBJECTS["24ACSM6BT"], "class"],
    ["14:20", "15:10", SUBJECTS["24AAID61T"], "class"],
    ["15:10", "16:00", SUBJECTS["24AAID62T"], "class"],
  ],

  Sat: [
    ["09:15", "10:05", SUBJECTS["24ACSM6BT"], "class"],
    ["10:05", "10:55", SUBJECTS["24AAID61T"], "class"],
    ["10:55", "11:45", SUBJECTS["24AAID62T"], "class"],
    ["11:45", "12:35", SUBJECTS["24ACSE62T"], "class"],
  ],
};

/*
 * ============================================================
 * SECTION B — NBN409
 * ============================================================
 */

export const SECTION_B = {
  Mon: [
    ["09:15", "10:05", SUBJECTS["24AAID62L"], "lab"],
    ["10:05", "10:55", SUBJECTS["24AAID61T"], "class"],
    ["10:55", "11:45", SUBJECTS["24ACSM6BT"], "class"],
    ["13:30", "14:20", SUBJECTS["24ACSE62T"], "class"],
    ["14:20", "15:10", SUBJECTS["24AMBA61T"], "other"],
    ["15:10", "16:00", SUBJECTS["24ACSE62T"], "class"],
  ],

  Tue: [
    ["10:05", "10:55", SUBJECTS["24AAID61T"], "class"],
    ["10:55", "11:45", SUBJECTS["24AENG61S"], "other"],
    ["11:45", "12:35", SUBJECTS["24AENG61S"], "other"],
    ["13:30", "14:20", SUBJECTS["24ACSM6BT"], "class"],
    ["14:20", "15:10", SUBJECTS["24AAID62T"], "class"],
    ["15:10", "16:00", SUBJECTS["24ACSE62T"], "class"],
  ],

  Wed: [
    ["10:05", "10:55", SUBJECTS["24AENG61S"], "other"],
    ["10:55", "11:45", SUBJECTS["24AAID62T"], "class"],
    ["11:45", "12:35", SUBJECTS["24AMBA61T"], "other"],
    ["13:30", "14:20", SUBJECTS["24ACSE62L"], "lab"],
    ["14:20", "15:10", SUBJECTS["24ACSE62L"], "lab"],
    ["15:10", "16:00", SUBJECTS["24ACSM6BT"], "class"],
  ],

  Thu: [
    ["10:05", "10:55", SUBJECTS["24AAID61T"], "class"],
    ["10:55", "11:45", SUBJECTS["24ACSM6BT"], "class"],
    ["11:45", "12:35", SUBJECTS["24AAID62T"], "class"],
  ],

  Fri: [
    ["09:15", "10:05", SUBJECTS["24AAID61L"], "lab"],
    ["10:05", "10:55", SUBJECTS["24AAID61L"], "lab"],
    ["10:55", "11:45", SUBJECTS["24AAID62T"], "class"],
    ["11:45", "12:35", SUBJECTS["24ACSM6BT"], "class"],
    ["14:20", "15:10", SUBJECTS["24ACSE62T"], "class"],
    ["15:10", "16:00", SUBJECTS["24AAID61T"], "class"],
  ],

  Sat: [
    ["10:05", "10:55", SUBJECTS["24AAID61T"], "class"],
    ["10:55", "11:45", SUBJECTS["24ACSE62T"], "class"],
    ["11:45", "12:35", SUBJECTS["24AAID62T"], "class"],
  ],
};

/*
 * ============================================================
 * HOLIDAYS
 * ============================================================
 *
 * Only Sundays are explicitly identified as weekly holidays
 * by the timetable. Add official dated holidays here when
 * they are announced by the university.
 * ============================================================
 */

export const HOLIDAYS = {};

/*
 * ============================================================
 * TIMETABLE DAYS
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

  periods: PERIODS,
  lunch: LUNCH_TIME,

  subjects: SUBJECTS,

  faculty: {
    A: FACULTY_A,
    B: FACULTY_B,
  },

  rooms: {
    A: "NBN408",
    B: "NBN409",
  },

  sections: {
    A: SECTION_A,
    B: SECTION_B,
  },

  holidays: HOLIDAYS,
  days: TIMETABLE_DAYS,
};

export default TIMETABLE;
