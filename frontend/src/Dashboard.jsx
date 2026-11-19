import React from "react";
import { ArrowDownRight, ArrowUpRight, BookOpen, CalendarDays, CheckCircle2, FlaskConical, ShieldCheck, Sparkles, Target, TrendingUp } from "lucide-react";
import "./Dashboard.css";

const pct = (n) => `${Math.round(Number(n) || 0)}%`;

function getMotivation(percentage, target, remaining) {
  if (remaining === 0 && percentage >= target) return { tone: "safe", title: "You're in safe hands", text: "Great consistency. Keep this rhythm and enjoy a little breathing room — your attendance is on track." };
  if (percentage >= target + 10) return { tone: "safe", title: "You're in the safe zone", text: "Excellent work. You have a healthy buffer, so keep attending regularly and protect your progress." };
  if (percentage >= target) return { tone: "steady", title: "Target secured — keep it steady", text: "You're meeting the target. A few more classes will give you an even safer buffer." };
  const needed = Math.max(0, Math.ceil((target * (100) - percentage * 0) / 100));
  return { tone: "focus", title: "Let's bring it back to 75%", text: `You're below the target right now. Attend every upcoming class consistently; each class you attend helps move your percentage in the right direction.` , needed };
}

export default function Dashboard({ session, effectiveSection, settings, stats, prediction, subjectStats = [], attendanceForecast = { ifAttendAll: 0, ifMissAll: 0, remaining: 0 }, onViewSchedule }) {
  const target = Number(settings?.attendanceTarget || 75);
  const current = Number(stats?.percentage || 0);
  const motivation = getMotivation(current, target, subjectStats.length);
  const firstName = session?.name?.trim()?.split(/\s+/)?.[0] || "there";
  const dateLabel = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  return <section className="aura-dashboard" aria-label="Student dashboard">
    <div className="aura-welcome aura-glass">
      <div className="aura-welcome-copy">
        <div className="aura-kicker"><Sparkles size={14}/> YOUR CAMPUS, YOUR PROGRESS</div>
        <h1>Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}, <span>{firstName}</span>.</h1>
        <p className="aura-welcome-sub">Welcome back to AURA. Your progress is personal, and every class is a fresh opportunity to move forward.</p>
        <div className="aura-welcome-meta"><span><CalendarDays size={14}/>{dateLabel}</span><span><ShieldCheck size={14}/>{settings?.year || "Student"} · Section {effectiveSection}</span></div>
        <button className="aura-schedule-cta" onClick={onViewSchedule} type="button"><CalendarDays size={17}/> View my schedule <span>→</span></button>
      </div>
      <div className="aura-ring-wrap"><div className="aura-progress-ring" style={{"--aura-progress": `${Math.max(0, Math.min(100, current))}%`}}><div><strong>{pct(current)}</strong><span>ATTENDANCE</span></div></div><p>Overall attendance</p></div>
      <div className="aura-welcome-glow" aria-hidden="true"/>
    </div>

    <div className="aura-stat-grid">
      <article className="aura-stat aura-glass"><span className="aura-stat-icon cyan"><CheckCircle2 size={18}/></span><div><p>Classes attended</p><strong>{stats?.present ?? 0}</strong><small>Present marks</small></div></article>
      <article className="aura-stat aura-glass"><span className="aura-stat-icon red"><ArrowDownRight size={18}/></span><div><p>Classes missed</p><strong>{stats?.absent ?? 0}</strong><small>Absent marks</small></div></article>
      <article className="aura-stat aura-glass"><span className="aura-stat-icon violet"><BookOpen size={18}/></span><div><p>Marked classes</p><strong>{stats?.total ?? 0}</strong><small>Recorded sessions</small></div></article>
      <article className="aura-stat aura-glass"><span className="aura-stat-icon green"><Target size={18}/></span><div><p>Attendance goal</p><strong>{target}%</strong><small>{current >= target ? "You are meeting your target" : `${Math.max(0, Math.ceil((target * stats.total - 100 * stats.present) / (100 - target)))} attended classes needed to reach target`}</small></div></article>
    </div>

    <div className={`aura-motivation aura-glass ${motivation.tone}`}>
      <div className="aura-motivation-icon">{motivation.tone === "safe" ? <ShieldCheck size={23}/> : motivation.tone === "steady" ? <Target size={23}/> : <TrendingUp size={23}/>}</div>
      <div className="aura-motivation-copy"><span className="aura-section-label">YOUR 75% TARGET</span><h2>{motivation.title}</h2><p>{current < target ? `Your current attendance is ${pct(current)}. ${motivation.text}` : motivation.text}</p></div>
      <div className="aura-target-pill"><span>Target</span><strong>{target}%</strong></div>
    </div>

    <section className="aura-subject-panel aura-glass">
      <div className="aura-panel-heading"><div><span className="aura-section-label">SUBJECT PERFORMANCE</span><h2>Your attendance, subject by subject</h2><p>See where you're strong and which subjects need a little extra attention.</p></div><span className="aura-subject-count">{subjectStats.length} subjects</span></div>
      {subjectStats.length ? <div className="aura-subject-list">{subjectStats.map((subject) => {
        const value = Number(subject.percentage || 0); const good = value >= target; const lab = /lab/i.test(subject.subject);
        return <article className="aura-subject-row" key={subject.subject}>
          <span className={`aura-subject-icon ${lab ? "lab" : "class"}`}>{lab ? <FlaskConical size={18}/> : <BookOpen size={18}/>}</span>
          <div className="aura-subject-main"><div className="aura-subject-name-line"><strong>{subject.subject}</strong><span className={good ? "aura-status-good" : "aura-status-low"}>{good ? "On target" : "Needs focus"}</span></div><div className="aura-progress-track"><span className={good ? "good" : "low"} style={{width: `${Math.max(0,Math.min(100,value))}%`}}/></div><small>{subject.present} present · {subject.absent} absent · {subject.total} marked</small></div>
          <strong className={`aura-subject-percent ${good ? "good" : "low"}`}>{pct(value)}</strong>
        </article>;
      })}</div> : <div className="aura-subject-empty"><BookOpen size={22}/><strong>Your subject insights will appear here</strong><p>Mark classes as Present or Absent in your schedule to build your subject-wise attendance report.</p></div>}
    </section>
  </section>;
}
