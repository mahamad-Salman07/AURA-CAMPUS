/*
 * ============================================================
 * AURA CAMPUS — ATTENDANCE UTILITY
 * ============================================================
 *
 * Purpose:
 *
 *   - Calculate overall attendance
 *   - Calculate attendance percentage
 *   - Predict future attendance
 *   - Calculate classes required to reach a target percentage
 *   - Support both existing attendance value formats
 *
 * Existing project formats:
 *
 *   "P"        -> Present
 *   "A"        -> Absent
 *
 * App.jsx format:
 *
 *   "present"  -> Present
 *   "absent"   -> Absent
 *
 * This utility supports both formats.
 * ============================================================
 */

/*
 * ============================================================
 * VALUE NORMALIZATION
 * ============================================================
 */

/**
 * Convert an attendance value into a standard value.
 *
 * Supported:
 *
 *   P
 *   p
 *   present
 *   PRESENT
 *   A
 *   a
 *   absent
 *   ABSENT
 *
 * Unknown values return null.
 */
export function normalizeAttendanceValue(value) {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value
    .trim()
    .toLowerCase();

  if (
    normalized === "p" ||
    normalized === "present"
  ) {
    return "present";
  }

  if (
    normalized === "a" ||
    normalized === "absent"
  ) {
    return "absent";
  }

  return null;
}

/**
 * Check whether a value represents Present.
 */
export function isPresent(value) {
  return (
    normalizeAttendanceValue(value) ===
    "present"
  );
}

/**
 * Check whether a value represents Absent.
 */
export function isAbsent(value) {
  return (
    normalizeAttendanceValue(value) ===
    "absent"
  );
}

/*
 * ============================================================
 * RECORD FILTERING
 * ============================================================
 */

/**
 * Determine whether an attendance record belongs
 * to a particular student.
 *
 * Existing storage format:
 *
 *   `${roll}_${something}`
 *
 * Example:
 *
 *   24AFAID001_2026-09-01
 *
 * The function intentionally accepts any record whose
 * key starts with `${roll}_`.
 */
function belongsToRoll(key, roll) {
  if (
    typeof key !== "string" ||
    typeof roll !== "string"
  ) {
    return false;
  }

  return key.startsWith(
    `${roll}_`
  );
}

/**
 * Safely convert an unknown records value into
 * an object.
 */
function normalizeRecords(records) {
  if (
    !records ||
    typeof records !== "object" ||
    Array.isArray(records)
  ) {
    return {};
  }

  return records;
}

/*
 * ============================================================
 * ATTENDANCE CALCULATION
 * ============================================================
 */

/**
 * Calculate attendance for a student.
 *
 * Example:
 *
 *   const result = calculateAttendance(
 *     "24AFAID001",
 *     attendanceRecords
 *   );
 *
 * Returns:
 *
 * {
 *   present: 8,
 *   absent: 2,
 *   total: 10,
 *   percentage: 80
 * }
 *
 * Unknown attendance values are ignored.
 */
export function calculateAttendance(
  roll,
  records
) {
  let present = 0;
  let absent = 0;

  const safeRecords =
    normalizeRecords(records);

  for (
    const [key, value]
    of Object.entries(safeRecords)
  ) {
    if (!belongsToRoll(key, roll)) {
      continue;
    }

    const normalized =
      normalizeAttendanceValue(value);

    if (normalized === "present") {
      present += 1;
    }

    if (normalized === "absent") {
      absent += 1;
    }
  }

  const total =
    present + absent;

  const percentage =
    total === 0
      ? 0
      : Math.round(
          (present / total) * 1000
        ) / 10;

  return {
    present,
    absent,
    total,
    percentage,
  };
}

/*
 * ============================================================
 * PERCENTAGE
 * ============================================================
 */

/**
 * Calculate attendance percentage from present
 * and total classes.
 */
export function calculatePercentage(
  present,
  total
) {
  const safePresent =
    Number(present);

  const safeTotal =
    Number(total);

  if (
    !Number.isFinite(safePresent) ||
    !Number.isFinite(safeTotal) ||
    safeTotal <= 0
  ) {
    return 0;
  }

  const safePresentCount =
    Math.max(
      0,
      Math.min(
        safePresent,
        safeTotal
      )
    );

  return (
    Math.round(
      (safePresentCount /
        safeTotal) *
        1000
    ) / 10
  );
}

/*
 * ============================================================
 * FUTURE ATTENDANCE PREDICTION
 * ============================================================
 */

/**
 * Predict attendance if the student attends
 * all upcoming classes.
 *
 * Existing behavior:
 *
 *   predictAttendance(stats, 5)
 *
 * means:
 *
 *   Assume the student attends the next 5 classes.
 *
 * Example:
 *
 *   Current:
 *     Present = 6
 *     Absent  = 4
 *
 *   Future classes = 5
 *
 *   Predicted:
 *     11 / 15 = 73.3%
 */
export function predictAttendance(
  stats,
  futureClasses = 5
) {
  if (
    !stats ||
    typeof stats !== "object"
  ) {
    return 100;
  }

  const present =
    Number(stats.present);

  const total =
    Number(stats.total);

  if (
    !Number.isFinite(present) ||
    !Number.isFinite(total) ||
    total <= 0
  ) {
    return 100;
  }

  const future =
    Math.max(
      0,
      Math.floor(
        Number(futureClasses) || 0
      )
    );

  return calculatePercentage(
    present + future,
    total + future
  );
}

/*
 * ============================================================
 * REQUIRED CLASSES
 * ============================================================
 */

/**
 * Calculate how many consecutive future classes
 * the student must attend to reach a target percentage.
 *
 * Formula:
 *
 *   (present + x)
 *   ---------------
 *   (total + x)
 *
 *     >= target / 100
 *
 * Example:
 *
 *   Present = 60
 *   Total   = 100
 *   Target  = 75
 *
 * The result is 60 classes.
 *
 * If the student is already above the target,
 * returns 0.
 *
 * Returns null if the target cannot be reached.
 */
export function classesRequiredToReachTarget(
  stats,
  target = 75
) {
  if (
    !stats ||
    typeof stats !== "object"
  ) {
    return null;
  }

  const present =
    Number(stats.present);

  const total =
    Number(stats.total);

  let targetPercentage =
    Number(target);

  if (
    !Number.isFinite(present) ||
    !Number.isFinite(total) ||
    total < 0
  ) {
    return null;
  }

  if (
    !Number.isFinite(targetPercentage)
  ) {
    targetPercentage = 75;
  }

  /*
   * Keep target inside a meaningful range.
   */
  targetPercentage =
    Math.max(
      0,
      Math.min(
        100,
        targetPercentage
      )
    );

  /*
   * No classes recorded.
   *
   * If the target is 0%, no classes are needed.
   * Otherwise, attending one or more future classes
   * gives a meaningful starting point.
   */
  if (total === 0) {
    return targetPercentage === 0
      ? 0
      : 0;
  }

  /*
   * Already at or above target.
   */
  const current =
    calculatePercentage(
      present,
      total
    );

  if (
    current >=
    targetPercentage
  ) {
    return 0;
  }

  /*
   * A target of 100% can only be reached if there
   * are currently no absences.
   *
   * If absences already exist, attending future
   * classes can approach 100% but never reach it.
   */
  if (
    targetPercentage === 100 &&
    present < total
  ) {
    return null;
  }

  const targetRatio =
    targetPercentage / 100;

  /*
   * Solve:
   *
   * (present + x) / (total + x)
   * >= targetRatio
   *
   * present + x
   * >= targetRatio * total
   *   + targetRatio * x
   *
   * x - targetRatio*x
   * >= targetRatio*total - present
   *
   * x(1-targetRatio)
   * >= targetRatio*total - present
   */
  const numerator =
    targetRatio * total -
    present;

  const denominator =
    1 - targetRatio;

  if (denominator <= 0) {
    return null;
  }

  const required =
    Math.ceil(
      numerator /
        denominator
    );

  return Math.max(
    0,
    required
  );
}

/*
 * ============================================================
 * PREDICTION FOR A TARGET
 * ============================================================
 */

/**
 * Return an object describing the student's
 * attendance situation.
 */
export function getAttendancePrediction(
  stats,
  target = 75,
  futureClasses = 5
) {
  const safeStats = {
    present:
      Number(stats?.present) || 0,

    absent:
      Number(stats?.absent) || 0,

    total:
      Number(stats?.total) || 0,

    percentage:
      Number(stats?.percentage) || 0,
  };

  const required =
    classesRequiredToReachTarget(
      safeStats,
      target
    );

  const predicted =
    predictAttendance(
      safeStats,
      futureClasses
    );

  const current =
    safeStats.total === 0
      ? 0
      : calculatePercentage(
          safeStats.present,
          safeStats.total
        );

  return {
    current,
    predicted,
    target,
    classesRequired:
      required,
    isAboveTarget:
      current >= target,
    isAtRisk:
      current < target,
    canReachTarget:
      required !== null,
  };
}

/*
 * ============================================================
 * ATTENDANCE STATUS
 * ============================================================
 */

/**
 * Return a simple UI-friendly attendance status.
 *
 *   >= 85 -> excellent
 *   >= 75 -> healthy
 *   >= 65 -> warning
 *   <  65 -> critical
 */
export function getAttendanceStatus(
  percentage
) {
  const value =
    Number(percentage);

  if (!Number.isFinite(value)) {
    return "critical";
  }

  if (value >= 85) {
    return "excellent";
  }

  if (value >= 75) {
    return "healthy";
  }

  if (value >= 65) {
    return "warning";
  }

  return "critical";
}

/**
 * Return a user-facing status label.
 */
export function getAttendanceStatusLabel(
  percentage
) {
  const status =
    getAttendanceStatus(
      percentage
    );

  switch (status) {
    case "excellent":
      return "Excellent";

    case "healthy":
      return "Healthy";

    case "warning":
      return "Warning";

    case "critical":
      return "Critical";

    default:
      return "Unknown";
  }
}

/*
 * ============================================================
 * SUBJECT-WISE ATTENDANCE
 * ============================================================
 */

/**
 * Calculate attendance from subject-specific records.
 *
 * Supported record structures:
 *
 * 1. Array:
 *
 * [
 *   {
 *     subject: "Data Mining",
 *     status: "present"
 *   },
 *   {
 *     subject: "Data Mining",
 *     status: "absent"
 *   }
 * ]
 *
 * 2. Object:
 *
 * {
 *   "Data Mining": [
 *     "present",
 *     "absent"
 *   ]
 * }
 *
 * The function returns:
 *
 * {
 *   "Data Mining": {
 *      present: 1,
 *      absent: 1,
 *      total: 2,
 *      percentage: 50
 *   }
 * }
 */
export function calculateSubjectAttendance(
  records
) {
  const result = {};

  /*
   * Array-based records.
   */
  if (Array.isArray(records)) {
    for (
      const record
      of records
    ) {
      if (
        !record ||
        typeof record !== "object"
      ) {
        continue;
      }

      const subject =
        String(
          record.subject || ""
        ).trim();

      if (!subject) {
        continue;
      }

      const status =
        normalizeAttendanceValue(
          record.status
        );

      if (!status) {
        continue;
      }

      if (!result[subject]) {
        result[subject] = {
          present: 0,
          absent: 0,
          total: 0,
          percentage: 0,
        };
      }

      if (status === "present") {
        result[subject].present += 1;
      }

      if (status === "absent") {
        result[subject].absent += 1;
      }

      result[subject].total += 1;

      result[subject].percentage =
        calculatePercentage(
          result[subject].present,
          result[subject].total
        );
    }

    return result;
  }

  /*
   * Object-based records.
   */
  if (
    records &&
    typeof records === "object" &&
    !Array.isArray(records)
  ) {
    for (
      const [
        subject,
        values
      ]
      of Object.entries(records)
    ) {
      if (!Array.isArray(values)) {
        continue;
      }

      let present = 0;
      let absent = 0;

      for (
        const value
        of values
      ) {
        const status =
          normalizeAttendanceValue(
            value
          );

        if (status === "present") {
          present += 1;
        }

        if (status === "absent") {
          absent += 1;
        }
      }

      const total =
        present + absent;

      result[subject] = {
        present,
        absent,
        total,
        percentage:
          calculatePercentage(
            present,
            total
          ),
      };
    }
  }

  return result;
}

/*
 * ============================================================
 * MONTHLY ATTENDANCE
 * ============================================================
 */

/**
 * Calculate attendance grouped by month.
 *
 * Expected record keys can contain a date:
 *
 *   24AFAID001_2026-09-01
 *
 * or:
 *
 *   anything_2026-09-01
 *
 * Returns:
 *
 * {
 *   "2026-09": {
 *     present: 10,
 *     absent: 2,
 *     total: 12,
 *     percentage: 83.3
 *   }
 * }
 */
export function calculateMonthlyAttendance(
  roll,
  records
) {
  const result = {};

  const safeRecords =
    normalizeRecords(records);

  for (
    const [key, value]
    of Object.entries(safeRecords)
  ) {
    if (!belongsToRoll(key, roll)) {
      continue;
    }

    const match =
      key.match(
        /(\d{4}-\d{2}-\d{2})/
      );

    if (!match) {
      continue;
    }

    const month =
      match[1].slice(0, 7);

    const status =
      normalizeAttendanceValue(
        value
      );

    if (!status) {
      continue;
    }

    if (!result[month]) {
      result[month] = {
        present: 0,
        absent: 0,
        total: 0,
        percentage: 0,
      };
    }

    if (status === "present") {
      result[month].present += 1;
    }

    if (status === "absent") {
      result[month].absent += 1;
    }

    result[month].total += 1;

    result[month].percentage =
      calculatePercentage(
        result[month].present,
        result[month].total
      );
  }

  return result;
}

/*
 * ============================================================
 * SUMMARY
 * ============================================================
 */

/**
 * Create a complete attendance summary for a student.
 */
export function getAttendanceSummary(
  roll,
  records,
  target = 75
) {
  const stats =
    calculateAttendance(
      roll,
      records
    );

  const prediction =
    getAttendancePrediction(
      stats,
      target
    );

  return {
    ...stats,
    status:
      getAttendanceStatus(
        stats.percentage
      ),
    statusLabel:
      getAttendanceStatusLabel(
        stats.percentage
      ),
    target,
    prediction,
  };
}