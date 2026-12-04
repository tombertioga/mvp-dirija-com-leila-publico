import { useMemo, useState } from "react";
import { useEntityCollection } from "@/hooks/useEntityCollection";
import { Button, Input, Textarea } from "@/components/ds/index";
import { CalendarDays, ChevronLeft, ChevronRight, Plus, X, Clock, Trash2 } from "lucide-react";

const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pretty = (v) => v ? new Date(v+"T12:00:00").toLocaleDateString("pt-BR") : "";
const empty = () => ({ titulo:"Compromisso pessoal", data:iso(new Date()), diaInteiro:true, horaInicio:"", horaFim:"", motivo:"" });

export default function AgendaPlanner({ aulas = [] }) {
  const { items: bloqueios, create, remove } = useEntityCollection("BloqueioAgenda", { sort:"data" });
  const [view, setView] = useState("mes");
  const [cursor, setCursor] = useState(() => new Date());
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(empty());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [selectedDate, setSelectedDate] = useState(iso(new Date()));

  const start = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const offset = start.getDay();
  const days = new Date(cursor.getFullYear(), cursor.getMonth()+1, 0).getDate();
  const monthLabel = cursor.toLocaleDateString("pt-BR",{month:"long",year:"numeric"});
  const activeBlocks = bloqueios.filter(b=>b.status!=="cancelado");
  const dayEvents = (date) => [
    ...aulas.filter(a=>a.date===date && !["cancelada","remarcada"].includes(a.status)).map(a=>({id:a.id,type:"aula",time:a.time,title:a.studentName||"Aula",status:a.status})),
    ...activeBlocks.filter(b=>b.data===date).map(b=>({id:b.id,type:"bloqueio",time:b.diaInteiro?"Dia inteiro":b.horaInicio&&b.horaFim?`${b.horaInicio}–${b.horaFim}`:"Horário bloqueado",title:b.titulo,status:"bloqueado"}))
  ].sort((a,b)=>(a.time||"").localeCompare(b.time||""));
  const visibleDates = useMemo(() => {
    if(view==="dia") return [selectedDate];
    if(view==="semana") {
      const d=new Date(selectedDate+"T12:00:00"); d.setDate(d.getDate()-d.getDay());
      return Array.from({length:7},(_,i)=>{const x=new Date(d);x.setDate(d.getDate()+i);return iso(x);});
    }
    return Array.from({length:days},(_,i)=>iso(new Date(cursor.getFullYear(),cursor.getMonth(),i+1)));
  },[view,selectedDate,days,cursor]);
  const move = (dir) => {
    if(view==="dia"){const d=new Date(selectedDate+"T12:00:00");d.setDate(d.getDate()+dir);setSelectedDate(iso(d));setCursor(d);}
    else if(view==="semana"){const d=new Date(selectedDate+"T12:00:00");d.setDate(d.getDate()+dir*7);setSelectedDate(iso(d));setCursor(d);}
    else setCursor(new Date(cursor.getFullYear(),cursor.getMonth()+dir,1));
  };
  const submit = async (e) => {
    e.preventDefault(); setError("");
    if(!form.titulo.trim()||!form.data){setError("Informe o título e a data do bloqueio.");return;}
    if(!form.diaInteiro && (!form.horaInicio||!form.horaFim||form.horaInicio>=form.horaFim)){setError("Informe um intervalo válido: o fim deve ser posterior ao início.");return;}
    // As aulas são consideradas blocos de 60 minutos para validar conflitos.
    const toMin = (s) => {const [h,m]=String(s||"0:0").split(":").map(Number);return h*60+m;};
    const conflictAula = aulas.some(a=>a.date===form.data&&!["cancelada","remarcada","concluida"].includes(a.status)&&(form.diaInteiro || (toMin(a.time)<toMin(form.horaFim)&&toMin(a.time)+60>toMin(form.horaInicio))));
    const conflictBlock = activeBlocks.some(b=>b.data===form.data&&(b.diaInteiro||form.diaInteiro||(toMin(b.horaInicio)<toMin(form.horaFim)&&toMin(b.horaFim)>toMin(form.horaInicio))));
    if(conflictAula) { setError("Existe aula cadastrada nesse período. Cancele ou remarque a aula antes de bloquear o horário."); return; }
    if(conflictBlock) { setError("Já existe um bloqueio que se sobrepõe a esse horário."); return; }
    setSaving(true);
    try { await create({...form,diaInteiro:Boolean(form.diaInteiro),status:"ativo"}); setShowForm(false); setForm(empty()); setSelectedDate(form.data); setCursor(new Date(form.data+"T12:00:00")); }
    catch { setError("Não foi possível salvar o bloqueio. Tente novamente."); }
    finally { setSaving(false); }
  };
  const weekdays=["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
  return <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
    <div className="flex flex-wrap items-center gap-3 border-b border-border p-4 sm:p-5">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-petrol-700"><CalendarDays className="h-5 w-5"/></div>
      <div className="min-w-0 flex-1"><h2 className="font-heading text-lg font-semibold text-petrol-800">Minha disponibilidade</h2><p className="text-caption text-muted-foreground">Visualize aulas e bloqueie horários de compromissos pessoais.</p></div>
      <Button onClick={()=>{setForm({...empty(),data:selectedDate});setError("");setShowForm(true);}} className="min-h-10"><Plus className="mr-1 h-4 w-4"/> Bloquear horário</Button>
    </div>
    <div className="flex flex-wrap items-center gap-2 p-4 sm:px-5">
      <Button variant="outline" size="sm" onClick={()=>move(-1)} aria-label="Período anterior"><ChevronLeft className="h-4 w-4"/></Button>
      <Button variant="outline" size="sm" onClick={()=>{const d=new Date();setCursor(d);setSelectedDate(iso(d));}} >Hoje</Button>
      <Button variant="outline" size="sm" onClick={()=>move(1)} aria-label="Próximo período"><ChevronRight className="h-4 w-4"/></Button>
      <h3 className="ml-1 flex-1 font-heading font-semibold capitalize">{view==="mes"?monthLabel:view==="semana"?"Semana de "+pretty(visibleDates[0]):pretty(selectedDate)}</h3>
      <div className="flex rounded-lg border border-border p-1">
        {["mes","semana","dia"].map(v=><button key={v} onClick={()=>setView(v)} className={`rounded-md px-3 py-1.5 text-body-sm capitalize ${view===v?"bg-primary text-primary-foreground":"text-muted-foreground hover:bg-surface"}`}>{v}</button>)}
      </div>
    </div>
    {view==="mes" && <div className="grid grid-cols-7 border-t border-border">
      {weekdays.map(d=><div key={d} className="border-b border-r border-border px-1 py-2 text-center text-caption font-semibold text-muted-foreground sm:py-3">{d}</div>)}
      {Array.from({length:offset},(_,i)=><div key={"empty"+i} className="min-h-16 border-b border-r border-border bg-surface/30 sm:min-h-24"/>)}
      {Array.from({length:days},(_,i)=>{const date=iso(new Date(cursor.getFullYear(),cursor.getMonth(),i+1));const events=dayEvents(date);return <button key={date} onClick={()=>{setSelectedDate(date);setView("dia");}} className={`min-w-0 min-h-16 border-b border-r border-border p-1 text-left transition-colors hover:bg-surface/70 sm:min-h-24 sm:p-2 ${date===iso(new Date())?"bg-primary/5":""}`}>
        <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${date===iso(new Date())?"bg-primary text-primary-foreground":"text-foreground"}`}>{i+1}</span>
        <span className="mt-1 flex flex-col gap-1">{events.slice(0,2).map(ev=><span key={ev.id} className={`truncate rounded px-1 py-0.5 text-[10px] sm:text-xs ${ev.type==="bloqueio"?"bg-warning/15 text-warning":"bg-primary/10 text-petrol-800"}`}>{ev.time==="Dia inteiro"?"Bloqueado":ev.time} {ev.title}</span>)}{events.length>2&&<span className="text-[10px] text-muted-foreground">+{events.length-2} mais</span>}</span>
      </button>;})}
    </div>}
    {view!=="mes" && <div className="divide-y divide-border">{visibleDates.map(date=><div key={date} className="p-3 sm:p-4"><button onClick={()=>setSelectedDate(date)} className={`mb-2 font-semibold ${date===selectedDate?"text-primary":"text-foreground"}`}>{weekdays[new Date(date+"T12:00:00").getDay()]}, {pretty(date)}</button>{dayEvents(date).length===0?<p className="py-2 text-body-sm text-muted-foreground">Sem eventos ou bloqueios.</p>:<div className="space-y-2">{dayEvents(date).map(ev=><div key={ev.id} className={`flex items-center gap-3 rounded-lg p-3 ${ev.type==="bloqueio"?"bg-warning/10":"bg-surface"}`}><Clock className="h-4 w-4 shrink-0 text-muted-foreground"/><span className="w-28 shrink-0 text-body-sm font-semibold">{ev.time}</span><span className="min-w-0 flex-1 text-body-sm">{ev.title}</span>{ev.type==="bloqueio"?<button onClick={async()=>{if(confirm("Remover este bloqueio?"))await remove(ev.id);}} className="rounded p-2 text-muted-foreground hover:text-destructive" aria-label="Remover bloqueio"><Trash2 className="h-4 w-4"/></button>:null}</div>)}</div>}</div>)}</div>}
    <div className="flex flex-wrap gap-4 border-t border-border px-4 py-3 text-caption text-muted-foreground sm:px-5"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-primary/30"/> Aulas</span><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-warning/40"/> Bloqueios pessoais</span></div>
    {showForm&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3"><form onSubmit={submit} className="max-h-[90dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-card p-5 shadow-xl sm:p-6">
      <div className="flex items-center justify-between"><div><h3 className="font-heading text-lg font-semibold">Bloquear disponibilidade</h3><p className="text-body-sm text-muted-foreground">Esse bloqueio não cria aula nem altera pacotes.</p></div><button type="button" onClick={()=>setShowForm(false)} aria-label="Fechar" className="rounded-lg p-2 hover:bg-surface"><X className="h-4 w-4"/></button></div>
      <div><label className="mb-1 block text-body-sm font-medium">Título do compromisso</label><Input required value={form.titulo} onChange={e=>setForm(s=>({...s,titulo:e.target.value}))} placeholder="Ex.: compromisso pessoal"/></div>
      <div><label className="mb-1 block text-body-sm font-medium">Data</label><Input required type="date" value={form.data} onChange={e=>setForm(s=>({...s,data:e.target.value}))}/></div>
      <label className="flex items-center gap-2 text-body-sm"><input type="checkbox" checked={Boolean(form.diaInteiro)} onChange={e=>setForm(s=>({...s,diaInteiro:e.target.checked}))}/> Fechar o dia inteiro</label>
      {!form.diaInteiro&&<div className="grid grid-cols-2 gap-3"><div><label className="mb-1 block text-body-sm font-medium">Início</label><Input type="time" required value={form.horaInicio} onChange={e=>setForm(s=>({...s,horaInicio:e.target.value}))}/></div><div><label className="mb-1 block text-body-sm font-medium">Fim</label><Input type="time" required value={form.horaFim} onChange={e=>setForm(s=>({...s,horaFim:e.target.value}))}/></div></div>}
      <div><label className="mb-1 block text-body-sm font-medium">Observação (opcional)</label><Textarea value={form.motivo} onChange={e=>setForm(s=>({...s,motivo:e.target.value}))} placeholder="Detalhes do compromisso"/></div>
      {error&&<p role="alert" className="text-body-sm text-destructive">{error}</p>}
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={()=>setShowForm(false)}>Cancelar</Button><Button type="submit" disabled={saving}>{saving?"Salvando…":"Salvar bloqueio"}</Button></div>
    </form></div>}
  </section>;
}
