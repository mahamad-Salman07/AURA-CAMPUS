import React from "react";
import { Check, X, Clock3 } from "lucide-react";

/*
 * ============================================================
 * AURA CAMPUS — ATTENDANCE ROW
 * ============================================================
 *
 * Supports BOTH timetable formats:
 *
 * 1. Array format
 *
 * [
 *   "09:15",
 *   "10:55",
 *   "Data Mining Lab",
 *   "lab"
 * ]
 *
 * 2. Object format
 *
 * {
 *   start: "09:15",
 *   end: "10:55",
 *   subject: "Data Mining Lab",
 *   type: "lab"
 * }
 *
 * This makes the component compatible with the existing
 * AURA timetable data and future host-created classes.
 * ============================================================
 */

function normalizeClassItem(classItem) {
  if (Array.isArray(classItem)) {
    return {
      start: classItem[0] || "",
      end: classItem[1] || "",
      subject: classItem[2] || "Untitled Class",
      type: classItem[3] || "class",
      faculty: classItem[4] || "",
    };
  }

  if (
    classItem &&
    typeof classItem === "object"
  ) {
    return {
      start: classItem.start || "",
      end: classItem.end || "",
      subject:
        classItem.subject ||
        classItem.name ||
        "Untitled Class",
      type:
        classItem.type ||
        "class",
      faculty:
        classItem.faculty ||
        "",
    };
  }

  return {
    start: "",
    end: "",
    subject: "Untitled Class",
    type: "class",
    faculty: "",
  };
}

function formatType(type) {
  if (!type) {
    return "CLASS";
  }

  const value =
    String(type).trim().toLowerCase();

  if (value === "lab") {
    return "LAB";
  }

  if (value === "class") {
    return "CLASS";
  }

  if (value === "other") {
    return "OTHER";
  }

  return String(type).toUpperCase();
}

export default function AttendanceRow({
  classItem,
  status,
  onMark,
  disabled = false,
}) {
  const item =
    normalizeClassItem(classItem);

  const isLab =
    String(item.type)
      .toLowerCase() === "lab";

  const isPresent =
    status === "present";

  const isAbsent =
    status === "absent";

  const handleMark = (value) => {
    if (disabled) {
      return;
    }

    if (typeof onMark === "function") {
      onMark(value);
    }
  };

  return (
    <article
      className={[
        "class-card",
        isPresent
          ? "attendance-present"
          : "",
        isAbsent
          ? "attendance-absent"
          : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* =====================================================
          TIME
      ===================================================== */}

      <div className="class-time">
        <Clock3 size={17} />

        <div>
          <span>
            {item.start || "--:--"}
          </span>

          <small>
            {item.end || "--:--"}
          </small>
        </div>
      </div>

      {/* =====================================================
          CLASS INFORMATION
      ===================================================== */}

      <div className="class-info">
        <span
          className={
            isLab
              ? "type-pill lab"
              : "type-pill"
          }
        >
          {formatType(item.type)}
        </span>

        <h3
          title={item.subject}
        >
          {item.subject}
        </h3>

        {item.faculty && (
          <small className="muted">
            {item.faculty}
          </small>
        )}
      </div>

      {/* =====================================================
          ATTENDANCE ACTIONS
      ===================================================== */}

      <div className="attendance-actions">
        <button
          type="button"
          className={
            isPresent
              ? "selected present"
              : ""
          }
          disabled={disabled}
          aria-pressed={isPresent}
          aria-label={`Mark ${item.subject} present`}
          onClick={() =>
            handleMark("present")
          }
        >
          <Check size={13} />
          <span>Present</span>
        </button>

        <button
          type="button"
          className={
            isAbsent
              ? "selected absent"
              : ""
          }
          disabled={disabled}
          aria-pressed={isAbsent}
          aria-label={`Mark ${item.subject} absent`}
          onClick={() =>
            handleMark("absent")
          }
        >
          <X size={13} />
          <span>Absent</span>
        </button>
      </div>
    </article>
  );
}