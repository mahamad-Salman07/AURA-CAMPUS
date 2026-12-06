import "./skeuomorphic.css";
import React, { useMemo, useState } from "react";

import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  GraduationCap,
  LayoutDashboard,
  Mail,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
  X,
  XCircle,
} from "lucide-react";

/* =========================================================
   CONSTANTS
========================================================= */

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const PERIOD_TYPES = [
  "Class",
  "Lab",
  "Break",
  "Holiday",
];

const HOST_NAV = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    id: "classes",
    label: "Classes",
    icon: CalendarDays,
  },
  {
    id: "attendance",
    label: "Attendance",
    icon: BarChart3,
  },
  {
    id: "students",
    label: "Students",
    icon: Users,
  },
  {
    id: "holidays",
    label: "Holidays",
    icon: ShieldCheck,
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
  },
  {
    id: "support",
    label: "Support requests",
    icon: Mail,
  },
];

/* =========================================================
   HELPERS
========================================================= */

function makeHostId(prefix = "item") {
  return `${prefix}_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 9)}`;
}

function formatDate(dateValue) {
  if (!dateValue) return "—";

  const date = new Date(`${dateValue}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return dateValue;
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getSectionFromRoll(roll = "") {
  const number = Number(
    String(roll).slice(-3)
  );

  if (number >= 1 && number <= 58) {
    return "A";
  }

  if (number >= 59 && number <= 114) {
    return "B";
  }

  return "—";
}

function getInitials(name = "") {
  const result = String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("");

  return result.toUpperCase() || "H";
}

function getTotalPeriods(timetable) {
  if (!timetable) return 0;

  return Object.values(timetable).reduce(
    (sectionTotal, section) => {
      if (!section) return sectionTotal;

      return (
        sectionTotal +
        Object.values(section).reduce(
          (dayTotal, periods) => {
            if (!Array.isArray(periods)) {
              return dayTotal;
            }

            return (
              dayTotal +
              periods.filter(
                (period) =>
                  period &&
                  period[3] !== "Break" &&
                  period[3] !== "Holiday"
              ).length
            );
          },
          0
        )
      );
    },
    0
  );
}

function getTotalLabs(timetable) {
  if (!timetable) return 0;

  return Object.values(timetable).reduce(
    (sectionTotal, section) => {
      if (!section) return sectionTotal;

      return (
        sectionTotal +
        Object.values(section).reduce(
          (dayTotal, periods) => {
            if (!Array.isArray(periods)) {
              return dayTotal;
            }

            return (
              dayTotal +
              periods.filter(
                (period) =>
                  period &&
                  String(period[3]).toLowerCase() ===
                    "lab"
              ).length
            );
          },
          0
        )
      );
    },
    0
  );
}

function getTotalBreaks(timetable) {
  if (!timetable) return 0;

  return Object.values(timetable).reduce(
    (sectionTotal, section) => {
      if (!section) return sectionTotal;

      return (
        sectionTotal +
        Object.values(section).reduce(
          (dayTotal, periods) => {
            if (!Array.isArray(periods)) {
              return dayTotal;
            }

            return (
              dayTotal +
              periods.filter(
                (period) =>
                  period &&
                  String(period[3]).toLowerCase() ===
                    "break"
              ).length
            );
          },
          0
        )
      );
    },
    0
  );
}

function getAttendanceStats(attendance = {}) {
  const records = Object.values(
    attendance || {}
  );

  const present = records.filter(
    (value) => value === "present"
  ).length;

  const absent = records.filter(
    (value) => value === "absent"
  ).length;

  const total = present + absent;

  const percentage =
    total > 0
      ? Math.round((present / total) * 100)
      : 0;

  return {
    total,
    present,
    absent,
    percentage,
  };
}

/* =========================================================
   SHARED UI
========================================================= */

function StatCard({
  icon: Icon,
  label,
  value,
  description,
  tone = "cyan",
}) {
  return (
    <div className={`host-stat-card ${tone}`}>
      <div className="host-stat-icon">
        <Icon size={20} />
      </div>

      <div className="host-stat-content">
        <span>{label}</span>

        <strong>{value}</strong>

        {description && (
          <small>{description}</small>
        )}
      </div>
    </div>
  );
}

function SectionBadge({ section }) {
  return (
    <span className="host-section-badge">
      Section {section}
    </span>
  );
}

function EmptyState({
  icon: Icon = AlertTriangle,
  title,
  description,
}) {
  return (
    <div className="host-empty">
      <div className="host-empty-icon">
        <Icon size={28} />
      </div>

      <h3>{title}</h3>

      {description && (
        <p>{description}</p>
      )}
    </div>
  );
}

function PageHeader({
  eyebrow,
  title,
  description,
  action,
}) {
  return (
    <div className="host-page-header">
      <div>
        {eyebrow && (
          <div className="host-eyebrow">
            {eyebrow}
          </div>
        )}

        <h1>{title}</h1>

        {description && (
          <p>{description}</p>
        )}
      </div>

      {action && (
        <div className="host-page-action">
          {action}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   DASHBOARD
========================================================= */

function HostDashboard({
  students,
  timetable,
  holidays,
  settings,
  attendance,
  onNavigate,
}) {
  const totalPeriods =
    getTotalPeriods(timetable);

  const totalLabs =
    getTotalLabs(timetable);

  const totalBreaks =
    getTotalBreaks(timetable);

  const attendanceStats =
    getAttendanceStats(attendance);

  const sectionAStudents = students.filter(
    (student) =>
      String(student.section).toUpperCase() ===
      "A"
  ).length;

  const sectionBStudents = students.filter(
    (student) =>
      String(student.section).toUpperCase() ===
      "B"
  ).length;

  return (
    <div className="host-page">
      <PageHeader
        eyebrow="AURA CAMPUS • HOST CONTROL"
        title="Campus overview"
        description="Manage students, attendance, timetable, holidays and academic configuration from one place."
      />

      {/* ===================================================
          WELCOME BANNER
      =================================================== */}

      <section className="host-welcome">
        <div className="host-welcome-glow" />

        <div className="host-welcome-content">
          <div className="host-welcome-icon">
            <ShieldCheck size={28} />
          </div>

          <div>
            <span>SECURE HOST ACCESS</span>

            <h2>
              Welcome to AURA Administration
            </h2>

            <p>
              You have complete control over the
              academic data displayed to students.
            </p>
          </div>
        </div>

        <div className="host-welcome-status">
          <span className="status-dot" />
          Administrator
        </div>
      </section>

      {/* ===================================================
          MAIN STATS
      =================================================== */}

      <section className="host-stat-grid">
        <StatCard
          icon={Users}
          label="Registered students"
          value={students.length}
          description="Student accounts"
          tone="cyan"
        />

        <StatCard
          icon={CalendarDays}
          label="Scheduled periods"
          value={totalPeriods}
          description="Class + lab periods"
          tone="blue"
        />

        <StatCard
          icon={GraduationCap}
          label="Lab periods"
          value={totalLabs}
          description="Across both sections"
          tone="violet"
        />

        <StatCard
          icon={ShieldCheck}
          label="Holidays"
          value={holidays.length}
          description="Configured dates"
          tone="green"
        />
      </section>

      {/* ===================================================
          ATTENDANCE
      =================================================== */}

      <section className="host-panel host-attendance-overview">
        <div className="host-panel-heading">
          <div>
            <span className="host-panel-eyebrow">
              ATTENDANCE
            </span>

            <h2>
              Attendance overview
            </h2>

            <p>
              Attendance records currently stored
              in AURA.
            </p>
          </div>

          <button
            className="host-secondary-btn"
            type="button"
            onClick={() =>
              onNavigate("attendance")
            }
          >
            Manage attendance
          </button>
        </div>

        <div className="host-attendance-grid">
          <div className="host-attendance-circle">
            <div>
              <strong>
                {attendanceStats.percentage}%
              </strong>

              <span>Recorded</span>
            </div>
          </div>

          <div className="host-attendance-metrics">
            <div>
              <span>Present</span>
              <strong>
                {attendanceStats.present}
              </strong>
            </div>

            <div>
              <span>Absent</span>
              <strong>
                {attendanceStats.absent}
              </strong>
            </div>

            <div>
              <span>Total marked</span>
              <strong>
                {attendanceStats.total}
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================
          SECTIONS
      =================================================== */}

      <section className="host-two-column">
        <div className="host-panel">
          <div className="host-panel-heading compact">
            <div>
              <span className="host-panel-eyebrow">
                STUDENT DISTRIBUTION
              </span>

              <h2>Sections</h2>
            </div>
          </div>

          <div className="host-section-stats">
            <div className="host-section-card section-a">
              <div className="host-section-letter">
                A
              </div>

              <div>
                <strong>Section A</strong>
                <span>
                  {settings.sectionAStart} –
                  {settings.sectionAEnd}
                </span>
              </div>

              <b>{sectionAStudents}</b>
            </div>

            <div className="host-section-card section-b">
              <div className="host-section-letter">
                B
              </div>

              <div>
                <strong>Section B</strong>
                <span>
                  {settings.sectionBStart} –
                  {settings.sectionBEnd}
                </span>
              </div>

              <b>{sectionBStudents}</b>
            </div>
          </div>
        </div>

        <div className="host-panel">
          <div className="host-panel-heading compact">
            <div>
              <span className="host-panel-eyebrow">
                CONFIGURATION
              </span>

              <h2>Academic setup</h2>
            </div>
          </div>

          <div className="host-info-list">
            <div>
              <span>University</span>
              <strong>
                {settings.college}
              </strong>
            </div>

            <div>
              <span>Campus</span>
              <strong>
                {settings.campus}
              </strong>
            </div>

            <div>
              <span>Department</span>
              <strong>
                {settings.department}
              </strong>
            </div>

            <div>
              <span>Year</span>
              <strong>
                {settings.year}
              </strong>
            </div>

            <div>
              <span>Data available until</span>
              <strong>
                {formatDate(
                  settings.dataEndDate
                )}
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================
          QUICK ACTIONS
      =================================================== */}

      <section className="host-panel">
        <div className="host-panel-heading">
          <div>
            <span className="host-panel-eyebrow">
              QUICK ACTIONS
            </span>

            <h2>Manage AURA</h2>

            <p>
              Quickly access the areas you use most.
            </p>
          </div>
        </div>

        <div className="host-quick-grid">
          <button
            type="button"
            onClick={() =>
              onNavigate("classes")
            }
          >
            <CalendarDays />
            <strong>Manage classes</strong>
            <span>Edit timetable</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onNavigate("attendance")
            }
          >
            <BarChart3 />
            <strong>Mark attendance</strong>
            <span>Present / absent</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onNavigate("students")
            }
          >
            <Users />
            <strong>Students</strong>
            <span>View accounts</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onNavigate("holidays")
            }
          >
            <ShieldCheck />
            <strong>Holidays</strong>
            <span>Academic calendar</span>
          </button>
        </div>
      </section>

      <div className="host-mini-stats">
        <span>
          {totalPeriods} teaching periods
        </span>

        <span>
          {totalLabs} labs
        </span>

        <span>
          {totalBreaks} breaks
        </span>

        <span>
          {students.length} registered students
        </span>
      </div>
    </div>
  );
}

/* =========================================================
   CLASSES
========================================================= */

function HostClasses({
  timetable,
  setTimetable,
}) {
  const [section, setSection] =
    useState("A");

  const [day, setDay] =
    useState("Monday");

  const [start, setStart] =
    useState("09:00");

  const [end, setEnd] =
    useState("10:00");

  const [subject, setSubject] =
    useState("");

  const [type, setType] =
    useState("Class");

  const [message, setMessage] =
    useState("");

  const periods =
    timetable?.[section]?.[day] || [];

  // Use only real subjects already present in the AURA timetable.
  // Both sections share the same list; no unrelated hard-coded subjects.
  // Holiday is provided separately in the dropdown below.
  const subjectOptions = useMemo(() => {
    const existingSubjects = new Set();

    ["A", "B"].forEach((sectionKey) => {
      const sectionDays = timetable?.[sectionKey] || {};

      Object.values(sectionDays).forEach((dayPeriods) => {
        if (!Array.isArray(dayPeriods)) return;

        dayPeriods.forEach((period) => {
          const name = String(period?.[2] || "").trim();
          const periodType = String(period?.[3] || "").toLowerCase();

          if (
            name &&
            periodType !== "break" &&
            periodType !== "holiday" &&
            name.toLowerCase() !== "holiday"
          ) {
            existingSubjects.add(name);
          }
        });
      });
    });

    return [...existingSubjects].sort((a, b) =>
      a.localeCompare(b)
    );
  }, [timetable]);

  const addPeriod = (event) => {
    event.preventDefault();

    setMessage("");

    const selectedSubject =
      type === "Holiday" ? "Holiday" : subject.trim();

    if (!selectedSubject) {
      setMessage("Select a subject or activity.");
      return;
    }

    if (start >= end) {
      setMessage(
        "End time must be later than start time."
      );
      return;
    }

    const newPeriod = [
      start,
      end,
      selectedSubject,
      type,
    ];

    setTimetable((current) => ({
      ...current,

      [section]: {
        ...(current?.[section] || {}),

        [day]: [
          ...(current?.[section]?.[day] ||
            []),
          newPeriod,
        ],
      },
    }));

    setSubject("");
    setMessage("Period added successfully.");
  };

  const deletePeriod = (index) => {
    const confirmed = window.confirm(
      "Remove this timetable period?"
    );

    if (!confirmed) return;

    setTimetable((current) => ({
      ...current,

      [section]: {
        ...(current?.[section] || {}),

        [day]: (
          current?.[section]?.[day] || []
        ).filter(
          (_, itemIndex) =>
            itemIndex !== index
        ),
      },
    }));
  };

  return (
    <div className="host-page">
      <PageHeader
        eyebrow="TIMETABLE MANAGEMENT"
        title="Classes"
        description="Create and manage the timetable for Section A and Section B."
      />

      {/* SECTION SWITCHER */}

      <div className="host-section-switcher">
        <button
          type="button"
          className={
            section === "A" ? "active" : ""
          }
          onClick={() => setSection("A")}
        >
          <span>A</span>
          Section A
        </button>

        <button
          type="button"
          className={
            section === "B" ? "active" : ""
          }
          onClick={() => setSection("B")}
        >
          <span>B</span>
          Section B
        </button>
      </div>

      {/* ADD PERIOD */}

      <section className="host-panel">
        <div className="host-panel-heading">
          <div>
            <span className="host-panel-eyebrow">
              ADD PERIOD
            </span>

            <h2>
              Create timetable entry
            </h2>

            <p>
              Add a class, lab or break to the
              selected day.
            </p>
          </div>

          <SectionBadge
            section={section}
          />
        </div>

        <form
          className="host-form"
          onSubmit={addPeriod}
        >
          <div className="host-form-grid">
            <label>
              Day

              <select
                value={day}
                onChange={(event) =>
                  setDay(event.target.value)
                }
              >
                {DAYS.map((item) => (
                  <option
                    key={item}
                    value={item}
                  >
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Type

              <select
                value={type}
                onChange={(event) => {
                  const nextType = event.target.value;
                  setType(nextType);
                  if (nextType === "Holiday") {
                    setSubject("Holiday");
                  } else if (subject === "Holiday") {
                    setSubject("");
                  }
                }}
              >
                {PERIOD_TYPES.map(
                  (item) => (
                    <option
                      key={item}
                      value={item}
                    >
                      {item}
                    </option>
                  )
                )}
              </select>
            </label>

            <label>
              Start

              <input
                type="time"
                value={start}
                onChange={(event) =>
                  setStart(event.target.value)
                }
              />
            </label>

            <label>
              End

              <input
                type="time"
                value={end}
                onChange={(event) =>
                  setEnd(event.target.value)
                }
              />
            </label>
          </div>

          <label>
            Subject / activity

            <select
              value={subject}
              onChange={(event) => {
                const value = event.target.value;
                setSubject(value);
                if (value === "Holiday") {
                  setType("Holiday");
                } else if (type === "Holiday") {
                  setType("Class");
                }
              }}
              required
            >
              <option value="" disabled>
                Select a subject
              </option>
              {subjectOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
              <option value="Holiday">Holiday</option>
            </select>
          </label>

          {message && (
            <div className="host-form-message">
              {message}
            </div>
          )}

          <button
            className="host-primary-btn"
            type="submit"
          >
            <Plus size={18} />
            Add to timetable
          </button>
        </form>
      </section>

      {/* PERIOD LIST */}

      <section className="host-panel">
        <div className="host-panel-heading">
          <div>
            <span className="host-panel-eyebrow">
              SECTION {section}
            </span>

            <h2>{day}</h2>

            <p>
              {periods.length} scheduled
              period
              {periods.length === 1
                ? ""
                : "s"}
            </p>
          </div>
        </div>

        {periods.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No periods scheduled"
            description={`There are no periods configured for Section ${section} on ${day}.`}
          />
        ) : (
          <div className="host-period-list">
            {periods.map(
              (period, index) => {
                const [
                  periodStart,
                  periodEnd,
                  periodName,
                  periodType,
                ] = period;

                const isLab =
                  String(
                    periodType
                  ).toLowerCase() ===
                  "lab";

                const isBreak =
                  String(
                    periodType
                  ).toLowerCase() ===
                  "break";

                const isHoliday =
                  String(periodType).toLowerCase() === "holiday";

                return (
                  <div
                    className={`host-period ${
                      isLab
                        ? "lab"
                        : isBreak
                        ? "break"
                        : isHoliday
                        ? "holiday"
                        : ""
                    }`}
                    key={`${periodStart}-${index}`}
                  >
                    <div className="host-period-time">
                      <Clock3 size={18} />

                      <div>
                        <strong>
                          {periodStart}
                        </strong>

                        <span>
                          {periodEnd}
                        </span>
                      </div>
                    </div>

                    <div className="host-period-main">
                      <span className="host-type-pill">
                        {periodType}
                      </span>

                      <strong>
                        {periodName}
                      </strong>
                    </div>

                    <button
                      className="host-danger-icon"
                      type="button"
                      onClick={() =>
                        deletePeriod(index)
                      }
                      title="Delete period"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                );
              }
            )}
          </div>
        )}
      </section>
    </div>
  );
}

/* =========================================================
   ATTENDANCE
========================================================= */

function HostAttendance({
  students,
  timetable,
  attendance,
  setAttendance,
}) {
  const [section, setSection] =
    useState("A");

  const [date, setDate] =
    useState("");

  const [selectedStudent, setSelectedStudent] =
    useState("");

  const [selectedPeriod, setSelectedPeriod] =
    useState("");

  const [search, setSearch] =
    useState("");

  const sectionStudents =
    students.filter(
      (student) =>
        String(student.section)
          .toUpperCase() === section
    );

  const filteredStudents =
    sectionStudents.filter((student) =>
      `${student.roll} ${student.name}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );

  const dayName = date
    ? new Date(
        `${date}T00:00:00`
      ).toLocaleDateString("en-US", {
        weekday: "long",
      })
    : "Monday";

  const periods =
    timetable?.[section]?.[dayName] || [];

  const classPeriods =
    periods.filter(
      (period) =>
        period &&
        period[3] !== "Break" &&
                  period[3] !== "Holiday"
    );

  const attendanceKey =
    selectedStudent &&
    date &&
    selectedPeriod
      ? `${selectedStudent}_${date}_${selectedPeriod}`
      : "";

  const currentStatus =
    attendanceKey
      ? attendance?.[attendanceKey]
      : null;

  const markAttendance = (status) => {
    if (!attendanceKey) return;

    setAttendance((current) => {
      const next = {
        ...(current || {}),
      };

      if (
        next[attendanceKey] === status
      ) {
        delete next[attendanceKey];
      } else {
        next[attendanceKey] = status;
      }

      return next;
    });
  };

  return (
    <div className="host-page">
      <PageHeader
        eyebrow="ATTENDANCE CONTROL"
        title="Attendance"
        description="Manually manage attendance records for any student and scheduled class."
      />

      <div className="host-warning">
        <AlertTriangle size={18} />

        <div>
          <strong>
            Host attendance control
          </strong>

          <p>
            You can mark Present or Absent for
            any configured class. Clicking the
            same status again removes the
            selection.
          </p>
        </div>
      </div>

      {/* SECTION */}

      <div className="host-section-switcher">
        <button
          type="button"
          className={
            section === "A" ? "active" : ""
          }
          onClick={() => {
            setSection("A");
            setSelectedStudent("");
          }}
        >
          <span>A</span>
          Section A
        </button>

        <button
          type="button"
          className={
            section === "B" ? "active" : ""
          }
          onClick={() => {
            setSection("B");
            setSelectedStudent("");
          }}
        >
          <span>B</span>
          Section B
        </button>
      </div>

      <section className="host-panel">
        <div className="host-panel-heading">
          <div>
            <span className="host-panel-eyebrow">
              SELECT CLASS
            </span>

            <h2>
              Attendance record
            </h2>
          </div>
        </div>

        <div className="host-form-grid">
          <label>
            Date

            <input
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                setSelectedPeriod("");
              }}
            />
          </label>

          <label>
            Class

            <select
              value={selectedPeriod}
              onChange={(event) =>
                setSelectedPeriod(
                  event.target.value
                )
              }
            >
              <option value="">
                Select class
              </option>

              {classPeriods.map(
                (period, index) => (
                  <option
                    key={`${period[0]}-${index}`}
                    value={index}
                  >
                    {period[0]} – {period[1]} •{" "}
                    {period[2]}
                  </option>
                )
              )}
            </select>
          </label>
        </div>

        {date &&
          classPeriods.length === 0 && (
            <div className="host-inline-empty">
              <CalendarDays size={18} />
              No classes are scheduled for{" "}
              {dayName}.
            </div>
          )}
      </section>

      <section className="host-panel">
        <div className="host-panel-heading">
          <div>
            <span className="host-panel-eyebrow">
              STUDENTS
            </span>

            <h2>
              Section {section}
            </h2>

            <p>
              Select a student to mark attendance.
            </p>
          </div>

          <div className="host-search">
            <Search size={17} />

            <input
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search student..."
            />
          </div>
        </div>

        <div className="host-student-attendance-list">
          {filteredStudents.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No students found"
              description="Register students first or change your search."
            />
          ) : (
            filteredStudents.map(
              (student) => {
                const active =
                  selectedStudent ===
                  student.id;

                return (
                  <button
                    type="button"
                    className={`host-student-attendance ${
                      active
                        ? "selected"
                        : ""
                    }`}
                    key={student.id}
                    onClick={() =>
                      setSelectedStudent(
                        student.id
                      )
                    }
                  >
                    <div className="host-avatar">
                      {getInitials(
                        student.name
                      )}
                    </div>

                    <div>
                      <strong>
                        {student.name}
                      </strong>

                      <span>
                        {student.roll}
                      </span>
                    </div>

                    {active && (
                      <Check size={19} />
                    )}
                  </button>
                );
              }
            )
          )}
        </div>
      </section>

      {/* MARKING */}

      {selectedStudent &&
        date &&
        selectedPeriod !== "" && (
          <section className="host-panel host-mark-panel">
            <div className="host-panel-heading">
              <div>
                <span className="host-panel-eyebrow">
                  MARK ATTENDANCE
                </span>

                <h2>
                  {(() => {
                    const student =
                      students.find(
                        (item) =>
                          item.id ===
                          selectedStudent
                      );

                    return (
                      student?.name ||
                      "Student"
                    );
                  })()}
                </h2>
              </div>
            </div>

            <div className="host-mark-actions">
              <button
                type="button"
                className={`host-present-btn ${
                  currentStatus ===
                  "present"
                    ? "selected"
                    : ""
                }`}
                onClick={() =>
                  markAttendance(
                    "present"
                  )
                }
              >
                <Check size={20} />
                Present
              </button>

              <button
                type="button"
                className={`host-absent-btn ${
                  currentStatus ===
                  "absent"
                    ? "selected"
                    : ""
                }`}
                onClick={() =>
                  markAttendance(
                    "absent"
                  )
                }
              >
                <X size={20} />
                Absent
              </button>

              {currentStatus && (
                <span className="host-current-status">
                  Currently marked{" "}
                  <strong>
                    {currentStatus}
                  </strong>
                  . Click the same button again
                  to remove it.
                </span>
              )}
            </div>
          </section>
        )}
    </div>
  );
}

/* =========================================================
   STUDENTS
========================================================= */

function HostStudents({
  students,
  setStudents,
}) {
  const [search, setSearch] =
    useState("");

  const [section, setSection] =
    useState("all");

  const filtered =
    students.filter((student) => {
      const matchesSearch =
        `${student.roll} ${student.name} ${
          student.email || ""
        }`
          .toLowerCase()
          .includes(
            search.toLowerCase()
          );

      const matchesSection =
        section === "all" ||
        String(student.section).toUpperCase() ===
          section;

      return (
        matchesSearch &&
        matchesSection
      );
    });

  const deleteStudent = (student) => {
    const confirmed =
      window.confirm(
        `Delete ${student.name} (${student.roll})?`
      );

    if (!confirmed) return;

    setStudents((current) =>
      current.filter(
        (item) =>
          item.id !== student.id
      )
    );
  };

  return (
    <div className="host-page">
      <PageHeader
        eyebrow="STUDENT MANAGEMENT"
        title="Students"
        description="View and manage registered student accounts."
      />

      <section className="host-panel">
        <div className="host-toolbar">
          <div className="host-search host-search-large">
            <Search size={18} />

            <input
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search roll number, name or email..."
            />
          </div>

          <select
            className="host-filter"
            value={section}
            onChange={(event) =>
              setSection(event.target.value)
            }
          >
            <option value="all">
              All sections
            </option>

            <option value="A">
              Section A
            </option>

            <option value="B">
              Section B
            </option>
          </select>
        </div>
      </section>

      <section className="host-panel">
        <div className="host-panel-heading">
          <div>
            <span className="host-panel-eyebrow">
              REGISTERED ACCOUNTS
            </span>

            <h2>
              {filtered.length} student
              {filtered.length === 1
                ? ""
                : "s"}
            </h2>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No students found"
            description="No registered students match your current filters."
          />
        ) : (
          <div className="host-student-list">
            {filtered.map((student) => (
              <div
                className="host-student-row"
                key={student.id}
              >
                <div className="host-avatar">
                  {getInitials(
                    student.name
                  )}
                </div>

                <div className="host-student-info">
                  <strong>
                    {student.name}
                  </strong>

                  <span>
                    {student.roll}
                  </span>

                  {student.email && (
                    <small>
                      {student.email}
                    </small>
                  )}
                </div>

                <SectionBadge
                  section={
                    student.section ||
                    getSectionFromRoll(
                      student.roll
                    )
                  }
                />

                <button
                  type="button"
                  className="host-danger-icon"
                  onClick={() =>
                    deleteStudent(student)
                  }
                  title="Delete student"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* =========================================================
   HOLIDAYS
========================================================= */

function HostHolidays({
  holidays,
  setHolidays,
}) {
  const [date, setDate] =
    useState("");

  const [name, setName] =
    useState("");

  const [error, setError] =
    useState("");

  const addHoliday = (event) => {
    event.preventDefault();

    setError("");

    if (!date) {
      setError("Select a holiday date.");
      return;
    }

    const exists = holidays.some(
      (holiday) =>
        holiday.date === date
    );

    if (exists) {
      setError(
        "A holiday already exists for this date."
      );
      return;
    }

    setHolidays((current) => [
      ...current,

      {
        id: makeHostId("holiday"),
        date,
        name:
          name.trim() ||
          "Holiday",
      },
    ]);

    setDate("");
    setName("");
  };

  const removeHoliday = (holiday) => {
    const confirmed =
      window.confirm(
        `Remove ${holiday.name} on ${formatDate(
          holiday.date
        )}?`
      );

    if (!confirmed) return;

    setHolidays((current) =>
      current.filter(
        (item) =>
          item.id !== holiday.id
      )
    );
  };

  const sortedHolidays =
    [...holidays].sort((a, b) =>
      String(a.date).localeCompare(
        String(b.date)
      )
    );

  return (
    <div className="host-page">
      <PageHeader
        eyebrow="ACADEMIC CALENDAR"
        title="Holidays"
        description="Configure official holidays and no-class dates."
      />

      <section className="host-panel">
        <div className="host-panel-heading">
          <div>
            <span className="host-panel-eyebrow">
              ADD HOLIDAY
            </span>

            <h2>
              Academic calendar
            </h2>

            <p>
              Sundays are handled automatically.
            </p>
          </div>
        </div>

        <form
          className="host-form"
          onSubmit={addHoliday}
        >
          <div className="host-form-grid">
            <label>
              Date

              <input
                type="date"
                value={date}
                onChange={(event) =>
                  setDate(event.target.value)
                }
              />
            </label>

            <label>
              Holiday name

              <input
                value={name}
                onChange={(event) =>
                  setName(event.target.value)
                }
                placeholder="Example: Dasara Holiday"
              />
            </label>
          </div>

          {error && (
            <div className="host-error">
              <AlertTriangle size={17} />
              {error}
            </div>
          )}

          <button
            type="submit"
            className="host-primary-btn"
          >
            <Plus size={18} />
            Add holiday
          </button>
        </form>
      </section>

      <section className="host-panel">
        <div className="host-panel-heading">
          <div>
            <span className="host-panel-eyebrow">
              CONFIGURED HOLIDAYS
            </span>

            <h2>
              {sortedHolidays.length} holiday
              {sortedHolidays.length === 1
                ? ""
                : "s"}
            </h2>
          </div>
        </div>

        {sortedHolidays.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No holidays configured"
            description="Add official holidays above."
          />
        ) : (
          <div className="host-holiday-list">
            {sortedHolidays.map(
              (holiday) => (
                <div
                  className="host-holiday-row"
                  key={holiday.id}
                >
                  <div className="host-calendar-icon">
                    <CalendarDays size={20} />
                  </div>

                  <div>
                    <strong>
                      {holiday.name}
                    </strong>

                    <span>
                      {formatDate(
                        holiday.date
                      )}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="host-danger-icon"
                    onClick={() =>
                      removeHoliday(
                        holiday
                      )
                    }
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              )
            )}
          </div>
        )}
      </section>
    </div>
  );
}

/* =========================================================
   SETTINGS
========================================================= */

function HostSettings({
  settings,
  setSettings,
}) {
  const update = (
    key,
    value
  ) => {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));
  };

  return (
    <div className="host-page">
      <PageHeader
        eyebrow="SYSTEM CONFIGURATION"
        title="Settings"
        description="Control the academic information used throughout AURA Campus."
      />

      <section className="host-panel">
        <div className="host-panel-heading">
          <div>
            <span className="host-panel-eyebrow">
              INSTITUTION
            </span>

            <h2>
              Academic information
            </h2>
          </div>
        </div>

        <div className="host-form">
          <div className="host-form-grid">
            <label>
              University

              <input
                value={settings.college}
                onChange={(event) =>
                  update(
                    "college",
                    event.target.value
                  )
                }
              />
            </label>

            <label>
              Campus

              <input
                value={settings.campus}
                onChange={(event) =>
                  update(
                    "campus",
                    event.target.value
                  )
                }
              />
            </label>

            <label>
              Department

              <input
                value={settings.department}
                onChange={(event) =>
                  update(
                    "department",
                    event.target.value
                  )
                }
              />
            </label>

            <label>
              Academic year

              <input
                value={settings.year}
                onChange={(event) =>
                  update(
                    "year",
                    event.target.value
                  )
                }
              />
            </label>

            <label>
              Timetable available until

              <input
                type="date"
                value={
                  settings.dataEndDate ||
                  ""
                }
                onChange={(event) =>
                  update(
                    "dataEndDate",
                    event.target.value
                  )
                }
              />
            </label>
          </div>
        </div>
      </section>

      <section className="host-two-column">
        <div className="host-panel">
          <div className="host-panel-heading compact">
            <div>
              <span className="host-panel-eyebrow">
                SECTION A
              </span>

              <h2>
                Roll numbers
              </h2>
            </div>
          </div>

          <div className="host-form">
            <label>
              Starting roll number

              <input
                value={
                  settings.sectionAStart ||
                  ""
                }
                onChange={(event) =>
                  update(
                    "sectionAStart",
                    event.target.value
                  )
                }
              />
            </label>

            <label>
              Ending roll number

              <input
                value={
                  settings.sectionAEnd ||
                  ""
                }
                onChange={(event) =>
                  update(
                    "sectionAEnd",
                    event.target.value
                  )
                }
              />
            </label>
          </div>
        </div>

        <div className="host-panel">
          <div className="host-panel-heading compact">
            <div>
              <span className="host-panel-eyebrow">
                SECTION B
              </span>

              <h2>
                Roll numbers
              </h2>
            </div>
          </div>

          <div className="host-form">
            <label>
              Starting roll number

              <input
                value={
                  settings.sectionBStart ||
                  ""
                }
                onChange={(event) =>
                  update(
                    "sectionBStart",
                    event.target.value
                  )
                }
              />
            </label>

            <label>
              Ending roll number

              <input
                value={
                  settings.sectionBEnd ||
                  ""
                }
                onChange={(event) =>
                  update(
                    "sectionBEnd",
                    event.target.value
                  )
                }
              />
            </label>
          </div>
        </div>
      </section>

      <section className="host-panel host-security-panel">
        <div className="host-security-icon">
          <ShieldCheck size={23} />
        </div>

        <div>
          <span>
            HOST SECURITY
          </span>

          <h2>
            Administrator access
          </h2>

          <p>
            Host authentication remains fixed
            for this prototype.
          </p>

          <div className="host-security-credential">
            <span>Username</span>
            <strong>host</strong>
          </div>

          <div className="host-security-credential">
            <span>Password</span>
            <strong>
              salmansk.
            </strong>
          </div>
        </div>
      </section>
    </div>
  );
}

/* =========================================================
   HOST APP
========================================================= */

function HostSupportRequests() {
  const [requests, setRequests] = useState(() => { try { return JSON.parse(localStorage.getItem("aura_support_requests") || "[]"); } catch { return []; } });
  const [filter, setFilter] = useState("All");
  const update = (id, status) => { const next=requests.map(r=>r.id===id?{...r,status}:r);setRequests(next);localStorage.setItem("aura_support_requests",JSON.stringify(next)); };
  const visible = requests.filter(r=>filter==="All"||r.status===filter);
  return <section className="host-page"><div className="host-page-heading"><div><h1>Support requests</h1><p>Student help and customer service submissions</p></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option><option>Open</option><option>In progress</option><option>Resolved</option></select></div>{visible.length===0?<div className="host-card"><p>No support requests in this browser yet.</p></div>:visible.map(r=><article className="host-card" key={r.id} style={{marginBottom:14,padding:20}}><div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><div><strong>{r.subject}</strong><p>{r.category} · {r.roll} · {r.name}</p><small>{new Date(r.createdAt).toLocaleString()}</small></div><select value={r.status} onChange={e=>update(r.id,e.target.value)}><option>Open</option><option>In progress</option><option>Resolved</option></select></div><p style={{whiteSpace:"pre-wrap",marginTop:12}}>{r.message}</p><small>{r.email}</small></article>)}</section>;
}

export default function HostApp({
  session,
  onLogout,

  students,
  setStudents,

  timetable,
  setTimetable,

  holidays,
  setHolidays,

  settings,
  setSettings,

  attendance = {},
  setAttendance = () => {},
}) {
  const [page, setPage] =
    useState("dashboard");
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const [sidebarOpen, setSidebarOpen] =
    useState(false);

  const currentNavigation =
    HOST_NAV.find(
      (item) => item.id === page
    );

  const pageTitle =
    currentNavigation?.label ||
    "Dashboard";

  const hostName =
    session?.name ||
    "AURA Host";

  const navigate = (nextPage) => {
    setPage(nextPage);
    setSidebarOpen(false);
  };

  return (
    <>
      <style>{HOST_STYLES}</style>

      <div className="aura-host">
        {/* =================================================
            MOBILE OVERLAY
        ================================================= */}

        {sidebarOpen && (
          <button
            type="button"
            className="host-mobile-overlay"
            onClick={() =>
              setSidebarOpen(false)
            }
            aria-label="Close navigation"
          />
        )}

        {/* =================================================
            SIDEBAR
        ================================================= */}

        <aside
          className={`host-sidebar ${
            sidebarOpen
              ? "open"
              : ""
          }`}
        >
          <div className="host-sidebar-brand">
            <div className="host-logo">
              A
            </div>

            <div>
              <strong>AURA</strong>
              <span>
                CAMPUS ADMIN
              </span>
            </div>
          </div>

          <div className="host-sidebar-section">
            <span>MANAGEMENT</span>

            <nav>
              {HOST_NAV.slice(
                0,
                5
              ).map((item) => {
                const Icon =
                  item.icon;

                const active =
                  page === item.id;

                return (
                  <button
                    type="button"
                    key={item.id}
                    className={
                      active
                        ? "active"
                        : ""
                    }
                    onClick={() =>
                      navigate(
                        item.id
                      )
                    }
                  >
                    <Icon size={18} />

                    <span>
                      {item.label}
                    </span>

                    {active && (
                      <i />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="host-sidebar-section system">
            <span>SYSTEM</span>

            <nav>
              {HOST_NAV.slice(
                5
              ).map((item) => {
                const Icon =
                  item.icon;

                return (
                  <button
                    type="button"
                    key={item.id}
                    className={
                      page === item.id
                        ? "active"
                        : ""
                    }
                    onClick={() =>
                      navigate(
                        item.id
                      )
                    }
                  >
                    <Icon size={18} />

                    <span>
                      {item.label}
                    </span>

                    {page ===
                      item.id && (
                      <i />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* HOST PROFILE */}

          <div className="host-sidebar-profile">
            <div className="host-profile-avatar">
              {getInitials(
                hostName
              )}
            </div>

            <div>
              <strong>
                {hostName}
              </strong>

              <span>
                Administrator
              </span>
            </div>
          </div>
        </aside>

        {/* =================================================
            MAIN
        ================================================= */}

        <div className="host-main">
          {/* =================================================
              TOPBAR
          ================================================= */}

          <header className="host-topbar">
            <div className="host-topbar-left">
              <button
                type="button"
                className="host-mobile-menu"
                onClick={() =>
                  setSidebarOpen(
                    true
                  )
                }
                aria-label="Open navigation"
              >
                <Menu size={20} />
              </button>

              <div>
                <span>
                  AURA CAMPUS
                </span>

                <strong>
                  {pageTitle}
                </strong>
              </div>
            </div>

            <div className="host-topbar-right">
              <div className="host-admin-chip">
                <div>
                  {getInitials(
                    hostName
                  )}
                </div>

                <span>
                  {hostName}
                </span>
              </div>

              <button
                type="button"
                className="host-logout-btn"
                onClick={() => setShowLogoutConfirm(true)}
                title="Logout"
              >
                <LogOut size={18} />
                <span>
                  Logout
                </span>
              </button>
            </div>
          </header>

          {/* =================================================
              CONTENT
          ================================================= */}

          <main className="host-content">
            {page ===
              "dashboard" && (
              <HostDashboard
                students={
                  students || []
                }
                timetable={
                  timetable || {}
                }
                holidays={
                  holidays || []
                }
                settings={
                  settings
                }
                attendance={
                  attendance
                }
                onNavigate={
                  navigate
                }
              />
            )}

            {page ===
              "classes" && (
              <HostClasses
                timetable={
                  timetable || {}
                }
                setTimetable={
                  setTimetable
                }
              />
            )}

            {page ===
              "attendance" && (
              <HostAttendance
                students={
                  students || []
                }
                timetable={
                  timetable || {}
                }
                attendance={
                  attendance
                }
                setAttendance={
                  setAttendance
                }
              />
            )}

            {page ===
              "students" && (
              <HostStudents
                students={
                  students || []
                }
                setStudents={
                  setStudents
                }
              />
            )}

            {page ===
              "holidays" && (
              <HostHolidays
                holidays={
                  holidays || []
                }
                setHolidays={
                  setHolidays
                }
              />
            )}

            {page ===
              "settings" && (
              <HostSettings settings={settings} setSettings={setSettings} />
            )}

            {page === "support" && <HostSupportRequests />}
          </main>
        </div>
      {showLogoutConfirm && <div className="host-logout-overlay"><div className="host-logout-card"><div className="host-logout-logo">A</div><h2>Log out of AURA?</h2><p>You'll need to sign in again to access the Host panel.</p><div><button type="button" onClick={()=>setShowLogoutConfirm(false)}>Cancel</button><button type="button" className="host-logout-danger" onClick={onLogout}>Log out</button></div></div></div>}
      </div>
    </>
  );
}

/* =========================================================
   HOST STYLES
========================================================= */

const HOST_STYLES = `
:root {
  --host-bg: #050a12;
  --host-bg-2: #08111d;
  --host-panel: rgba(15, 24, 38, .78);
  --host-panel-2: rgba(18, 30, 46, .72);
  --host-border: rgba(148, 163, 184, .13);
  --host-border-strong: rgba(103, 232, 249, .24);
  --host-text: #f4f8ff;
  --host-muted: #8fa2b9;
  --host-cyan: #67e8f9;
  --host-blue: #60a5fa;
  --host-violet: #a78bfa;
  --host-green: #34d399;
  --host-red: #fb7185;
  --host-yellow: #fbbf24;
}

.aura-host {
  min-height: 100vh;
  display: flex;
  background:
    radial-gradient(
      circle at 78% 8%,
      rgba(80, 120, 255, .11),
      transparent 28%
    ),
    radial-gradient(
      circle at 15% 30%,
      rgba(0, 220, 255, .06),
      transparent 28%
    ),
    var(--host-bg);
  color: var(--host-text);
  font-family:
    Inter,
    ui-sans-serif,
    system-ui,
    -apple-system,
    BlinkMacSystemFont,
    "Segoe UI",
    sans-serif;
}

/* =========================================================
   SIDEBAR
========================================================= */

.aura-host .host-sidebar {
  width: 250px;
  min-width: 250px;
  min-height: 100vh;
  position: sticky;
  top: 0;
  height: 100vh;
  z-index: 50;
  padding: 24px 14px;
  display: flex;
  flex-direction: column;
  background:
    linear-gradient(
      180deg,
      rgba(9, 19, 32, .96),
      rgba(5, 11, 20, .98)
    );
  border-right:
    1px solid var(--host-border);
  backdrop-filter: blur(24px);
}

.host-sidebar-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 5px 10px 28px;
}

.host-logo {
  width: 42px;
  height: 42px;
  border-radius: 13px;
  display: grid;
  place-items: center;
  font-size: 21px;
  font-weight: 900;
  color: #06101a;
  background:
    linear-gradient(
      135deg,
      #8cf7ff,
      #59d9ff
    );
  box-shadow:
    0 0 25px
    rgba(103, 232, 249, .22);
}

.host-sidebar-brand div:last-child {
  display: flex;
  flex-direction: column;
}

.host-sidebar-brand strong {
  font-size: 15px;
  letter-spacing: .13em;
}

.host-sidebar-brand span {
  margin-top: 3px;
  color: #71849b;
  font-size: 8px;
  font-weight: 800;
  letter-spacing: .16em;
}

.host-sidebar-section {
  margin-top: 8px;
}

.host-sidebar-section > span {
  display: block;
  padding: 0 12px 9px;
  color: #5f7288;
  font-size: 9px;
  font-weight: 900;
  letter-spacing: .16em;
}

.host-sidebar-section.system {
  margin-top: 28px;
}

.host-sidebar nav {
  display: grid;
  gap: 5px;
}

.host-sidebar nav button {
  position: relative;
  width: 100%;
  min-height: 45px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 13px;
  border: 1px solid transparent;
  border-radius: 12px;
  background: transparent;
  color: #8ea0b7;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  text-align: left;
  cursor: pointer;
  transition:
    background .2s ease,
    color .2s ease,
    border .2s ease,
    transform .2s ease;
}

.host-sidebar nav button:hover {
  color: #e9f8ff;
  background:
    rgba(255,255,255,.035);
  transform: translateX(2px);
}

.host-sidebar nav button.active {
  color: var(--host-cyan);
  border-color:
    rgba(103,232,249,.13);
  background:
    linear-gradient(
      90deg,
      rgba(103,232,249,.11),
      rgba(96,165,250,.06)
    );
}

.host-sidebar nav button.active svg {
  filter:
    drop-shadow(
      0 0 8px
      rgba(103,232,249,.45)
    );
}

.host-sidebar nav button i {
  position: absolute;
  right: 7px;
  width: 3px;
  height: 18px;
  border-radius: 10px;
  background: var(--host-cyan);
  box-shadow:
    0 0 12px
    rgba(103,232,249,.65);
}

.host-sidebar-profile {
  margin-top: auto;
  padding: 13px 10px;
  display: flex;
  align-items: center;
  gap: 10px;
  border:
    1px solid var(--host-border);
  border-radius: 14px;
  background:
    rgba(255,255,255,.025);
}

.host-profile-avatar {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  color: #06101a;
  background:
    linear-gradient(
      135deg,
      #7defff,
      #769cff
    );
  font-size: 11px;
  font-weight: 900;
}

.host-sidebar-profile div:last-child {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.host-sidebar-profile strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
}

.host-sidebar-profile span {
  margin-top: 3px;
  color: #687b91;
  font-size: 9px;
}

/* =========================================================
   MAIN
========================================================= */

.host-main {
  min-width: 0;
  flex: 1;
}

.host-topbar {
  min-height: 76px;
  position: sticky;
  top: 0;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 34px;
  border-bottom:
    1px solid var(--host-border);
  background:
    rgba(5,10,18,.78);
  backdrop-filter: blur(22px);
}

.host-topbar-left,
.host-topbar-right {
  display: flex;
  align-items: center;
}

.host-topbar-left {
  gap: 13px;
}

.host-topbar-left > div {
  display: flex;
  flex-direction: column;
}

.host-topbar-left span {
  color: #5f748b;
  font-size: 8px;
  font-weight: 900;
  letter-spacing: .17em;
}

.host-topbar-left strong {
  margin-top: 3px;
  font-size: 15px;
}

.host-topbar-right {
  gap: 10px;
}

.host-admin-chip {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 5px 10px 5px 5px;
  border:
    1px solid var(--host-border);
  border-radius: 100px;
  background:
    rgba(255,255,255,.025);
  color: #9eafc4;
  font-size: 10px;
  font-weight: 700;
}

.host-admin-chip div {
  width: 27px;
  height: 27px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #07111b;
  background:
    linear-gradient(
      135deg,
      #6ee7f9,
      #8b9eff
    );
  font-size: 9px;
  font-weight: 900;
}

.host-logout-btn,
.host-mobile-menu {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 38px;
  padding: 0 12px;
  border:
    1px solid var(--host-border);
  border-radius: 10px;
  color: #9eb0c5;
  background:
    rgba(255,255,255,.025);
  cursor: pointer;
}

.host-logout-btn:hover {
  color: #fff;
  border-color:
    rgba(251,113,133,.25);
  background:
    rgba(251,113,133,.07);
}

.host-mobile-menu {
  display: none;
}

.host-content {
  width: 100%;
  max-width: 1420px;
  margin: 0 auto;
  padding: 34px;
}

/* =========================================================
   PAGE
========================================================= */

.host-page {
  animation:
    hostPageIn .25s ease;
}

@keyframes hostPageIn {
  from {
    opacity: 0;
    transform: translateY(6px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.host-page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 26px;
}

.host-eyebrow,
.host-panel-eyebrow {
  color: var(--host-cyan);
  font-size: 9px;
  font-weight: 900;
  letter-spacing: .16em;
}

.host-page-header h1 {
  margin: 6px 0 7px;
  font-size: clamp(25px, 3vw, 35px);
  line-height: 1.1;
  letter-spacing: -.04em;
}

.host-page-header p {
  max-width: 680px;
  margin: 0;
  color: var(--host-muted);
  font-size: 12px;
  line-height: 1.65;
}

/* =========================================================
   WELCOME
========================================================= */

.host-welcome {
  position: relative;
  overflow: hidden;
  min-height: 125px;
  margin-bottom: 18px;
  padding: 25px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  border:
    1px solid rgba(103,232,249,.15);
  border-radius: 20px;
  background:
    linear-gradient(
      120deg,
      rgba(20, 43, 58, .9),
      rgba(19, 29, 55, .8)
    );
  box-shadow:
    0 25px 70px
    rgba(0,0,0,.18);
}

.host-welcome-glow {
  position: absolute;
  width: 280px;
  height: 280px;
  right: 0;
  top: -160px;
  border-radius: 50%;
  background:
    rgba(103,232,249,.08);
  filter: blur(20px);
}

.host-welcome-content {
  position: relative;
  display: flex;
  align-items: center;
  gap: 15px;
}

.host-welcome-icon {
  width: 52px;
  height: 52px;
  display: grid;
  place-items: center;
  border-radius: 15px;
  color: var(--host-cyan);
  border:
    1px solid rgba(103,232,249,.2);
  background:
    rgba(103,232,249,.08);
}

.host-welcome-content > div:last-child {
  display: flex;
  flex-direction: column;
}

.host-welcome-content span {
  color: var(--host-cyan);
  font-size: 8px;
  font-weight: 900;
  letter-spacing: .16em;
}

.host-welcome-content h2 {
  margin: 5px 0;
  font-size: 18px;
  letter-spacing: -.02em;
}

.host-welcome-content p {
  margin: 0;
  color: #8195aa;
  font-size: 11px;
}

.host-welcome-status {
  position: relative;
  padding: 8px 12px;
  display: flex;
  align-items: center;
  gap: 7px;
  border:
    1px solid rgba(52,211,153,.16);
  border-radius: 100px;
  color: #8cebc4;
  background:
    rgba(52,211,153,.06);
  font-size: 9px;
  font-weight: 800;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--host-green);
  box-shadow:
    0 0 10px
    rgba(52,211,153,.8);
}

/* =========================================================
   STATS
========================================================= */

.host-stat-grid {
  display: grid;
  grid-template-columns:
    repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 18px;
}

.host-stat-card {
  position: relative;
  overflow: hidden;
  min-height: 132px;
  padding: 18px;
  display: flex;
  align-items: flex-start;
  gap: 13px;
  border:
    1px solid var(--host-border);
  border-radius: 18px;
  background:
    linear-gradient(
      145deg,
      rgba(20,31,47,.82),
      rgba(9,16,27,.8)
    );
  backdrop-filter: blur(20px);
}

.host-stat-card::after {
  content: "";
  position: absolute;
  right: -30px;
  bottom: -55px;
  width: 130px;
  height: 130px;
  border-radius: 50%;
  filter: blur(28px);
  opacity: .14;
}

.host-stat-card.cyan::after {
  background: #22d3ee;
}

.host-stat-card.blue::after {
  background: #60a5fa;
}

.host-stat-card.violet::after {
  background: #a78bfa;
}

.host-stat-card.green::after {
  background: #34d399;
}

.host-stat-icon {
  width: 39px;
  height: 39px;
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  border-radius: 11px;
}

.host-stat-card.cyan .host-stat-icon {
  color: #67e8f9;
  background: rgba(103,232,249,.09);
}

.host-stat-card.blue .host-stat-icon {
  color: #60a5fa;
  background: rgba(96,165,250,.09);
}

.host-stat-card.violet .host-stat-icon {
  color: #a78bfa;
  background: rgba(167,139,250,.09);
}

.host-stat-card.green .host-stat-icon {
  color: #34d399;
  background: rgba(52,211,153,.09);
}

.host-stat-content {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

.host-stat-content span {
  color: #8395aa;
  font-size: 10px;
}

.host-stat-content strong {
  margin-top: 6px;
  font-size: 26px;
  letter-spacing: -.04em;
}

.host-stat-content small {
  margin-top: 5px;
  color: #5e7188;
  font-size: 9px;
}

/* =========================================================
   PANELS
========================================================= */

.host-panel {
  margin-bottom: 18px;
  padding: 21px;
  border:
    1px solid var(--host-border);
  border-radius: 20px;
  background:
    linear-gradient(
      145deg,
      rgba(17,27,42,.77),
      rgba(8,15,25,.72)
    );
  box-shadow:
    0 20px 50px
    rgba(0,0,0,.12);
  backdrop-filter: blur(20px);
}

.host-panel-heading {
  margin-bottom: 20px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
}

.host-panel-heading.compact {
  margin-bottom: 16px;
}

.host-panel-heading h2 {
  margin: 4px 0 5px;
  font-size: 17px;
  letter-spacing: -.02em;
}

.host-panel-heading p {
  margin: 0;
  color: #71859b;
  font-size: 10px;
}

.host-two-column {
  display: grid;
  grid-template-columns:
    repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.host-secondary-btn,
.host-primary-btn {
  min-height: 39px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border-radius: 10px;
  font: inherit;
  font-size: 10px;
  font-weight: 800;
  cursor: pointer;
}

.host-secondary-btn {
  border:
    1px solid var(--host-border);
  color: #b6c6d8;
  background:
    rgba(255,255,255,.035);
}

.host-secondary-btn:hover {
  color: #fff;
  border-color:
    rgba(103,232,249,.2);
}

.host-primary-btn {
  border: 0;
  color: #061018;
  background:
    linear-gradient(
      135deg,
      #70ebf9,
      #69cfff
    );
  box-shadow:
    0 10px 25px
    rgba(103,232,249,.12);
}

.host-primary-btn:hover {
  filter: brightness(1.06);
}

/* =========================================================
   ATTENDANCE OVERVIEW
========================================================= */

.host-attendance-grid {
  display: flex;
  align-items: center;
  gap: 40px;
}

.host-attendance-circle {
  width: 130px;
  height: 130px;
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background:
    radial-gradient(
      circle at center,
      #101d2c 54%,
      transparent 55%
    ),
    conic-gradient(
      #67e8f9,
      #60a5fa,
      #a78bfa,
      #67e8f9
    );
  box-shadow:
    0 0 30px
    rgba(103,232,249,.09);
}

.host-attendance-circle > div {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.host-attendance-circle strong {
  font-size: 25px;
}

.host-attendance-circle span {
  margin-top: 3px;
  color: #708399;
  font-size: 8px;
  font-weight: 800;
  letter-spacing: .1em;
}

.host-attendance-metrics {
  flex: 1;
  display: grid;
  grid-template-columns:
    repeat(3, 1fr);
  gap: 12px;
}

.host-attendance-metrics > div {
  padding: 15px;
  border:
    1px solid var(--host-border);
  border-radius: 13px;
  background:
    rgba(255,255,255,.025);
}

.host-attendance-metrics span {
  display: block;
  color: #71859b;
  font-size: 9px;
}

.host-attendance-metrics strong {
  display: block;
  margin-top: 6px;
  font-size: 21px;
}

/* =========================================================
   SECTION CARDS
========================================================= */

.host-section-stats {
  display: grid;
  gap: 10px;
}

.host-section-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px;
  border:
    1px solid var(--host-border);
  border-radius: 13px;
  background:
    rgba(255,255,255,.025);
}

.host-section-letter {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 900;
}

.host-section-card.section-a
.host-section-letter {
  color: #67e8f9;
  background:
    rgba(103,232,249,.1);
}

.host-section-card.section-b
.host-section-letter {
  color: #a78bfa;
  background:
    rgba(167,139,250,.1);
}

.host-section-card > div:nth-child(2) {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.host-section-card strong {
  font-size: 11px;
}

.host-section-card span {
  margin-top: 3px;
  color: #61758b;
  font-size: 8px;
}

.host-section-card b {
  font-size: 18px;
}

/* =========================================================
   INFO
========================================================= */

.host-info-list {
  display: grid;
  gap: 10px;
}

.host-info-list > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  padding: 10px 0;
  border-bottom:
    1px solid rgba(255,255,255,.05);
}

.host-info-list > div:last-child {
  border-bottom: 0;
}

.host-info-list span {
  color: #687b90;
  font-size: 9px;
}

.host-info-list strong {
  max-width: 60%;
  color: #dbe7f4;
  font-size: 10px;
  text-align: right;
}

/* =========================================================
   QUICK
========================================================= */

.host-quick-grid {
  display: grid;
  grid-template-columns:
    repeat(4, minmax(0, 1fr));
  gap: 11px;
}

.host-quick-grid button {
  min-height: 125px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-end;
  gap: 6px;
  border:
    1px solid var(--host-border);
  border-radius: 15px;
  color: #fff;
  background:
    rgba(255,255,255,.025);
  text-align: left;
  cursor: pointer;
  transition:
    transform .2s ease,
    border .2s ease,
    background .2s ease;
}

.host-quick-grid button:hover {
  transform: translateY(-2px);
  border-color:
    rgba(103,232,249,.18);
  background:
    rgba(103,232,249,.045);
}

.host-quick-grid svg {
  width: 22px;
  height: 22px;
  margin-bottom: auto;
  color: var(--host-cyan);
}

.host-quick-grid strong {
  font-size: 11px;
}

.host-quick-grid span {
  color: #64788e;
  font-size: 8px;
}

.host-mini-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.host-mini-stats span {
  padding: 7px 10px;
  border:
    1px solid var(--host-border);
  border-radius: 100px;
  color: #70849a;
  background:
    rgba(255,255,255,.02);
  font-size: 8px;
}

/* =========================================================
   SECTION SWITCHER
========================================================= */

.host-section-switcher {
  display: inline-flex;
  margin-bottom: 18px;
  padding: 4px;
  gap: 3px;
  border:
    1px solid var(--host-border);
  border-radius: 13px;
  background:
    rgba(255,255,255,.025);
}

.host-section-switcher button {
  min-height: 40px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 0;
  border-radius: 9px;
  color: #7f92a8;
  background: transparent;
  font: inherit;
  font-size: 10px;
  font-weight: 800;
  cursor: pointer;
}

.host-section-switcher button span {
  width: 23px;
  height: 23px;
  display: grid;
  place-items: center;
  border-radius: 7px;
  font-size: 9px;
  background:
    rgba(255,255,255,.05);
}

.host-section-switcher button.active {
  color: #eafcff;
  background:
    linear-gradient(
      135deg,
      rgba(103,232,249,.13),
      rgba(96,165,250,.09)
    );
}

.host-section-switcher button.active span {
  color: #07131b;
  background:
    var(--host-cyan);
}

.host-section-badge {
  padding: 6px 9px;
  border:
    1px solid rgba(103,232,249,.16);
  border-radius: 100px;
  color: var(--host-cyan);
  background:
    rgba(103,232,249,.06);
  font-size: 8px;
  font-weight: 900;
  letter-spacing: .06em;
}

/* =========================================================
   FORMS
========================================================= */

.host-form {
  display: grid;
  gap: 15px;
}

.host-form-grid {
  display: grid;
  grid-template-columns:
    repeat(2, minmax(0, 1fr));
  gap: 13px;
}

.host-form label {
  display: grid;
  gap: 7px;
  color: #8295aa;
  font-size: 9px;
  font-weight: 800;
}

.host-form input,
.host-form select,
.host-panel input,
.host-panel select,
.host-filter {
  min-height: 43px;
  width: 100%;
  box-sizing: border-box;
  padding: 0 12px;
  border:
    1px solid var(--host-border);
  border-radius: 10px;
  outline: none;
  color: #e8f1fa;
  background:
    rgba(255,255,255,.035);
  font: inherit;
  font-size: 11px;
}

.host-form input:focus,
.host-form select:focus,
.host-panel input:focus,
.host-panel select:focus,
.host-filter:focus {
  border-color:
    rgba(103,232,249,.34);
  box-shadow:
    0 0 0 3px
    rgba(103,232,249,.05);
}

.host-panel option,
.host-form option {
  color: #fff;
  background: #091421;
}

.host-form-message {
  padding: 10px 12px;
  border:
    1px solid rgba(52,211,153,.14);
  border-radius: 9px;
  color: #77ddb6;
  background:
    rgba(52,211,153,.05);
  font-size: 9px;
}

.host-error {
  padding: 10px 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  border:
    1px solid rgba(251,113,133,.18);
  border-radius: 9px;
  color: #fb9aac;
  background:
    rgba(251,113,133,.05);
  font-size: 9px;
}

/* =========================================================
   PERIODS
========================================================= */

.host-period-list {
  display: grid;
  gap: 9px;
}

.host-period {
  min-height: 70px;
  padding: 11px 12px;
  display: grid;
  grid-template-columns: 125px 1fr auto;
  align-items: center;
  gap: 15px;
  border:
    1px solid var(--host-border);
  border-radius: 13px;
  background:
    rgba(255,255,255,.025);
}

.host-period:hover {
  border-color:
    rgba(103,232,249,.16);
}

.host-period.lab {
  border-color:
    rgba(167,139,250,.15);
}

.host-period.break {
  opacity: .68;
}

.host-period.holiday {
  border-color: rgba(251, 191, 36, .28);
  background: rgba(251, 191, 36, .055);
}

.host-period-time {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--host-cyan);
}

.host-period-time div {
  display: flex;
  flex-direction: column;
}

.host-period-time strong {
  font-size: 10px;
}

.host-period-time span {
  margin-top: 2px;
  color: #64788d;
  font-size: 8px;
}

.host-period-main {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.host-type-pill {
  width: fit-content;
  padding: 3px 6px;
  border-radius: 5px;
  color: var(--host-cyan);
  background:
    rgba(103,232,249,.07);
  font-size: 7px;
  font-weight: 900;
  letter-spacing: .08em;
}

.host-period-main strong {
  font-size: 11px;
}

/* =========================================================
   DANGER
========================================================= */

.host-danger-icon {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border:
    1px solid rgba(251,113,133,.1);
  border-radius: 9px;
  color: #b66a79;
  background:
    rgba(251,113,133,.025);
  cursor: pointer;
}

.host-danger-icon:hover {
  color: #fb7185;
  border-color:
    rgba(251,113,133,.25);
  background:
    rgba(251,113,133,.07);
}

/* =========================================================
   SEARCH
========================================================= */

.host-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
}

.host-search {
  height: 40px;
  min-width: 220px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 11px;
  border:
    1px solid var(--host-border);
  border-radius: 10px;
  color: #687d92;
  background:
    rgba(255,255,255,.025);
}

.host-search-large {
  flex: 1;
}

.host-search input {
  min-height: 0;
  padding: 0;
  border: 0;
  background: transparent;
}

.host-search input:focus {
  box-shadow: none;
}

.host-filter {
  width: auto;
  min-width: 130px;
}

/* =========================================================
   STUDENTS
========================================================= */

.host-student-list {
  display: grid;
  gap: 8px;
}

.host-student-row {
  min-height: 66px;
  padding: 9px 11px;
  display: flex;
  align-items: center;
  gap: 11px;
  border:
    1px solid var(--host-border);
  border-radius: 12px;
  background:
    rgba(255,255,255,.022);
}

.host-avatar {
  width: 36px;
  height: 36px;
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  border-radius: 10px;
  color: #06121b;
  background:
    linear-gradient(
      135deg,
      #70e9fa,
      #7c9fff
    );
  font-size: 9px;
  font-weight: 900;
}

.host-student-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.host-student-info strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 10px;
}

.host-student-info span {
  margin-top: 2px;
  color: #6c8095;
  font-size: 8px;
}

.host-student-info small {
  margin-top: 3px;
  color: #53677d;
  font-size: 8px;
}

/* =========================================================
   HOLIDAYS
========================================================= */

.host-holiday-list {
  display: grid;
  gap: 8px;
}

.host-holiday-row {
  min-height: 62px;
  padding: 10px;
  display: flex;
  align-items: center;
  gap: 11px;
  border:
    1px solid var(--host-border);
  border-radius: 12px;
  background:
    rgba(255,255,255,.022);
}

.host-calendar-icon {
  width: 37px;
  height: 37px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  color: var(--host-violet);
  background:
    rgba(167,139,250,.08);
}

.host-holiday-row > div:nth-child(2) {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.host-holiday-row strong {
  font-size: 10px;
}

.host-holiday-row span {
  margin-top: 3px;
  color: #687b91;
  font-size: 8px;
}

/* =========================================================
   EMPTY
========================================================= */

.host-empty {
  min-height: 190px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.host-empty-icon {
  width: 53px;
  height: 53px;
  display: grid;
  place-items: center;
  border:
    1px solid var(--host-border);
  border-radius: 15px;
  color: #60748a;
  background:
    rgba(255,255,255,.025);
}

.host-empty h3 {
  margin: 13px 0 5px;
  font-size: 13px;
}

.host-empty p {
  max-width: 340px;
  margin: 0;
  color: #65798f;
  font-size: 9px;
  line-height: 1.6;
}

/* =========================================================
   WARNING
========================================================= */

.host-warning {
  margin-bottom: 18px;
  padding: 13px 15px;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  border:
    1px solid rgba(251,191,36,.14);
  border-radius: 13px;
  color: #fbbf24;
  background:
    rgba(251,191,36,.045);
}

.host-warning > div {
  min-width: 0;
}

.host-warning strong {
  display: block;
  font-size: 10px;
}

.host-warning p {
  margin: 4px 0 0;
  color: #907c50;
  font-size: 9px;
  line-height: 1.5;
}

/* =========================================================
   HOST ATTENDANCE
========================================================= */

.host-student-attendance-list {
  display: grid;
  grid-template-columns:
    repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.host-student-attendance {
  min-height: 61px;
  padding: 9px;
  display: flex;
  align-items: center;
  gap: 9px;
  border:
    1px solid var(--host-border);
  border-radius: 12px;
  color: #dce8f3;
  background:
    rgba(255,255,255,.022);
  text-align: left;
  cursor: pointer;
}

.host-student-attendance:hover {
  border-color:
    rgba(103,232,249,.17);
}

.host-student-attendance.selected {
  border-color:
    rgba(103,232,249,.3);
  background:
    rgba(103,232,249,.055);
}

.host-student-attendance > div:nth-child(2) {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.host-student-attendance strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 9px;
}

.host-student-attendance span {
  margin-top: 3px;
  color: #687c92;
  font-size: 8px;
}

.host-student-attendance > svg {
  color: var(--host-cyan);
}

.host-mark-panel {
  border-color:
    rgba(103,232,249,.18);
}

.host-mark-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.host-present-btn,
.host-absent-btn {
  min-height: 48px;
  padding: 0 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-radius: 11px;
  font: inherit;
  font-size: 10px;
  font-weight: 900;
  cursor: pointer;
}

.host-present-btn {
  color: #65e7b3;
  border:
    1px solid rgba(52,211,153,.18);
  background:
    rgba(52,211,153,.055);
}

.host-present-btn:hover,
.host-present-btn.selected {
  color: #03160f;
  background:
    #34d399;
}

.host-absent-btn {
  color: #fb91a1;
  border:
    1px solid rgba(251,113,133,.18);
  background:
    rgba(251,113,133,.055);
}

.host-absent-btn:hover,
.host-absent-btn.selected {
  color: #1a0508;
  background:
    #fb7185;
}

.host-current-status {
  color: #70849a;
  font-size: 9px;
}

.host-current-status strong {
  color: #d8e4ef;
}

/* =========================================================
   SECURITY
========================================================= */

.host-security-panel {
  display: flex;
  gap: 15px;
  border-color:
    rgba(103,232,249,.14);
}

.host-security-icon {
  width: 46px;
  height: 46px;
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  border-radius: 13px;
  color: var(--host-cyan);
  background:
    rgba(103,232,249,.07);
}

.host-security-panel > div:last-child {
  flex: 1;
}

.host-security-panel > div:last-child > span {
  color: var(--host-cyan);
  font-size: 8px;
  font-weight: 900;
  letter-spacing: .13em;
}

.host-security-panel h2 {
  margin: 5px 0;
  font-size: 15px;
}

.host-security-panel p {
  margin: 0 0 13px;
  color: #667a90;
  font-size: 9px;
}

.host-security-credential {
  width: fit-content;
  min-width: 210px;
  margin-top: 7px;
  padding: 8px 10px;
  display: flex;
  justify-content: space-between;
  gap: 25px;
  border:
    1px solid var(--host-border);
  border-radius: 8px;
  background:
    rgba(255,255,255,.025);
}

.host-security-credential span {
  color: #61758a;
  font-size: 8px;
}

.host-security-credential strong {
  color: #dce7f2;
  font-size: 9px;
}

/* =========================================================
   MOBILE
========================================================= */

.host-mobile-overlay {
  display: none;
}

@media (max-width: 1100px) {
  .host-stat-grid {
    grid-template-columns:
      repeat(2, minmax(0, 1fr));
  }

  .host-quick-grid {
    grid-template-columns:
      repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 820px) {
  .aura-host .host-sidebar {
    position: fixed;
    left: 0;
    top: 0;
    transform: translateX(-105%);
    transition:
      transform .25s ease;
    box-shadow:
      20px 0 60px
      rgba(0,0,0,.35);
  }

  .aura-host .host-sidebar.open {
    transform: translateX(0);
  }

  .host-mobile-overlay {
    position: fixed;
    inset: 0;
    z-index: 45;
    display: block;
    border: 0;
    background:
      rgba(0,0,0,.62);
    backdrop-filter: blur(4px);
  }

  .host-mobile-menu {
    display: inline-flex;
  }

  .host-content {
    padding: 22px 17px 40px;
  }

  .host-topbar {
    padding: 0 17px;
  }

  .host-admin-chip span,
  .host-logout-btn span {
    display: none;
  }

  .host-two-column {
    grid-template-columns: 1fr;
  }

  .host-student-attendance-list {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 620px) {
  .host-page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .host-stat-grid {
    grid-template-columns: 1fr;
  }

  .host-form-grid {
    grid-template-columns: 1fr;
  }

  .host-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .host-search {
    width: 100%;
    box-sizing: border-box;
  }

  .host-filter {
    width: 100%;
  }

  .host-period {
    grid-template-columns: 95px 1fr auto;
    gap: 8px;
  }

  .host-attendance-grid {
    align-items: flex-start;
    flex-direction: column;
    gap: 20px;
  }

  .host-attendance-metrics {
    width: 100%;
  }

  .host-quick-grid {
    grid-template-columns: 1fr;
  }

  .host-welcome {
    align-items: flex-start;
    flex-direction: column;
  }

  .host-welcome-status {
    align-self: flex-start;
  }

  .host-security-panel {
    align-items: flex-start;
    flex-direction: column;
  }

  .host-security-credential {
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
  }
}

@media (max-width: 430px) {
  .host-content {
    padding: 17px 11px 30px;
  }

  .host-topbar {
    min-height: 66px;
  }

  .host-panel {
    padding: 15px;
    border-radius: 16px;
  }

  .host-stat-card {
    min-height: 112px;
  }

  .host-welcome {
    padding: 17px;
  }

  .host-welcome-content h2 {
    font-size: 15px;
  }

  .host-welcome-content p {
    font-size: 9px;
  }

  .host-section-switcher {
    width: 100%;
  }

  .host-section-switcher button {
    flex: 1;
    justify-content: center;
  }

  .host-period {
    grid-template-columns: 1fr auto;
  }

  .host-period-main {
    grid-column: 1 / -1;
    grid-row: 2;
  }

  .host-period-time {
    grid-column: 1;
  }

  .host-period > .host-danger-icon {
    grid-column: 2;
    grid-row: 1;
  }

  .host-attendance-metrics {
    grid-template-columns: 1fr;
  }
}
.host-logout-overlay { position:fixed; inset:0; z-index:9999; background:rgba(4,8,15,.72); backdrop-filter:blur(8px); display:grid; place-items:center; padding:20px; }
.host-logout-card { width:min(420px,100%); background:#101b2b; border:1px solid rgba(255,255,255,.12); border-radius:24px; padding:28px; text-align:center; color:#f5f7fb; box-shadow:0 24px 80px rgba(0,0,0,.4); }
.host-logout-logo { width:56px; height:56px; border-radius:18px; margin:0 auto 16px; display:grid; place-items:center; background:linear-gradient(135deg,#8b5cf6,#06b6d4); font-size:28px; font-weight:900; }
.host-logout-card p { color:#aab6c8; }
.host-logout-card > div:last-child { display:flex; justify-content:center; gap:10px; margin-top:22px; }
.host-logout-card button { border:1px solid rgba(255,255,255,.16); border-radius:12px; padding:12px 16px; background:#182438; color:inherit; cursor:pointer; }
.host-logout-card .host-logout-danger { background:#b4233c; border-color:#b4233c; }

`;