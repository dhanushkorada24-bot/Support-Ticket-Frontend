import React, {useEffect, useMemo, useState} from "react";
import {LifeBuoy, LogOut, Plus, Search, RefreshCw, Ticket, Users, CheckCircle2, Clock3} from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
async function request(path, token, options={}) {
  const res = await fetch(`${API}${path}`, { ...options, headers: {"Content-Type":"application/json", ...(token?{Authorization:`Bearer ${token}`} : {}), ...(options.headers||{})}});
  const body = res.status===204 ? null : await res.json().catch(()=>null);
  if(!res.ok) throw new Error(body?.message || body?.error || `Request failed (${res.status})`);
  return body;
}
export default function App(){
  const [token,setToken]=useState(localStorage.getItem("token")||"");
  const [user,setUser]=useState(JSON.parse(localStorage.getItem("user")||"null"));
  const [mode,setMode]=useState("login"), [error,setError]=useState(""), [busy,setBusy]=useState(false);
  const [tickets,setTickets]=useState([]), [agents,setAgents]=useState([]), [query,setQuery]=useState("");
  const [showNew,setShowNew]=useState(false), [form,setForm]=useState({subject:"",description:"",priority:"MEDIUM"});
  const [auth,setAuth]=useState({name:"",email:"",password:"",role:"CUSTOMER"});
  const [statusFilter,setStatusFilter]=useState("ALL");
  async function load(){
    try { const t=await request("/tickets",token); setTickets(Array.isArray(t)?t:(t.content||[])); 
      if(user?.role==="AGENT" || user?.role==="ADMIN") setAgents(await request("/agents",token));
    } catch(e){setError(e.message);}
  }
  useEffect(()=>{if(token) load();},[token]);
  async function authenticate(e){
    e.preventDefault(); setBusy(true); setError("");
    try {
      const path=mode==="register"?"/auth/register":"/auth/login";
      const payload=mode==="register"?auth:{email:auth.email,password:auth.password};
      const data=await request(path,"",{method:"POST",body:JSON.stringify(payload)});
      localStorage.setItem("token",data.token); localStorage.setItem("user",JSON.stringify(data.user));
      setToken(data.token); setUser(data.user);
    }catch(e){setError(e.message);}finally{setBusy(false);}
  }
  function logout(){localStorage.clear();setToken("");setUser(null);setTickets([]);}
  async function createTicket(e){
    e.preventDefault();setError("");
    try{await request("/tickets",token,{method:"POST",body:JSON.stringify(form)});setForm({subject:"",description:"",priority:"MEDIUM"});setShowNew(false);load();}
    catch(e){setError(e.message);}
  }
  async function updateTicket(id, payload){
    try{await request(`/tickets/${id}`,token,{method:"PATCH",body:JSON.stringify(payload)});load();}
    catch(e){setError(e.message);}
  }
  const visible=useMemo(()=>tickets.filter(t=>(statusFilter==="ALL"||t.status===statusFilter)&&(`${t.subject} ${t.description} ${t.id}`.toLowerCase().includes(query.toLowerCase()))),[tickets,statusFilter,query]);
  if(!token) return <main className="auth"><section className="auth-card"><div className="brand"><LifeBuoy/> Support Desk</div><h1>{mode==="login"?"Welcome back":"Create your account"}</h1><p className="muted">A simple place to raise and manage support requests.</p><form onSubmit={authenticate}>
    {mode==="register"&&<><label>Full name<input required value={auth.name} onChange={e=>setAuth({...auth,name:e.target.value})}/></label><label>Account type<select value={auth.role} onChange={e=>setAuth({...auth,role:e.target.value})}><option value="CUSTOMER">Customer</option><option value="AGENT">Agent</option></select></label></>}
    <label>Email<input type="email" required value={auth.email} onChange={e=>setAuth({...auth,email:e.target.value})}/></label>
    <label>Password<input type="password" required minLength="6" value={auth.password} onChange={e=>setAuth({...auth,password:e.target.value})}/></label>
    {error&&<div className="error">{error}</div>}<button className="primary" disabled={busy}>{busy?"Please wait…":mode==="login"?"Sign in":"Register"}</button>
  </form><p className="switch">{mode==="login"?"New here?":"Already registered?"} <button onClick={()=>{setMode(mode==="login"?"register":"login");setError("");}}>{mode==="login"?"Create account":"Sign in"}</button></p></section></main>;
  return <div className="app"><aside className="sidebar"><div className="brand"><LifeBuoy/> Support Desk</div><div className="profile"><div className="avatar">{user?.name?.[0]||"U"}</div><div><b>{user?.name}</b><small>{user?.role}</small></div></div><div className="side-label">WORKSPACE</div><div className="nav active"><Ticket size={18}/> Tickets</div>{(user?.role==="AGENT"||user?.role==="ADMIN")&&<div className="nav"><Users size={18}/> Agent workspace</div>}<button className="logout" onClick={logout}><LogOut size={17}/> Sign out</button></aside>
  <main className="content"><header><div><div className="eyebrow">SUPPORT WORKSPACE</div><h1>{user?.role==="CUSTOMER"?"My support tickets":"Ticket management"}</h1><p className="muted">Track requests, collaborate and keep issues moving.</p></div><button className="primary" onClick={()=>setShowNew(true)}><Plus size={17}/> New ticket</button></header>
  <div className="stats"><div className="stat"><Ticket/><span>Total tickets</span><strong>{tickets.length}</strong></div><div className="stat"><Clock3/><span>Open</span><strong>{tickets.filter(t=>t.status==="OPEN"||t.status==="IN_PROGRESS").length}</strong></div><div className="stat"><CheckCircle2/><span>Resolved</span><strong>{tickets.filter(t=>t.status==="RESOLVED"||t.status==="CLOSED").length}</strong></div></div>
  <section className="panel"><div className="toolbar"><div><h2>All tickets</h2><p className="muted">Review and update support requests.</p></div><div className="tools"><div className="search"><Search size={16}/><input placeholder="Search tickets…" value={query} onChange={e=>setQuery(e.target.value)}/></div><select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="ALL">All statuses</option>{["OPEN","IN_PROGRESS","RESOLVED","CLOSED"].map(x=><option key={x}>{x}</option>)}</select><button className="icon-btn" onClick={load} title="Refresh"><RefreshCw size={17}/></button></div></div>
  {error&&<div className="error">{error}</div>}
  <div className="ticket-list">{visible.map(t=><article className="ticket" key={t.id}><div className="ticket-icon"><Ticket/></div><div className="ticket-main"><div className="ticket-title">#{t.id} · {t.subject}</div><p>{t.description}</p><small>Priority: {t.priority||"MEDIUM"} · Created {t.createdAt?new Date(t.createdAt).toLocaleDateString():""}</small></div><div className="ticket-actions"><span className={`pill ${String(t.status||"OPEN").toLowerCase()}`}>{t.status||"OPEN"}</span>{user?.role!=="CUSTOMER"&&<select value={t.status||"OPEN"} onChange={e=>updateTicket(t.id,{status:e.target.value})}><option>OPEN</option><option>IN_PROGRESS</option><option>RESOLVED</option><option>CLOSED</option></select>}</div></article>)}
  {!visible.length&&<div className="empty">No tickets found. Create a ticket to get started.</div>}</div></section>
  </main>
  {showNew&&<div className="modal-backdrop"><form className="modal" onSubmit={createTicket}><button type="button" className="close" onClick={()=>setShowNew(false)}>×</button><h2>Create a ticket</h2><p className="muted">Describe the issue and our support team will help.</p><label>Subject<input required value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})}/></label><label>Description<textarea required rows="5" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><label>Priority<select value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}><option>LOW</option><option>MEDIUM</option><option>HIGH</option></select></label><button className="primary">Submit ticket</button></form></div>}
  </div>;
}