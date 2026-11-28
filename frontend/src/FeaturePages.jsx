import React, {useState} from 'react';
import './Features.css';
const read=(k,d=[])=>{try{return JSON.parse(localStorage.getItem(k)||JSON.stringify(d))}catch{return d}};
export function AttendancePredictor({records={}}){
 
  const entries=Object.values(records||{}); 
  const total=entries.length; 
  const present=entries.filter(v=>v===true||v==='Present'||v?.status==='Present'||v?.present===true).length; 
  const absent=total-present;
 
  const [target,setTarget]=useState(75); 
  const [extra,setExtra]=useState(0); 
  const pct=total?present/total*100:0; 
  const needed=Math.max(0,Math.ceil((target*total-present*100)/(100-target))); 
  const canSkip=Math.max(0,Math.floor(present/(target/100)-total));
 return <section className="aura-feature-page"><header>
<p className="eyebrow">SMART ATTENDANCE</p><h1>Attendance Predictor</h1><p>Estimate attendance targets using your marked attendance records.</p></header>
<div className="aura-feature-grid">
<article className="aura-feature-card"><span>Current attendance</span><strong>{pct.toFixed(1)}%</strong><small>{present} present · {absent} absent · {total} marked</small></article>
<article className="aura-feature-card"><span>Potential classes you can miss</span><strong>{canSkip}</strong><small>Estimate at your current attendance</small></article></div>
<article className="aura-feature-card"><label>Target percentage <select value={target} onChange={e=>setTarget(Number(e.target.value))}>
<option value={75}>75%</option>
<option value={80}>80%</option>
<option value={85}>85%</option>
<option value={90}>90%</option></select></label><h2>{pct>=target?'Target achieved':`Attend approximately ${needed} consecutive classes`}</h2><p>This estimate assumes future classes are attended and no additional absences.</p></article></section>}
export function AttendanceReports({records={}}){
  const entries=Object.entries(records||{});
const count=entries.length;

  const present=entries.filter(([,v])=>v===true||v==='Present'||v?.status==='Present'||v?.present===true).length;

  const absent=count-present;
return <section className="aura-feature-page"><header>
<p className="eyebrow">ANALYTICS</p><h1>Attendance Reports</h1><p>Summary of the attendance entries currently recorded.</p></header>
<div className="aura-feature-grid">
<article className="aura-feature-card"><span>Recorded classes</span><strong>{count}</strong></article>
<article className="aura-feature-card"><span>Present</span><strong>{present}</strong></article>
<article className="aura-feature-card"><span>Absent</span><strong>{absent}</strong></article>
<article className="aura-feature-card"><span>Attendance</span><strong>{count?(present/count*100).toFixed(1):'0.0'}%</strong></article></div>
<article className="aura-feature-card"><h2>Recent records</h2>{entries.slice(-12).reverse().map(([k,v])=>
<div className="aura-report-row" key={k}><span>{k}</span><strong>{v===true||v==='Present'||v?.status==='Present'||v?.present===true?'Present':'Absent'}</strong></div>)}{!count&&<p>No attendance entries recorded yet.</p>}</article></section>}
export function AnnouncementsPage(){
  const items=read('aura_announcements');
return <section className="aura-feature-page"><header>
<p className="eyebrow">CAMPUS NOTICEBOARD</p><h1>Announcements</h1><p>Campus announcements saved in this browser.</p></header>{items.map(a=>
<article className="aura-feature-card" key={a.id}><h2>{a.title}</h2><p>{a.message}</p><small>{a.date||''}</small></article>)}{!items.length&&<article className="aura-feature-card">No announcements yet.</article>}</section>}
export function SupportTicketsPage({session}){const all=read('aura_support_requests');

  const mine=all.filter(x=>x.roll===session?.roll);
return <section className="aura-feature-page"><header>
<p className="eyebrow">REQUEST TRACKING</p><h1>My Support Requests</h1><p>Track the requests and complaints you have submitted.</p></header>{mine.map(t=>
<article className="aura-feature-card" key={t.id}>
<div className="aura-ticket-head"><strong>{t.subject}</strong>
<span className="aura-ticket-status">{t.status||'Open'}</span></div><small>{t.id} · {t.createdAt?.slice(0,10)} · {t.type}</small><p>{t.message}</p>{t.reply&&<div className="aura-ticket-reply"><strong>Host reply</strong><p>{t.reply}</p></div>}</article>)}{!mine.length&&<article className="aura-feature-card">No requests submitted yet. Use Help & Support to create one.</article>}</section>}
export function HostAnnouncementsPage(){
  const [items,setItems]=useState(read('aura_announcements'));

  const [title,setTitle]=useState('');

  const [message,setMessage]=useState('');

  const publish=(e)=>{e.preventDefault();if(!title.trim()||!message.trim())return;
const next=[{id:`ANN-${Date.now()}`,title:title.trim(),message:message.trim(),date:new Date().toLocaleDateString()},...items];setItems(next);localStorage.setItem('aura_announcements',JSON.stringify(next));setTitle('');setMessage('');};
return <section className="aura-feature-page"><h1>Announcements</h1>
<form className="aura-feature-card" onSubmit={publish}><h2>Publish notice</h2><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Announcement title" required/>
<textarea value={message} onChange={e=>setMessage(e.target.value)} placeholder="Announcement details" required/>
<button className="aura-primary" type="submit">Publish</button></form>{items.map(a=>
<article className="aura-feature-card" key={a.id}><h2>{a.title}</h2><p>{a.message}</p><small>{a.date}</small>
<button type="button" onClick={()=>{const next=items.filter(x=>x.id!==a.id);setItems(next);localStorage.setItem('aura_announcements',JSON.stringify(next));}}>Delete</button></article>)}</section>}
export function HostSupportRequestsPage(){
  const [items,setItems]=useState(read('aura_support_requests'));

  const [reply,setReply]=useState({});

  const save=(next)=>{setItems(next);localStorage.setItem('aura_support_requests',JSON.stringify(next));};
return <section className="aura-feature-page"><h1>Support Inbox</h1>{items.map(t=>
<article className="aura-feature-card" key={t.id}><h2>{t.subject}</h2><small>{t.id} · {t.roll} · {t.name} · {t.createdAt?.slice(0,10)}</small><p>{t.message}</p><label>Status <select value={t.status||'Open'} onChange={e=>save(items.map(x=>x.id===t.id?{...x,status:e.target.value}:x))}><option>Open</option><option>In Progress</option><option>Resolved</option></select></label>
<textarea placeholder="Reply to student" value={reply[t.id]??t.reply??''} onChange={e=>setReply({...reply,[t.id]:e.target.value})}/>
<button className="aura-primary" onClick={()=>save(items.map(x=>x.id===t.id?{...x,reply:reply[t.id]??x.reply}:x))}>Save reply</button></article>)}{!items.length&&<p>No requests yet.</p>}</section>}
