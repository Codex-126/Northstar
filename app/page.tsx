'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';

type Assignment = { id:string; name:string; courseCode:string; courseColor:string; type:string; dueAt:string; estimatedMinutes:number; status:string; priority:string };
type Course = { id:string; code:string; name:string; color:string };
type CalendarEvent = { google_event_id:string; event_title:string; starts_at:string; ends_at:string; status:string };
const starter: Assignment[] = [
  { id:'preview-1', name:'Research Paper', courseCode:'POSC 302', courseColor:'#ef724f', type:'Paper', dueAt:'2026-09-20T17:00:00.000Z', estimatedMinutes:320, status:'in_progress', priority:'high' },
  { id:'preview-2', name:'Problem Set 4', courseCode:'ECON 201', courseColor:'#7256d8', type:'Problem set', dueAt:'2026-09-18T23:59:00.000Z', estimatedMinutes:120, status:'not_started', priority:'normal' },
  { id:'preview-3', name:'Chapter 6 response', courseCode:'ENGL 240', courseColor:'#d4a326', type:'Reading', dueAt:'2026-09-22T15:00:00.000Z', estimatedMinutes:45, status:'not_started', priority:'normal' },
];

export default function Home(){
  const [assignments,setAssignments]=useState<Assignment[]>(starter);
  const [courses,setCourses]=useState<Course[]>([]);
  const [filter,setFilter]=useState('active');
  const [addOpen,setAddOpen]=useState(false);
  const [notice,setNotice]=useState('Loading your assignment board…');
  const [needsLogin,setNeedsLogin]=useState(false);
  const [changed,setChanged]=useState(false);
  const [calendarEvents,setCalendarEvents]=useState<CalendarEvent[]>([]);
  const [calendarStatus,setCalendarStatus]=useState<'offline'|'connected'>('offline');

  useEffect(()=>{ const params=new URLSearchParams(location.search); if(params.get('calendar')==='connected') setNotice(`${params.get('events') ?? '0'} upcoming Google Calendar events imported.`); if(params.get('calendar')==='error') setNotice('Calendar access could not be completed. Please try again.'); fetch('/api/assignments').then(async r=>{ if(r.status===401){setNeedsLogin(true);setNotice('');return null} if(!r.ok) throw new Error(); return r.json() }).then(d=>{if(d){setAssignments(d.assignments);setNotice('')}}).catch(()=>setNotice('Northstar could not reach Supabase. Check the Vercel environment variables.')); fetch('/api/courses').then(r=>r.json()).then(d=>setCourses(d.courses??[])); fetch('/api/calendar').then(async r=>r.ok?r.json():null).then(d=>{if(d?.events?.length){setCalendarEvents(d.events);setCalendarStatus('connected')}}) },[]);
  const visible=useMemo(()=>assignments.filter(a=>filter==='all'||(filter==='done'?a.status==='submitted':a.status!=='submitted'&&a.status!=='graded')), [assignments,filter]);
  const minutes=assignments.filter(a=>a.status!=='submitted'&&a.status!=='graded').reduce((n,a)=>n+a.estimatedMinutes,0);
  const next=assignments.filter(a=>a.status!=='submitted'&&a.status!=='graded').sort((a,b)=>+new Date(a.dueAt)-+new Date(b.dueAt))[0];

  async function setStatus(id:string,status:string){
    const prior=assignments; setAssignments(xs=>xs.map(a=>a.id===id?{...a,status}:a));
    const r=await fetch(`/api/assignments/${id}`,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({status})});
    if(!r.ok){setAssignments(prior);setNotice('That update could not be saved.');}
  }
  async function addAssignment(e:FormEvent<HTMLFormElement>){
    e.preventDefault(); const form=new FormData(e.currentTarget);
    const courseId=String(form.get('courseId')); const selectedCourse=courses.find(c=>c.id===courseId);
    const payload={name:form.get('name'),courseId,type:form.get('type'),dueAt:new Date(String(form.get('dueAt'))).toISOString(),estimatedMinutes:Number(form.get('estimatedMinutes'))};
    const r=await fetch('/api/assignments',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});
    if(!r.ok){setNotice('Assignment saving is available when Northstar is opened inside ChatGPT.');return}
    const data=await r.json(); setAssignments(x=>[data.assignment,...x]); setAddOpen(false); if(!selectedCourse) setNotice('Choose a course before saving.');
  }
  async function connectCalendar(){
    const { createClient } = await import('@/lib/supabase/client');
    await createClient().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${location.origin}/auth/callback?calendar=connect`, scopes: 'https://www.googleapis.com/auth/calendar.readonly', queryParams: { access_type: 'offline', prompt: 'consent' } } });
  }

  if(needsLogin) return <main className="login"><section><span className="login-mark">N</span><p>WELCOME TO NORTHSTAR</p><h1>Your semester, pointed in the right direction.</h1><a className="login-button" href="/login">Continue with Google</a><small>Sign in once, then Northstar remembers your private direction board.</small></section></main>;

  return <main className="n-app" id="top">
    <header className="n-top"><a href="#top" className="n-brand"><span>N</span>Northstar</a><nav><a href="#today">Today</a><a href="#assignments">Assignments</a><a href="#courses">Courses</a></nav><div className="n-actions"><button className={calendarStatus==='connected'?'oauth-on':'oauth-off'} onClick={connectCalendar}>{calendarStatus==='connected'?'Calendar synced':'Connect calendar'}</button><button onClick={()=>setChanged(true)}>Something changed</button></div></header>
    <div className="n-wrap">
      {notice&&<div className="n-notice">{notice}</div>}
      <section className="n-greeting"><p>FRIDAY · AUGUST 22</p><h1>Good morning, Jonathan.</h1><span>One useful move at a time.</span></section>
      <section className="n-next">
        <div><p className="n-kicker">DO THIS NEXT</p><span className="n-course">{next?.courseCode??'ALL CLEAR'}</span><h2>{next?.name??'Nothing urgent'}</h2><p>{next?`${Math.round(next.estimatedMinutes/60*10)/10} hours estimated · ${next.status.replace('_',' ')}`:'Your active list is empty.'}</p></div>
        {next&&<button onClick={()=>setStatus(next.id,'in_progress')}>Begin <span>→</span></button>}
      </section>
      <section className="n-day" id="today">{calendarEvents.length ? calendarEvents.slice(0,4).map((event,index)=><div key={event.google_event_id}><p>{new Date(event.starts_at).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}</p><span>{event.event_title}</span>{index<Math.min(calendarEvents.length,4)-1&&<i/>}</div>) : <><div><p>Your day</p><span>Connect Google Calendar to import upcoming events.</span></div><button onClick={connectCalendar}>Connect calendar</button></>}</section>
      <section className="n-assign" id="assignments">
        <div className="n-section-head"><div><p className="n-kicker">PHASE 2</p><h2>Assignments</h2><span>{Math.round(minutes/60*10)/10} hours of active work</span></div><button className="n-add" onClick={()=>setAddOpen(true)}>＋ Add assignment</button></div>
        <div className="n-filters"><button className={filter==='active'?'active':''} onClick={()=>setFilter('active')}>Active</button><button className={filter==='done'?'active':''} onClick={()=>setFilter('done')}>Submitted</button><button className={filter==='all'?'active':''} onClick={()=>setFilter('all')}>All</button></div>
        <div className="n-list">{visible.map(a=><article className="n-row" key={a.id}><span className="n-dot" style={{background:a.courseColor}}/><div className="n-row-main"><small>{a.courseCode} · {a.type}</small><strong>{a.name}</strong></div><div className="n-due"><small>DUE</small><strong>{new Date(a.dueAt).toLocaleDateString('en-US',{month:'short',day:'numeric'})}</strong></div><div className="n-effort"><small>EFFORT</small><strong>{a.estimatedMinutes<60?`${a.estimatedMinutes}m`:`${Math.round(a.estimatedMinutes/6)/10}h`}</strong></div><select aria-label={`Status for ${a.name}`} value={a.status} onChange={e=>setStatus(a.id,e.target.value)}><option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="submitted">Submitted</option><option value="graded">Graded</option></select></article>)}{!visible.length&&<p className="n-empty">Nothing here. Clean slate.</p>}</div>
      </section>
      <section className="n-courses" id="courses"><p className="n-kicker">COURSES</p><div><span><i style={{background:'#7256d8'}}/>ECON 201</span><span><i style={{background:'#ef724f'}}/>POSC 302</span><span><i style={{background:'#d4a326'}}/>ENGL 240</span><button>＋ Add course</button></div></section>
    </div>
    {addOpen&&<div className="n-backdrop" onMouseDown={()=>setAddOpen(false)}><form className="n-modal" onSubmit={addAssignment} onMouseDown={e=>e.stopPropagation()}><button type="button" className="n-x" onClick={()=>setAddOpen(false)}>×</button><p className="n-kicker">NEW ASSIGNMENT</p><h2>Add what matters.</h2><label>Name<input name="name" required placeholder="Problem Set 5"/></label><div className="n-fields"><label>Course<select name="courseId" required>{courses.length?courses.map(c=><option value={c.id} key={c.id}>{c.code}</option>):<option value="">Add a course first</option>}</select></label><label>Type<select name="type"><option>Assignment</option><option>Paper</option><option>Exam</option><option>Reading</option><option>Project</option></select></label></div><div className="n-fields"><label>Due<input name="dueAt" type="datetime-local" required/></label><label>Estimate (minutes)<input name="estimatedMinutes" type="number" min="5" step="5" defaultValue="60" required/></label></div><button className="n-save">Save assignment</button></form></div>}
    {changed&&<div className="n-backdrop" onMouseDown={()=>setChanged(false)}><section className="n-modal" onMouseDown={e=>e.stopPropagation()}><button className="n-x" onClick={()=>setChanged(false)}>×</button><p className="n-kicker">SOMETHING CHANGED</p><h2>Tell Northstar.</h2><textarea placeholder="The paper was pushed back a week."/><p className="n-muted">AI interpretation is not active yet. Nothing will change without review.</p><button className="n-save" onClick={()=>setChanged(false)}>Keep as a note</button></section></div>}
  </main>
}
