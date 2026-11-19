import {
  HOLIDAYS as TIMETABLE_HOLIDAYS,
} from "../data/timetable.js";

export const HOLIDAYS = {
  ...TIMETABLE_HOLIDAYS,
};

export function toDate(value) {
  if (value instanceof Date) {
    return new Date(
      value.getFullYear(),
      value.getMonth(),
      value.getDate()
    );
  }

  if (typeof value !== "string") {
    return null;
  }

  const date = new Date(
    `${value}T00:00:00`
  );

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

export function formatDate(value) {
  const date = toDate(value);

  if (!date) return "";

  const year =
    date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function isSunday(value) {
  const date = toDate(value);

  return date
    ? date.getDay() === 0
    : false;
}

export function isSaturday(value) {
  const date = toDate(value);

  return date
    ? date.getDay() === 6
    : false;
}

export function isSecondSaturday(value) {
  const date = toDate(value);

  if (!date || date.getDay() !== 6) {
    return false;
  }

  const day = date.getDate();

  return day >= 8 && day <= 14;
}

export function getHolidayName(value) {
  const key = formatDate(value);

  if (!key) return null;

  if (isSunday(value)) {
    return "Sunday";
  }

  if (isSecondSaturday(value)) {
    return "Second Saturday";
  }

  return HOLIDAYS[key] || null;
}

export function isHoliday(value) {
  return Boolean(
    getHolidayName(value)
  );
}

export function getDayType(value) {
  const holiday =
    getHolidayName(value);

  if (!holiday) {
    return "working";
  }

  if (holiday === "Sunday") {
    return "sunday";
  }

  if (holiday === "Second Saturday") {
    return "second-saturday";
  }

  return "holiday";
}

export function getHolidayInfo(value) {
  const name =
    getHolidayName(value);

  if (!name) {
    return {
      holiday: false,
      name: null,
      type: "working",
    };
  }

  return {
    holiday: true,
    name,
    type: getDayType(value),
  };
}