import React, { useEffect } from "react";
import "./OpeningAnimation.css";

export default function OpeningAnimation({ onComplete = () => {}, duration = 4000 }) {
  useEffect(() => {
    const id = window.setTimeout(onComplete, duration);
    return () => window.clearTimeout(id);
  }, [onComplete, duration]);
  return <main className="aura-intro" aria-label="AURA Campus loading">
    <div className="aura-intro-grid" />
    <div className="aura-intro-orbit orbit-one" /><div className="aura-intro-orbit orbit-two" />
    <div className="aura-intro-core"><div className="aura-intro-mark">A</div><div className="aura-intro-word">AURA</div><div className="aura-intro-campus">C A M P U S</div><p>SMART ATTENDANCE. BRIGHTER FUTURES.</p><div className="aura-intro-progress"><span /></div><small>Preparing your campus experience…</small></div>
    <div className="aura-intro-stars">{Array.from({length:28},(_,i)=><i key={i} style={{"--i":i}} />)}</div>
  </main>;
}
