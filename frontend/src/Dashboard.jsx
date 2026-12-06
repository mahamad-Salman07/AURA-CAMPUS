import React from "react";
import {
  ArrowDownRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  FlaskConical,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import "./Dashboard.css";

const pct = (value) => `${Math.round(Number(value) || 0)}%`;

function getMotivation(percentage, target) {
  if (percentage >= target + 10) {
    return {
      tone: "safe",
      title: "You're in the safe zone",
      text: "Excellent work. You have a healthy buffer, so keep attending regularly and protect your progress.",
    };
  }
  if (percentage >= target) {
    return {
      tone: "steady",
      title: "Target secured — keep it steady",
      text: "You're meeting the target. A few more classes will give you an even safer buffer.",
    };
  }
  return {
    tone: "focus",
    title: `Let's bring it back to ${target}%`,
    text: "You're below the target right now. Attend every upcoming class consistently; each class you attend helps move your percentage in the right direction.",
  };
}

export default function Dashboard({
  session,
  effectiveSection,
  settings,
  stats = {},
  prediction,
  subjectStats = [],
  attendanceForecast = { ifAttendAll: 0, ifMissAll: 0, remaining: 0 },
  onViewSchedule,
}) {
  const target = Math.max(1, Math.min(100, Number(settings?.attendanceTarget) || 75));
  const present = Number(stats?.present) || 0;
  const absent = Number(stats?.absent) || 0;
  const total = Number(stats?.total) || present + absent;
  const current = Math.max(0, Math.min(100, Number(stats?.percentage) || 0));
  const motivation = getMotivation(current, target);
  const firstName = session?.name?.trim()?.split(/\s+/)?.[0] || "there";
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const dateLabel = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(now);
  const needed = current >= target || target >= 100
    ? 0
    : Math.max(0, Math.ceil((target * total - 100 * present) / (100 - target)));

  return (
    <section className="aura-dashboard aura-skeuomorphic" data-design="skeuomorphic" aria-label="Student dashboard">
      <div className="aura-welcome aura-glass">
        <div className="aura-welcome-copy">
          <div className="aura-kicker"><Sparkles size={14} /> YOUR CAMPUS, YOUR PROGRESS</div>
          <h1>Good {greeting}, <span>{firstName}</span>.</h1>
          <p className="aura-welcome-sub">
            Welcome back to AURA. Your progress is personal, and every class is a fresh opportunity to move forward.
          </p>
          <div className="aura-welcome-meta">
            <span><CalendarDays size={14} />{dateLabel}</span>
            <span><ShieldCheck size={14} />{settings?.year || "Student"} · Section {effectiveSection || "—"}</span>
          </div>
          <button className="aura-schedule-cta" onClick={onViewSchedule} type="button">
            <CalendarDays size={17} /> View my schedule <span aria-hidden="true">→</span>
          </button>
        </div>
        <div className="aura-ring-wrap">
          <div
            className="aura-progress-ring"
            role="img"
            aria-label={`Overall attendance ${pct(current)}`}
            style={{ "--aura-progress": `${current}%` }}
          >
            <div><strong>{pct(current)}</strong><span>ATTENDANCE</span></div>
          </div>
          <p>Overall attendance</p>
        </div>
        <div className="aura-welcome-glow" aria-hidden="true" />
      </div>

      <div className="aura-stat-grid">
        <article className="aura-stat aura-glass">
          <span className="aura-stat-icon cyan"><CheckCircle2 size={18} /></span>
          <div><p>Classes attended</p><strong>{present}</strong><small>Present marks</small></div>
        </article>
        <article className="aura-stat aura-glass">
          <span className="aura-stat-icon red"><ArrowDownRight size={18} /></span>
          <div><p>Classes missed</p><strong>{absent}</strong><small>Absent marks</small></div>
        </article>
        <article className="aura-stat aura-glass">
          <span className="aura-stat-icon violet"><BookOpen size={18} /></span>
          <div><p>Marked classes</p><strong>{total}</strong><small>Recorded sessions</small></div>
        </article>
        <article className="aura-stat aura-glass">
          <span className="aura-stat-icon green"><Target size={18} /></span>
          <div>
            <p>Attendance goal</p>
            <strong>{target}%</strong>
            <small>{current >= target ? "You are meeting your target" : `${needed} attended ${needed === 1 ? "class" : "classes"} needed to reach target`}</small>
          </div>
        </article>
      </div>

      <div className={`aura-motivation aura-glass ${motivation.tone}`}>
        <div className="aura-motivation-icon">
          {motivation.tone === "safe" ? <ShieldCheck size={23} /> : motivation.tone === "steady" ? <Target size={23} /> : <TrendingUp size={23} />}
        </div>
        <div className="aura-motivation-copy">
          <span className="aura-section-label">YOUR {target}% TARGET</span>
          <h2>{motivation.title}</h2>
          <p>{current < target ? `Your current attendance is ${pct(current)}. ${motivation.text}` : motivation.text}</p>
        </div>
        <div className="aura-target-pill"><span>Target</span><strong>{target}%</strong></div>
      </div>

      <section className="aura-subject-panel aura-glass">
        <div className="aura-panel-heading">
          <div>
            <span className="aura-section-label">SUBJECT PERFORMANCE</span>
            <h2>Your attendance, subject by subject</h2>
            <p>See where you're strong and which subjects need a little extra attention.</p>
          </div>
          <span className="aura-subject-count">{subjectStats.length} subjects</span>
        </div>
        {subjectStats.length ? (
          <div className="aura-subject-list">
            {subjectStats.map((subject) => {
              const value = Math.max(0, Math.min(100, Number(subject.percentage) || 0));
              const good = value >= target;
              const lab = /lab/i.test(subject.subject || "");
              return (
                <article className="aura-subject-row" key={subject.subject}>
                  <span className={`aura-subject-icon ${lab ? "lab" : "class"}`}>
                    {lab ? <FlaskConical size={18} /> : <BookOpen size={18} />}
                  </span>
                  <div className="aura-subject-main">
                    <div className="aura-subject-name-line">
                      <strong>{subject.subject}</strong>
                      <span className={good ? "aura-status-good" : "aura-status-low"}>{good ? "On target" : "Needs focus"}</span>
                    </div>
                    <div className="aura-progress-track"><span className={good ? "good" : "low"} style={{ width: `${value}%` }} /></div>
                    <small>{Number(subject.present) || 0} present · {Number(subject.absent) || 0} absent · {Number(subject.total) || 0} marked</small>
                  </div>
                  <strong className={`aura-subject-percent ${good ? "good" : "low"}`}>{pct(value)}</strong>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="aura-subject-empty">
            <BookOpen size={22} />
            <strong>Your subject insights will appear here</strong>
            <p>Mark classes as Present or Absent in your schedule to build your subject-wise attendance report.</p>
          </div>
        )}
      </section>
    </section>
  );
}
