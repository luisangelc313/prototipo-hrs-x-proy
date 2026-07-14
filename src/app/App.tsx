import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import {
  Clock, BarChart3, BookOpen, Plus, Trash2, ChevronDown, Users, Layers,
  Activity, TrendingUp, Calendar, CheckCircle2, X, Edit3, LogOut, Shield,
  User, Eye, EyeOff, AlertCircle, FileText, ChevronRight, Settings,
  Sun, Moon, Camera, Lock, Bell, FileSpreadsheet, Download, LayoutDashboard,
  Send, Cake, Gift, PartyPopper, Star, Heart, Zap, Award,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Toaster, toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

type Role = "admin" | "user";
type Theme = "dark" | "light";

type Permissions = {
  canExport: boolean;
  canViewReports: boolean;
  canSendGreetings: boolean;
};

type UserProfile = {
  id: string;
  name: string;
  lastName: string;
  email: string;
  password: string;
  role: Role;
  avatar: string;
  avatarColor: string;
  birthday: string; // "MM-DD"
  active: boolean;
  permissions: Permissions;
  photo?: string;
};

type Actividad = {
  id: string;
  userId: string;
  periodo: number;
  mes: string;
  cliente: string;
  solucion: string;
  proyecto: string;
  actividad: string;
  horas: number;
};

type Greeting = {
  id: string;
  fromId: string;
  toId: string;
  message: string;
  date: string;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const MESES = [
  "ENERO","FEBRERO","MARZO","ABRIL","MAYO","JUNIO",
  "JULIO","AGOSTO","SEPTIEMBRE","OCTUBRE","NOVIEMBRE","DICIEMBRE",
];
const PERIODOS = [2024, 2025, 2026, 2027];
const TODAY = new Date("2026-06-30");
const TODAY_MMDD = `${String(TODAY.getMonth()+1).padStart(2,"0")}-${String(TODAY.getDate()).padStart(2,"0")}`;

const AVATAR_COLORS = [
  "#10B981","#6366F1","#F59E0B","#EC4899","#3B82F6","#EF4444","#8B5CF6","#14B8A6","#F97316",
];

const CLIENTES_INIT = [
  "TEMAS ADMIN","VISSCHER","PRINTPACK","SAINT GOBAIN","DISAGRO","BUNGE","MARS",
  "ENESA SALUD LMP","SELMEC","TERMIZ","HYB","CIPSA","JAFRA","DTS","ESTAFETA",
  "COLGATE","ARCOSA","TRINITY","FULLER","KELLOGG","AAK","USG","KIMBERLY",
  "PONDEROSA","SANTA CARMEN","ESTEE LAUDER","TERMOTECNICA","GBN","AXALTA",
];
const SOLUCIONES_INIT = [
  "CONNECTOR","EREQ","RFE","DOCUMENTA","COTIZA","VERIFICA","NA","EFE","ICE","EXPENSES",
];
const ACTIVIDADES_INIT = [
  "DESARROLLO","BUG","IMPLEMENTACIÓN","JUNTAS","ADMINISTRATIVO","TESTING",
  "ANÁLISIS","MANTENIMIENTO","CAPACITACIONES","DOCUMENTACIÓN CLIENTE",
  "DOCUMENTACIÓN INTERNA","HYPERCARE (REPORTES)","ARAÑA - CASOS DE SOPORTE","SEGUIMIENTO",
];

// ─── Mock users (Luis has birthday TODAY = June 30) ──────────────────────────

const USERS_INIT: UserProfile[] = [
  {
    id:"u1", name:"Luis", lastName:"Castillo", email:"luis@b2bnegocios.mx",
    password:"luis123", role:"user", avatar:"LC", avatarColor:"#10B981",
    birthday:"06-30", active:true,
    permissions:{ canExport:true, canViewReports:true, canSendGreetings:true },
  },
  {
    id:"u2", name:"Ana", lastName:"Martínez", email:"ana@b2bnegocios.mx",
    password:"ana123", role:"user", avatar:"AM", avatarColor:"#EC4899",
    birthday:"03-15", active:true,
    permissions:{ canExport:true, canViewReports:true, canSendGreetings:true },
  },
  {
    id:"u3", name:"Carlos", lastName:"Reyes", email:"admin@b2bnegocios.mx",
    password:"admin123", role:"admin", avatar:"CR", avatarColor:"#6366F1",
    birthday:"12-10", active:true,
    permissions:{ canExport:true, canViewReports:true, canSendGreetings:true },
  },
];

const MOCK_ACTIVITIES: Actividad[] = [
  { id:"1",userId:"u1",periodo:2026,mes:"ENERO",cliente:"SAINT GOBAIN",solucion:"CONNECTOR",proyecto:"(PL75) Autorización - F2 sinOC FI. Ajustes a importe de prorrateo y validación al guardarlo.",actividad:"DESARROLLO",horas:8 },
  { id:"2",userId:"u1",periodo:2026,mes:"ENERO",cliente:"SAINT GOBAIN",solucion:"CONNECTOR",proyecto:"(PL75) Servicio 3WM - TXT. Ajustes cecos, clave proveedor, cuadrar números en líneas totales.",actividad:"DESARROLLO",horas:11 },
  { id:"3",userId:"u1",periodo:2026,mes:"ENERO",cliente:"PRINTPACK",solucion:"CONNECTOR",proyecto:"Servicio 3WM. Envío de archivos cuando la serie y folio tienen el carácter / marca error.",actividad:"BUG",horas:3 },
  { id:"4",userId:"u1",periodo:2026,mes:"ENERO",cliente:"TEMAS ADMIN",solucion:"NA",proyecto:"SEGUIMIENTO mensual de entregables.",actividad:"JUNTAS",horas:14 },
  { id:"5",userId:"u1",periodo:2026,mes:"ENERO",cliente:"SAINT GOBAIN",solucion:"CONNECTOR",proyecto:"IMPLEMENTACIÓN (integraciones entre versiones de código, ramas, ajustes solicitados).",actividad:"IMPLEMENTACIÓN",horas:56 },
  { id:"6",userId:"u1",periodo:2026,mes:"FEBRERO",cliente:"PRINTPACK",solucion:"CONNECTOR",proyecto:"PL6 - Servicio OC. Ajustes a lógica de cancelación. Layout movimiento tipo 5.",actividad:"DESARROLLO",horas:12 },
  { id:"7",userId:"u1",periodo:2026,mes:"FEBRERO",cliente:"TEMAS ADMIN",solucion:"NA",proyecto:"SEGUIMIENTO mensual.",actividad:"JUNTAS",horas:11 },
  { id:"8",userId:"u1",periodo:2026,mes:"FEBRERO",cliente:"DISAGRO",solucion:"EREQ",proyecto:"Error en comparación de precios al visualizar comparativo de cotización.",actividad:"BUG",horas:6 },
  { id:"9",userId:"u1",periodo:2026,mes:"MARZO",cliente:"VISSCHER",solucion:"EREQ",proyecto:"Requisición. Ajuste en usuario solicitante y comprador.",actividad:"DESARROLLO",horas:4 },
  { id:"10",userId:"u1",periodo:2026,mes:"ABRIL",cliente:"PRINTPACK",solucion:"CONNECTOR",proyecto:"IMPLEMENTACIÓN general versión Q1.",actividad:"IMPLEMENTACIÓN",horas:8 },
  { id:"11",userId:"u2",periodo:2026,mes:"ENERO",cliente:"BUNGE",solucion:"RFE",proyecto:"Análisis de requerimientos para módulo de compras.",actividad:"ANÁLISIS",horas:16 },
  { id:"12",userId:"u2",periodo:2026,mes:"ENERO",cliente:"COLGATE",solucion:"EREQ",proyecto:"Testing de flujo de aprobación de órdenes de compra.",actividad:"TESTING",horas:10 },
  { id:"13",userId:"u2",periodo:2026,mes:"FEBRERO",cliente:"BUNGE",solucion:"RFE",proyecto:"Documentación de entregables Q1 para cliente.",actividad:"DOCUMENTACIÓN CLIENTE",horas:8 },
  { id:"14",userId:"u2",periodo:2026,mes:"MARZO",cliente:"COLGATE",solucion:"EREQ",proyecto:"Mantenimiento de módulo de notificaciones.",actividad:"MANTENIMIENTO",horas:12 },
];

// ─── Birthday balloons ────────────────────────────────────────────────────────

function BirthdayBalloons() {
  const items = useMemo(() => Array.from({ length: 18 }, (_, i) => ({
    id: i,
    emoji: ["🎈","🎉","🎂","🎊","⭐","🥳"][i % 6],
    left: `${5 + (i * 5.5) % 90}%`,
    delay: `${(i * 0.3) % 3}s`,
    duration: `${3.5 + (i * 0.4) % 2}s`,
    size: `${18 + (i * 3) % 14}px`,
  })), []);

  return (
    <div className="fixed inset-0 pointer-events-none z-40 overflow-hidden">
      <style>{`
        @keyframes floatUp {
          0% { transform: translateY(110vh) rotate(0deg); opacity: 0; }
          10% { opacity: 1; }
          80% { opacity: 1; }
          100% { transform: translateY(-20vh) rotate(20deg); opacity: 0; }
        }
        @keyframes sway {
          0%,100% { margin-left: 0; }
          50% { margin-left: 18px; }
        }
      `}</style>
      {items.map(b => (
        <div key={b.id} style={{
          position:"absolute", bottom:0, left:b.left,
          fontSize:b.size, animationName:"floatUp,sway",
          animationDuration:`${b.duration},${b.duration}`,
          animationDelay:b.delay, animationTimingFunction:"ease-in-out,ease-in-out",
          animationIterationCount:"3,3",
        }}>
          {b.emoji}
        </div>
      ))}
    </div>
  );
}

// ─── Shared UI ────────────────────────────────────────────────────────────────

function Sel({ value, onChange, options, placeholder, className="" }: {
  value:string; onChange:(v:string)=>void; options:string[]; placeholder:string; className?:string;
}) {
  return (
    <div className={`relative ${className}`}>
      <select value={value} onChange={e=>onChange(e.target.value)}
        className="w-full appearance-none bg-[#1A1A22] border border-[rgba(255,255,255,0.08)] text-foreground text-sm rounded-md px-3 py-2 pr-8 focus:outline-none focus:ring-1 focus:ring-[#10B981] focus:border-[#10B981] cursor-pointer transition-colors">
        <option value="" disabled hidden>{placeholder}</option>
        {options.map(o=><option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none"/>
    </div>
  );
}

const ACT_COLORS: Record<string,string> = {
  DESARROLLO:"bg-indigo-500/15 text-indigo-300",
  BUG:"bg-red-500/15 text-red-300",
  IMPLEMENTACIÓN:"bg-emerald-500/15 text-emerald-300",
  JUNTAS:"bg-amber-500/15 text-amber-300",
  ADMINISTRATIVO:"bg-slate-500/15 text-slate-300",
  TESTING:"bg-purple-500/15 text-purple-300",
  ANÁLISIS:"bg-cyan-500/15 text-cyan-300",
  MANTENIMIENTO:"bg-orange-500/15 text-orange-300",
  SEGUIMIENTO:"bg-blue-500/15 text-blue-300",
  CAPACITACIONES:"bg-pink-500/15 text-pink-300",
};

function Badge({label}:{label:string}) {
  const cls=ACT_COLORS[label]??"bg-zinc-500/15 text-zinc-300";
  return <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium font-mono ${cls}`}>{label}</span>;
}

function Av({u,size="md"}:{u:UserProfile;size?:"sm"|"md"|"lg"}) {
  const sz=size==="sm"?"w-7 h-7 text-xs":size==="lg"?"w-10 h-10 text-sm":"w-8 h-8 text-xs";
  if (u.photo) return <img src={u.photo} alt={u.name} className={`${sz} rounded-full object-cover flex-shrink-0 ring-1 ring-[rgba(255,255,255,0.1)]`}/>;
  return (
    <div className={`${sz} rounded-full flex items-center justify-center font-semibold flex-shrink-0 ring-1 ring-[rgba(255,255,255,0.15)]`}
      style={{background:`${u.avatarColor}25`,color:u.avatarColor}}>
      {u.avatar}
    </div>
  );
}

function StatCard({label,value,sub,icon:Icon,accent}:{label:string;value:string|number;sub?:string;icon:React.ElementType;accent?:boolean}) {
  return (
    <div className={`rounded-lg border p-4 flex flex-col gap-2 ${accent?"bg-[#10B981]/5 border-[#10B981]/20":"bg-card border-[rgba(255,255,255,0.07)]"}`}>
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground font-medium tracking-wider uppercase">{label}</span>
        <Icon className={`w-4 h-4 ${accent?"text-[#10B981]":"text-muted-foreground"}`}/>
      </div>
      <div className={`text-2xl font-semibold font-mono ${accent?"text-[#10B981]":"text-foreground"}`}>{value}</div>
      {sub&&<div className="text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

// ─── Settings modal ───────────────────────────────────────────────────────────

function SettingsModal({user,theme,onTheme,onClose,onUpdate}:{
  user:UserProfile; theme:Theme; onTheme:(t:Theme)=>void;
  onClose:()=>void; onUpdate:(u:Partial<UserProfile>)=>void;
}) {
  const [tab,setTab]=useState<"profile"|"security"|"appearance">("profile");
  const [name,setName]=useState(user.name);
  const [lastName,setLastName]=useState(user.lastName);
  const [color,setColor]=useState(user.avatarColor);
  const [birthday,setBirthday]=useState(user.birthday);
  const [oldPw,setOldPw]=useState(""); const [newPw,setNewPw]=useState(""); const [confPw,setConfPw]=useState("");
  const [pwError,setPwError]=useState("");
  const fileRef=useRef<HTMLInputElement>(null);

  const handlePhoto=(e:React.ChangeEvent<HTMLInputElement>)=>{
    const f=e.target.files?.[0]; if(!f) return;
    const r=new FileReader();
    r.onload=ev=>onUpdate({photo:ev.target?.result as string});
    r.readAsDataURL(f);
  };

  const saveProfile=()=>{
    onUpdate({name,lastName,avatarColor:color,birthday,avatar:`${name[0]??''}${lastName[0]??''}`.toUpperCase()});
    toast.success("Perfil actualizado");
  };

  const savePassword=()=>{
    setPwError("");
    if(oldPw!==user.password){setPwError("Contraseña actual incorrecta.");return;}
    if(newPw.length<6){setPwError("La nueva contraseña debe tener al menos 6 caracteres.");return;}
    if(newPw!==confPw){setPwError("Las contraseñas no coinciden.");return;}
    onUpdate({password:newPw});
    setOldPw(""); setNewPw(""); setConfPw("");
    toast.success("Contraseña actualizada");
  };

  const TABS=[
    {id:"profile",label:"Perfil",icon:User},
    {id:"appearance",label:"Apariencia",icon:Sun},
    {id:"security",label:"Seguridad",icon:Lock},
  ] as const;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-[#131318] border border-[rgba(255,255,255,0.08)] rounded-xl w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[rgba(255,255,255,0.07)]">
          <div className="flex items-center gap-2"><Settings className="w-4 h-4 text-[#10B981]"/><span className="font-semibold text-sm">Configuración de cuenta</span></div>
          <button onClick={onClose} className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-[rgba(255,255,255,0.06)] transition-colors"><X className="w-4 h-4"/></button>
        </div>
        <div className="flex border-b border-[rgba(255,255,255,0.07)]">
          {TABS.map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-colors border-b-2 -mb-px ${tab===t.id?"text-[#10B981] border-[#10B981]":"text-muted-foreground border-transparent hover:text-foreground"}`}>
              <t.icon className="w-3.5 h-3.5"/>{t.label}
            </button>
          ))}
        </div>
        <div className="p-5">
          {tab==="profile"&&(
            <div className="flex flex-col gap-4">
              {/* Avatar */}
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Av u={{...user,avatarColor:color}} size="lg"/>
                  <button onClick={()=>fileRef.current?.click()} className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#10B981] flex items-center justify-center hover:bg-[#0ea070] transition-colors">
                    <Camera className="w-3 h-3 text-[#020D09]"/>
                  </button>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto}/>
                </div>
                <div>
                  <div className="text-sm font-medium">{user.name} {user.lastName}</div>
                  <div className="text-xs text-muted-foreground">{user.email}</div>
                  <div className="text-xs text-muted-foreground font-mono mt-0.5">{user.role==="admin"?"Administrador":"Colaborador"}</div>
                </div>
              </div>
              {/* Color picker */}
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block">Color de avatar</label>
                <div className="flex gap-2 flex-wrap">
                  {AVATAR_COLORS.map(c=>(
                    <button key={c} onClick={()=>setColor(c)}
                      className={`w-6 h-6 rounded-full transition-transform hover:scale-110 ${color===c?"ring-2 ring-white ring-offset-1 ring-offset-[#131318] scale-110":""}`}
                      style={{background:c}}/>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1.5 block">Nombre</label>
                  <input value={name} onChange={e=>setName(e.target.value)} className="w-full bg-[#1A1A22] border border-[rgba(255,255,255,0.08)] text-foreground text-sm rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#10B981]"/>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1.5 block">Apellido</label>
                  <input value={lastName} onChange={e=>setLastName(e.target.value)} className="w-full bg-[#1A1A22] border border-[rgba(255,255,255,0.08)] text-foreground text-sm rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#10B981]"/>
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block">Fecha de cumpleaños</label>
                <input type="date" value={birthday?`2000-${birthday}`:""}
                  onChange={e=>{const p=e.target.value.split("-");if(p.length>=3)setBirthday(`${p[1]}-${p[2]}`);}}
                  className="w-full bg-[#1A1A22] border border-[rgba(255,255,255,0.08)] text-foreground text-sm rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#10B981]"/>
              </div>
              <button onClick={saveProfile} className="w-full bg-[#10B981] text-[#020D09] text-sm font-semibold py-2 rounded-md hover:bg-[#0ea070] transition-colors">Guardar cambios</button>
            </div>
          )}
          {tab==="appearance"&&(
            <div className="flex flex-col gap-4">
              <div className="text-xs text-muted-foreground mb-1">Selecciona el tema de la aplicación</div>
              <div className="grid grid-cols-2 gap-3">
                {([["dark","Oscuro",Moon],["light","Claro",Sun]] as const).map(([t,label,Icon])=>(
                  <button key={t} onClick={()=>onTheme(t)}
                    className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-colors ${theme===t?"border-[#10B981] bg-[rgba(16,185,129,0.08)]":"border-[rgba(255,255,255,0.07)] hover:border-[rgba(255,255,255,0.15)]"}`}>
                    <Icon className={`w-5 h-5 ${theme===t?"text-[#10B981]":"text-muted-foreground"}`}/>
                    <span className={`text-sm font-medium ${theme===t?"text-[#10B981]":"text-muted-foreground"}`}>{label}</span>
                    {theme===t&&<CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]"/>}
                  </button>
                ))}
              </div>
            </div>
          )}
          {tab==="security"&&(
            <div className="flex flex-col gap-3">
              <div className="text-xs text-muted-foreground">Cambia tu contraseña de acceso</div>
              {[["Contraseña actual",oldPw,setOldPw],["Nueva contraseña",newPw,setNewPw],["Confirmar contraseña",confPw,setConfPw]].map(([label,val,set])=>(
                <div key={String(label)}>
                  <label className="text-xs text-muted-foreground mb-1.5 block">{String(label)}</label>
                  <input type="password" value={String(val)} onChange={e=>(set as any)(e.target.value)}
                    className="w-full bg-[#1A1A22] border border-[rgba(255,255,255,0.08)] text-foreground text-sm rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#10B981]"/>
                </div>
              ))}
              {pwError&&(
                <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-md px-3 py-2">
                  <AlertCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0"/><span className="text-xs text-red-300">{pwError}</span>
                </div>
              )}
              <button onClick={savePassword} className="w-full bg-[#10B981] text-[#020D09] text-sm font-semibold py-2 rounded-md hover:bg-[#0ea070] transition-colors">Actualizar contraseña</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Greeting modal ───────────────────────────────────────────────────────────

function GreetingModal({from,to,onClose,onSend}:{from:UserProfile;to:UserProfile;onClose:()=>void;onSend:(msg:string)=>void}) {
  const [msg,setMsg]=useState(`¡Hola ${to.name}! Muchas felicidades en tu día, que tengas un excelente cumpleaños lleno de éxitos. 🎉`);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-[#131318] border border-[rgba(255,255,255,0.08)] rounded-xl w-full max-w-sm shadow-2xl">
        <div className="px-5 py-4 text-center border-b border-[rgba(255,255,255,0.07)]">
          <div className="text-2xl mb-1">🎂</div>
          <div className="font-semibold text-sm">Felicitar a {to.name} {to.lastName}</div>
          <div className="text-xs text-muted-foreground">Tu mensaje aparecerá en su dashboard</div>
        </div>
        <div className="p-5 flex flex-col gap-3">
          <textarea value={msg} onChange={e=>setMsg(e.target.value)} rows={4}
            className="w-full bg-[#1A1A22] border border-[rgba(255,255,255,0.08)] text-foreground text-sm rounded-md px-3 py-2 resize-none focus:outline-none focus:ring-1 focus:ring-[#10B981] placeholder:text-muted-foreground"/>
          <div className="flex gap-2">
            <button onClick={onClose} className="flex-1 py-2 rounded-md text-sm text-muted-foreground border border-[rgba(255,255,255,0.08)] hover:text-foreground transition-colors">Cancelar</button>
            <button onClick={()=>{onSend(msg);onClose();}} className="flex-1 flex items-center justify-center gap-2 bg-[#10B981] text-[#020D09] text-sm font-semibold py-2 rounded-md hover:bg-[#0ea070] transition-colors">
              <Send className="w-4 h-4"/>Enviar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

function DashboardView({user,allUsers,actividades,periodo,greetings,onSendGreeting}:{
  user:UserProfile;allUsers:UserProfile[];actividades:Actividad[];periodo:number;
  greetings:Greeting[];onSendGreeting:(toId:string,msg:string)=>void;
}) {
  const [greetTarget,setGreetTarget]=useState<UserProfile|null>(null);
  const myData=actividades.filter(a=>a.userId===user.id&&a.periodo===periodo);
  const totalHoras=myData.reduce((s,a)=>s+a.horas,0);
  const thisMonth=MESES[TODAY.getMonth()];
  const monthHoras=myData.filter(a=>a.mes===thisMonth).reduce((s,a)=>s+a.horas,0);
  const recent=myData.slice(-5).reverse();

  const birthdays=allUsers.filter(u=>u.birthday===TODAY_MMDD&&u.id!==user.id);
  const myBirthday=user.birthday===TODAY_MMDD;
  const myGreetings=greetings.filter(g=>g.toId===user.id);

  const todayLabel=TODAY.toLocaleDateString("es-MX",{weekday:"long",day:"numeric",month:"long",year:"numeric"});

  return (
    <div className="flex flex-col gap-5">
      {/* Birthday banner for ME */}
      {myBirthday&&(
        <div className="relative overflow-hidden rounded-xl border border-[rgba(255,213,0,0.3)] bg-gradient-to-r from-[rgba(245,158,11,0.12)] to-[rgba(236,72,153,0.10)] p-5">
          <div className="relative z-10 flex items-center gap-4">
            <div className="text-4xl">🎂</div>
            <div>
              <div className="text-lg font-bold text-amber-300">¡Feliz cumpleaños, {user.name}! 🎉</div>
              <div className="text-sm text-amber-200/70">El equipo te desea un día increíble. ¡Que sea un gran año!</div>
            </div>
          </div>
          <div className="absolute right-4 top-2 text-4xl opacity-20 select-none">🎈🎊🥳</div>
        </div>
      )}

      {/* Birthday greetings received */}
      {myBirthday&&myGreetings.length>0&&(
        <div className="rounded-xl border border-[rgba(255,255,255,0.07)] bg-card p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold"><Gift className="w-4 h-4 text-pink-400"/>Felicitaciones recibidas</div>
          {myGreetings.map(g=>{
            const sender=allUsers.find(u=>u.id===g.fromId);
            return sender?(
              <div key={g.id} className="flex items-start gap-3 p-3 rounded-lg bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)]">
                <Av u={sender} size="sm"/>
                <div>
                  <div className="text-xs font-semibold text-foreground">{sender.name} {sender.lastName} <span className="font-normal text-muted-foreground">te felicitó</span></div>
                  <div className="text-xs text-muted-foreground mt-0.5 italic">"{g.message}"</div>
                </div>
              </div>
            ):null;
          })}
        </div>
      )}

      {/* Birthdays of colleagues */}
      {birthdays.length>0&&(
        <div className="rounded-xl border border-[rgba(16,185,129,0.2)] bg-[rgba(16,185,129,0.05)] p-4">
          <div className="flex items-center gap-2 mb-3">
            <Cake className="w-4 h-4 text-[#10B981]"/>
            <span className="text-sm font-semibold text-[#10B981]">Hoy tenemos cumpleañero{birthdays.length>1?"s":""} 🎉</span>
          </div>
          {birthdays.map(b=>(
            <div key={b.id} className="flex items-center gap-3 mb-2 last:mb-0">
              <Av u={b} size="md"/>
              <div className="flex-1">
                <div className="text-sm font-medium">Hoy es cumpleaños de <span className="text-[#10B981]">{b.name} {b.lastName}</span></div>
                <div className="text-xs text-muted-foreground">¡Aprovecha para enviarle un mensaje!</div>
              </div>
              {user.permissions.canSendGreetings&&(
                <button onClick={()=>setGreetTarget(b)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#10B981] text-[#020D09] text-xs font-semibold rounded-md hover:bg-[#0ea070] transition-colors">
                  <PartyPopper className="w-3.5 h-3.5"/>Felicitar
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Welcome + date */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">Hola, {user.name} 👋</h2>
          <p className="text-sm text-muted-foreground capitalize">{todayLabel}</p>
        </div>
        <span className="font-mono text-xs text-muted-foreground bg-card border border-[rgba(255,255,255,0.07)] px-3 py-1.5 rounded-full">HRS X PROY {periodo}</span>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Mis horas totales" value={totalHoras} sub={`Período ${periodo}`} icon={Clock} accent/>
        <StatCard label={`Horas en ${thisMonth}`} value={monthHoras} sub="este mes" icon={Calendar}/>
        <StatCard label="Actividades" value={myData.length} sub="registros totales" icon={CheckCircle2}/>
        <StatCard label="Clientes" value={new Set(myData.map(a=>a.cliente)).size} sub="atendidos" icon={Users}/>
      </div>

      {/* Recent activity */}
      <div className="rounded-lg border border-[rgba(255,255,255,0.07)] bg-card overflow-hidden">
        <div className="px-5 py-3 border-b border-[rgba(255,255,255,0.07)] flex items-center justify-between">
          <span className="text-sm font-semibold">Actividad reciente</span>
          <span className="text-xs text-muted-foreground font-mono">{thisMonth} {periodo}</span>
        </div>
        {recent.length===0
          ? <div className="text-center py-8 text-muted-foreground text-sm">Sin actividades registradas</div>
          : <div className="divide-y divide-[rgba(255,255,255,0.04)]">
              {recent.map(a=>(
                <div key={a.id} className="flex items-center gap-3 px-5 py-3 hover:bg-[rgba(255,255,255,0.02)] transition-colors">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#10B981] flex-shrink-0"/>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-foreground truncate">{a.proyecto}</div>
                    <div className="text-xs text-muted-foreground">{a.cliente} · {a.mes}</div>
                  </div>
                  <Badge label={a.actividad}/>
                  <span className="font-mono text-sm font-semibold text-foreground">{a.horas}h</span>
                </div>
              ))}
            </div>
        }
      </div>

      {/* Team birthdays coming */}
      <div className="rounded-lg border border-[rgba(255,255,255,0.07)] bg-card p-4">
        <div className="flex items-center gap-2 mb-3"><Star className="w-4 h-4 text-amber-400"/><span className="text-sm font-semibold">Próximos cumpleaños del equipo</span></div>
        <div className="flex flex-col gap-2">
          {allUsers.filter(u=>u.id!==user.id).map(u=>{
            const [m,d]=u.birthday.split("-");
            const label=new Date(2000,Number(m)-1,Number(d)).toLocaleDateString("es-MX",{day:"numeric",month:"long"});
            const isToday=u.birthday===TODAY_MMDD;
            return (
              <div key={u.id} className="flex items-center gap-3">
                <Av u={u} size="sm"/>
                <div className="flex-1"><span className="text-xs text-foreground">{u.name} {u.lastName}</span></div>
                <span className={`text-xs font-mono ${isToday?"text-amber-400 font-semibold":"text-muted-foreground"}`}>{isToday?"🎂 Hoy":label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {greetTarget&&<GreetingModal from={user} to={greetTarget} onClose={()=>setGreetTarget(null)} onSend={(msg)=>onSendGreeting(greetTarget.id,msg)}/>}
    </div>
  );
}

// ─── Captura ──────────────────────────────────────────────────────────────────

function CapturaView({actividades,periodo,userId,clientes,soluciones,actividadesCat,onAdd,onDelete,onEdit}:{
  actividades:Actividad[];periodo:number;userId:string;
  clientes:string[];soluciones:string[];actividadesCat:string[];
  onAdd:(a:Omit<Actividad,"id"|"periodo"|"userId">)=>void;
  onDelete:(id:string)=>void;
  onEdit:(id:string,a:Omit<Actividad,"id"|"periodo"|"userId">)=>void;
}) {
  const empty={mes:"",cliente:"",solucion:"",proyecto:"",actividad:"",horas:""as string|number};
  const [form,setForm]=useState(empty);
  const [filter,setFilter]=useState("");
  const [editingId,setEditingId]=useState<string|null>(null);
  const [editForm,setEditForm]=useState(empty);

  const myData=actividades.filter(a=>a.userId===userId&&a.periodo===periodo);
  const visible=filter?myData.filter(a=>a.mes===filter):myData;
  const totalHoras=myData.reduce((s,a)=>s+a.horas,0);

  const set=(k:string,v:string)=>setForm(f=>({...f,[k]:v}));
  const setE=(k:string,v:string)=>setEditForm(f=>({...f,[k]:v}));

  const submit=()=>{
    const hrs=Number(form.horas);
    if(!form.mes||!form.cliente||!form.solucion||!form.proyecto||!form.actividad||hrs<=0)return;
    onAdd({mes:String(form.mes),cliente:String(form.cliente),solucion:String(form.solucion),proyecto:String(form.proyecto).trim(),actividad:String(form.actividad),horas:hrs});
    setForm(empty);
  };

  const startEdit=(a:Actividad)=>{setEditingId(a.id);setEditForm({mes:a.mes,cliente:a.cliente,solucion:a.solucion,proyecto:a.proyecto,actividad:a.actividad,horas:a.horas});};
  const saveEdit=(id:string)=>{
    const hrs=Number(editForm.horas);
    if(!editForm.mes||!editForm.cliente||!editForm.solucion||!editForm.proyecto||!editForm.actividad||hrs<=0)return;
    onEdit(id,{mes:String(editForm.mes),cliente:String(editForm.cliente),solucion:String(editForm.solucion),proyecto:String(editForm.proyecto),actividad:String(editForm.actividad),horas:hrs});
    setEditingId(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-lg border border-[rgba(255,255,255,0.07)] bg-card p-5">
        <div className="flex items-center gap-2 mb-4"><Plus className="w-4 h-4 text-[#10B981]"/><h2 className="text-sm font-semibold">Nueva actividad</h2><span className="ml-auto font-mono text-xs text-muted-foreground">PERÍODO {periodo}</span></div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <Sel value={String(form.mes)} onChange={v=>set("mes",v)} options={MESES} placeholder="Mes"/>
          <Sel value={String(form.cliente)} onChange={v=>set("cliente",v)} options={clientes} placeholder="Cliente"/>
          <Sel value={String(form.solucion)} onChange={v=>set("solucion",v)} options={soluciones} placeholder="Solución"/>
          <div className="lg:col-span-2">
            <input type="text" value={String(form.proyecto)} onChange={e=>set("proyecto",e.target.value)} onKeyDown={e=>e.key==="Enter"&&submit()} placeholder="Descripción del proyecto / actividad..."
              className="w-full bg-[#1A1A22] border border-[rgba(255,255,255,0.08)] text-foreground text-sm rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#10B981] placeholder:text-muted-foreground transition-colors"/>
          </div>
          <Sel value={String(form.actividad)} onChange={v=>set("actividad",v)} options={actividadesCat} placeholder="Tipo actividad"/>
          <input type="number" value={form.horas} onChange={e=>set("horas",e.target.value)} placeholder="Hrs" min={0}
            className="w-full bg-[#1A1A22] border border-[rgba(255,255,255,0.08)] text-foreground text-sm rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#10B981] placeholder:text-muted-foreground font-mono transition-colors"/>
        </div>
        <div className="mt-3 flex justify-end">
          <button onClick={submit} className="flex items-center gap-2 bg-[#10B981] text-[#020D09] text-sm font-semibold px-4 py-2 rounded-md hover:bg-[#0ea070] transition-colors"><Plus className="w-4 h-4"/>Registrar</button>
        </div>
      </div>

      <div className="rounded-lg border border-[rgba(255,255,255,0.07)] bg-card overflow-hidden flex flex-col">
        <div className="flex items-center gap-3 px-5 py-3 border-b border-[rgba(255,255,255,0.07)] flex-shrink-0">
          <span className="text-sm font-semibold">Mis actividades {periodo}</span>
          <span className="font-mono text-xs text-muted-foreground ml-auto">{totalHoras} hrs totales</span>
          <div className="w-px h-4 bg-[rgba(255,255,255,0.07)]"/>
          <Sel value={filter} onChange={v=>{setFilter(v);setEditingId(null);}} options={["", ...MESES]} placeholder="Todos los meses" className="w-40"/>
        </div>
        <div className="overflow-auto max-h-[420px]">
          <table className="w-full text-sm border-separate border-spacing-0">
            <thead>
              <tr>
                {["MES","CLIENTE","SOLUCIÓN","PROYECTO","ACTIVIDAD","HRS","ACCIONES"].map(h=>(
                  <th key={h} className="sticky top-0 z-10 text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground tracking-wider uppercase whitespace-nowrap bg-[#131318] border-b border-[rgba(255,255,255,0.07)]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.length===0&&<tr><td colSpan={7} className="text-center py-10 text-muted-foreground text-sm">Sin registros para este período</td></tr>}
              {visible.map((a,i)=>{
                const isE=editingId===a.id;
                return (
                  <tr key={a.id} className={`border-b border-[rgba(255,255,255,0.04)] transition-colors ${isE?"bg-[rgba(16,185,129,0.04)]":i%2===0?"hover:bg-[rgba(255,255,255,0.02)]":"bg-[rgba(255,255,255,0.01)] hover:bg-[rgba(255,255,255,0.02)]"}`}>
                    {isE?(
                      <>
                        <td className="px-2 py-1.5"><Sel value={String(editForm.mes)} onChange={v=>setE("mes",v)} options={MESES} placeholder="Mes" className="w-28"/></td>
                        <td className="px-2 py-1.5"><Sel value={String(editForm.cliente)} onChange={v=>setE("cliente",v)} options={clientes} placeholder="Cliente" className="w-36"/></td>
                        <td className="px-2 py-1.5"><Sel value={String(editForm.solucion)} onChange={v=>setE("solucion",v)} options={soluciones} placeholder="Solución" className="w-32"/></td>
                        <td className="px-2 py-1.5"><input type="text" value={String(editForm.proyecto)} onChange={e=>setE("proyecto",e.target.value)} className="w-full bg-[#1A1A22] border border-[rgba(16,185,129,0.4)] text-foreground text-xs rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#10B981]"/></td>
                        <td className="px-2 py-1.5"><Sel value={String(editForm.actividad)} onChange={v=>setE("actividad",v)} options={actividadesCat} placeholder="Actividad" className="w-36"/></td>
                        <td className="px-2 py-1.5"><input type="number" value={editForm.horas} onChange={e=>setE("horas",e.target.value)} min={0} className="w-16 bg-[#1A1A22] border border-[rgba(16,185,129,0.4)] text-foreground text-xs rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#10B981] font-mono text-right"/></td>
                        <td className="px-3 py-1.5 whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            <button onClick={()=>saveEdit(a.id)} className="flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-[#10B981] text-[#020D09] hover:bg-[#0ea070] transition-colors"><CheckCircle2 className="w-3.5 h-3.5"/>Guardar</button>
                            <button onClick={()=>setEditingId(null)} className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-[rgba(255,255,255,0.06)] transition-colors"><X className="w-3.5 h-3.5"/></button>
                          </div>
                        </td>
                      </>
                    ):(
                      <>
                        <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground whitespace-nowrap">{a.mes}</td>
                        <td className="px-4 py-2.5 text-sm text-foreground font-medium whitespace-nowrap">{a.cliente}</td>
                        <td className="px-4 py-2.5 text-xs text-muted-foreground whitespace-nowrap">{a.solucion}</td>
                        <td className="px-4 py-2.5 text-xs text-foreground max-w-xs"><span className="line-clamp-2 leading-relaxed">{a.proyecto}</span></td>
                        <td className="px-4 py-2.5 whitespace-nowrap"><Badge label={a.actividad}/></td>
                        <td className="px-4 py-2.5 font-mono text-sm text-foreground font-medium whitespace-nowrap text-right">{a.horas}</td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            <button onClick={()=>startEdit(a)} className="p-1 rounded text-muted-foreground hover:text-[#10B981] hover:bg-[rgba(16,185,129,0.1)] transition-colors" title="Editar"><Edit3 className="w-3.5 h-3.5"/></button>
                            <button onClick={()=>onDelete(a.id)} className="p-1 rounded text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors" title="Eliminar"><Trash2 className="w-3.5 h-3.5"/></button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Reportes ─────────────────────────────────────────────────────────────────

function ReportesView({actividades,periodo,currentUser,allUsers}:{
  actividades:Actividad[];periodo:number;currentUser:UserProfile;allUsers:UserProfile[];
}) {
  const isAdmin=currentUser.role==="admin";
  const [selUser,setSelUser]=useState("all");

  const data=useMemo(()=>{
    let base=actividades.filter(a=>a.periodo===periodo);
    if(isAdmin&&selUser!=="all") base=base.filter(a=>a.userId===selUser);
    if(!isAdmin) base=base.filter(a=>a.userId===currentUser.id);
    return base;
  },[actividades,periodo,selUser,isAdmin,currentUser.id]);

  const totalHoras=data.reduce((s,a)=>s+a.horas,0);
  const porMes=MESES.map(mes=>({mes:mes.slice(0,3),horas:data.filter(a=>a.mes===mes).reduce((s,a)=>s+a.horas,0)})).filter(m=>m.horas>0);
  const porCliente=Object.entries(data.reduce((acc,a)=>({...acc,[a.cliente]:(acc[a.cliente]??0)+a.horas}),{} as Record<string,number>)).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([name,horas])=>({name,horas}));
  const porActividad=Object.entries(data.reduce((acc,a)=>({...acc,[a.actividad]:(acc[a.actividad]??0)+a.horas}),{} as Record<string,number>)).sort((a,b)=>b[1]-a[1]);
  const PIE=["#10B981","#6366F1","#F59E0B","#EC4899","#3B82F6","#EF4444","#8B5CF6","#14B8A6"];

  const displayUser=isAdmin&&selUser!=="all"?allUsers.find(u=>u.id===selUser):isAdmin?null:currentUser;
  const fileName=displayUser?`HRS X PROY ${periodo} - ${displayUser.name} ${displayUser.lastName}`:`HRS X PROY ${periodo} - TODOS`;

  const TT=({active,payload,label}:any)=>{
    if(!active||!payload?.length)return null;
    return <div className="bg-[#1A1A22] border border-[rgba(255,255,255,0.1)] rounded-lg px-3 py-2 text-xs shadow-xl"><div className="text-muted-foreground mb-1">{label||payload[0]?.name}</div><div className="text-foreground font-mono font-semibold">{payload[0]?.value} hrs</div></div>;
  };

  const exportExcel=()=>{
    const rows=data.map(a=>({MES:a.mes,CLIENTE:a.cliente,"SOLUCIÓN":a.solucion,PROYECTO:a.proyecto,ACTIVIDAD:a.actividad,HORAS:a.horas}));
    const ws=XLSX.utils.json_to_sheet(rows);
    ws["!cols"]=[{wch:12},{wch:20},{wch:14},{wch:60},{wch:18},{wch:8}];
    const wb=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,ws,"Registro");
    XLSX.writeFile(wb,`${fileName}.xlsx`);
    toast.success("Exportado a Excel correctamente");
  };

  const exportPDF=()=>{
    const doc=new jsPDF({orientation:"landscape"});
    doc.setFontSize(14);
    doc.setTextColor(16,185,129);
    doc.text("HRS X PROY — B2B Negocios",14,14);
    doc.setFontSize(9);
    doc.setTextColor(120,120,140);
    doc.text(fileName,14,21);
    doc.text(`Total: ${totalHoras} horas | Registros: ${data.length}`,14,27);
    autoTable(doc,{
      startY:32,
      head:[["MES","CLIENTE","SOLUCIÓN","PROYECTO","ACTIVIDAD","HRS"]],
      body:data.map(a=>[a.mes,a.cliente,a.solucion,a.proyecto.slice(0,80),a.actividad,String(a.horas)]),
      styles:{fontSize:8,cellPadding:3},
      headStyles:{fillColor:[13,13,18],textColor:[16,185,129],fontStyle:"bold"},
      alternateRowStyles:{fillColor:[20,20,28]},
      bodyStyles:{fillColor:[16,16,22],textColor:[220,220,232]},
      columnStyles:{5:{halign:"right"},3:{cellWidth:80}},
    });
    doc.save(`${fileName}.pdf`);
    toast.success("Exportado a PDF correctamente");
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[rgba(255,255,255,0.07)] bg-card px-5 py-3">
        {isAdmin&&(
          <>
            <Shield className="w-4 h-4 text-indigo-400 flex-shrink-0"/>
            <div className="flex gap-1.5 flex-wrap flex-1">
              <button onClick={()=>setSelUser("all")} className={`text-xs px-3 py-1.5 rounded-md font-medium transition-colors ${selUser==="all"?"bg-[#10B981] text-[#020D09]":"bg-[rgba(255,255,255,0.05)] text-muted-foreground hover:text-foreground"}`}>Todos</button>
              {allUsers.filter(u=>u.role==="user").map(u=>(
                <button key={u.id} onClick={()=>setSelUser(u.id)} className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md font-medium transition-colors ${selUser===u.id?"bg-[#10B981] text-[#020D09]":"bg-[rgba(255,255,255,0.05)] text-muted-foreground hover:text-foreground"}`}>
                  <Av u={u} size="sm"/>{u.name} {u.lastName}
                </button>
              ))}
            </div>
            <div className="w-px h-4 bg-[rgba(255,255,255,0.07)]"/>
          </>
        )}
        <span className="font-mono text-xs text-muted-foreground truncate max-w-xs">{fileName}</span>
        <div className="ml-auto flex gap-2">
          {currentUser.permissions.canExport&&(
            <>
              <button onClick={exportExcel}
                className="flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-semibold bg-[#1D6B3B] hover:bg-[#1a5f34] text-[#6EE7A0] border border-[rgba(110,231,160,0.2)] transition-colors">
                <FileSpreadsheet className="w-4 h-4"/>Excel
              </button>
              <button onClick={exportPDF}
                className="flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-semibold bg-[#6B1D1D] hover:bg-[#5f1a1a] text-[#FCA5A5] border border-[rgba(252,165,165,0.2)] transition-colors">
                <Download className="w-4 h-4"/>PDF
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Total horas" value={totalHoras} sub={`Período ${periodo}`} icon={Clock} accent/>
        <StatCard label="Registros" value={data.length} sub="actividades" icon={CheckCircle2}/>
        <StatCard label="Clientes" value={new Set(data.map(a=>a.cliente)).size} sub="con actividades" icon={Users}/>
        <StatCard label="Meses activos" value={new Set(data.map(a=>a.mes)).size} sub={`de ${periodo}`} icon={Calendar}/>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-lg border border-[rgba(255,255,255,0.07)] bg-card p-5">
          <h3 className="text-sm font-semibold mb-4">Horas por mes</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={porMes} barSize={20}>
              <XAxis dataKey="mes" tick={{fill:"#6B6B82",fontSize:11}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fill:"#6B6B82",fontSize:11}} axisLine={false} tickLine={false} width={30}/>
              <Tooltip content={<TT/>} cursor={{fill:"rgba(255,255,255,0.03)"}}/>
              <Bar dataKey="horas" fill="#10B981" radius={[3,3,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="rounded-lg border border-[rgba(255,255,255,0.07)] bg-card p-5">
          <h3 className="text-sm font-semibold mb-4">Por tipo de actividad</h3>
          {porActividad.length===0
            ?<div className="flex items-center justify-center h-[200px] text-muted-foreground text-sm">Sin datos</div>
            :<ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={porActividad} dataKey="horas" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
                  {porActividad.map((_,i)=><Cell key={i} fill={PIE[i%PIE.length]}/>)}
                </Pie>
                <Tooltip content={<TT/>}/>
                <Legend iconType="circle" iconSize={8} wrapperStyle={{fontSize:"11px",color:"#6B6B82"}}/>
              </PieChart>
            </ResponsiveContainer>
          }
        </div>
      </div>

      <div className="rounded-lg border border-[rgba(255,255,255,0.07)] bg-card p-5">
        <h3 className="text-sm font-semibold mb-4">Horas por cliente — Top 8</h3>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={porCliente} layout="vertical" barSize={14}>
            <XAxis type="number" tick={{fill:"#6B6B82",fontSize:11}} axisLine={false} tickLine={false}/>
            <YAxis type="category" dataKey="name" tick={{fill:"#A8A8BC",fontSize:11}} axisLine={false} tickLine={false} width={110}/>
            <Tooltip content={<TT/>} cursor={{fill:"rgba(255,255,255,0.03)"}}/>
            <Bar dataKey="horas" fill="#6366F1" radius={[0,3,3,0]}/>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// ─── Catálogos ────────────────────────────────────────────────────────────────

function CatalogosView({clientes,soluciones,actividadesCat,allUsers,onAddCliente,onAddSolucion,onAddActividad,onDeleteCliente,onDeleteSolucion,onDeleteActividad,onUpdateUser}:{
  clientes:string[];soluciones:string[];actividadesCat:string[];allUsers:UserProfile[];
  onAddCliente:(v:string)=>void;onAddSolucion:(v:string)=>void;onAddActividad:(v:string)=>void;
  onDeleteCliente:(v:string)=>void;onDeleteSolucion:(v:string)=>void;onDeleteActividad:(v:string)=>void;
  onUpdateUser:(id:string,p:Partial<UserProfile>)=>void;
}) {
  const [tab,setTab]=useState<"clientes"|"soluciones"|"actividades"|"usuarios">("clientes");
  const [input,setInput]=useState("");
  const [editUser,setEditUser]=useState<UserProfile|null>(null);

  const CAT_TABS=[
    {key:"clientes" as const,label:"Clientes",icon:Users,data:clientes,onAdd:onAddCliente,onDelete:onDeleteCliente},
    {key:"soluciones" as const,label:"Soluciones",icon:Layers,data:soluciones,onAdd:onAddSolucion,onDelete:onDeleteSolucion},
    {key:"actividades" as const,label:"Actividades",icon:Activity,data:actividadesCat,onAdd:onAddActividad,onDelete:onDeleteActividad},
  ];
  const catCurrent=CAT_TABS.find(t=>t.key===tab);

  const handleAdd=()=>{
    const val=input.trim().toUpperCase();
    if(!val||catCurrent?.data.includes(val))return;
    catCurrent?.onAdd(val);setInput("");
  };

  const ALL_TABS=[...CAT_TABS,{key:"usuarios" as const,label:"Usuarios",icon:Shield,data:[],onAdd:()=>{},onDelete:()=>{}}];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 rounded-lg border border-indigo-500/20 bg-indigo-500/5 px-4 py-3">
        <Shield className="w-4 h-4 text-indigo-400"/>
        <span className="text-sm text-indigo-300 font-medium">Gestión de catálogos — solo administradores</span>
      </div>
      <div className="rounded-lg border border-[rgba(255,255,255,0.07)] bg-card overflow-hidden">
        <div className="flex border-b border-[rgba(255,255,255,0.07)] overflow-x-auto">
          {ALL_TABS.map(t=>(
            <button key={t.key} onClick={()=>{setTab(t.key);setInput("");}}
              className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium transition-colors border-b-2 -mb-px whitespace-nowrap ${tab===t.key?"text-[#10B981] border-[#10B981]":"text-muted-foreground border-transparent hover:text-foreground"}`}>
              <t.icon className="w-4 h-4"/>
              {t.label}
              {t.key!=="usuarios"&&<span className="font-mono text-xs bg-[rgba(255,255,255,0.06)] rounded px-1.5 py-0.5">{t.data.length}</span>}
              {t.key==="usuarios"&&<span className="font-mono text-xs bg-[rgba(255,255,255,0.06)] rounded px-1.5 py-0.5">{allUsers.length}</span>}
            </button>
          ))}
        </div>

        {tab==="usuarios"?(
          <div className="p-4 flex flex-col gap-3">
            <div className="text-xs text-muted-foreground mb-1">Administra permisos, cumpleaños y configuración de cada colaborador</div>
            {allUsers.map(u=>(
              <div key={u.id} className="flex items-center gap-3 p-3 rounded-lg border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.02)] hover:bg-[rgba(255,255,255,0.03)] transition-colors">
                <Av u={u} size="md"/>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{u.name} {u.lastName}</div>
                  <div className="text-xs text-muted-foreground font-mono">{u.email}</div>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${u.role==="admin"?"bg-indigo-500/15 text-indigo-300":"bg-emerald-500/10 text-emerald-400"}`}>{u.role==="admin"?"Admin":"Colaborador"}</span>
                    {!u.active&&<span className="text-xs px-1.5 py-0.5 rounded font-medium bg-red-500/15 text-red-300">Inactivo</span>}
                    {u.permissions.canExport&&<span className="text-xs px-1.5 py-0.5 rounded bg-[rgba(255,255,255,0.06)] text-muted-foreground">Exportar</span>}
                    {u.permissions.canViewReports&&<span className="text-xs px-1.5 py-0.5 rounded bg-[rgba(255,255,255,0.06)] text-muted-foreground">Reportes</span>}
                    {u.birthday&&<span className="text-xs px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400">🎂 {u.birthday}</span>}
                  </div>
                </div>
                <button onClick={()=>setEditUser({...u})} className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md bg-[rgba(255,255,255,0.05)] text-muted-foreground hover:text-foreground hover:bg-[rgba(255,255,255,0.08)] transition-colors border border-[rgba(255,255,255,0.07)]">
                  <Edit3 className="w-3.5 h-3.5"/>Configurar
                </button>
              </div>
            ))}
          </div>
        ):(
          <>
            <div className="flex gap-3 px-5 py-4 border-b border-[rgba(255,255,255,0.07)]">
              <input type="text" value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleAdd()}
                placeholder={`Agregar ${catCurrent?.label.toLowerCase()}...`}
                className="flex-1 bg-[#1A1A22] border border-[rgba(255,255,255,0.08)] text-foreground text-sm rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#10B981] focus:border-[#10B981] placeholder:text-muted-foreground transition-colors"/>
              <button onClick={handleAdd} className="flex items-center gap-2 bg-[#10B981] text-[#020D09] text-sm font-semibold px-4 py-2 rounded-md hover:bg-[#0ea070] transition-colors"><Plus className="w-4 h-4"/>Agregar</button>
            </div>
            <div className="divide-y divide-[rgba(255,255,255,0.04)] max-h-[420px] overflow-y-auto">
              {catCurrent?.data.map(item=>(
                <div key={item} className="flex items-center justify-between px-5 py-2.5 hover:bg-[rgba(255,255,255,0.02)] group transition-colors">
                  {tab==="actividades"?<Badge label={item}/>:<span className="text-sm text-foreground">{item}</span>}
                  <button onClick={()=>catCurrent.onDelete(item)} className="opacity-0 group-hover:opacity-100 p-1 rounded text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-all"><X className="w-3.5 h-3.5"/></button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* User edit modal */}
      {editUser&&(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#131318] border border-[rgba(255,255,255,0.08)] rounded-xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[rgba(255,255,255,0.07)]">
              <div className="flex items-center gap-2"><Av u={editUser} size="sm"/><span className="font-semibold text-sm">{editUser.name} {editUser.lastName}</span></div>
              <button onClick={()=>setEditUser(null)} className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-[rgba(255,255,255,0.06)] transition-colors"><X className="w-4 h-4"/></button>
            </div>
            <div className="p-5 flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs text-muted-foreground mb-1.5 block">Nombre</label><input value={editUser.name} onChange={e=>setEditUser(u=>u?{...u,name:e.target.value}:u)} className="w-full bg-[#1A1A22] border border-[rgba(255,255,255,0.08)] text-foreground text-sm rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#10B981]"/></div>
                <div><label className="text-xs text-muted-foreground mb-1.5 block">Apellido</label><input value={editUser.lastName} onChange={e=>setEditUser(u=>u?{...u,lastName:e.target.value}:u)} className="w-full bg-[#1A1A22] border border-[rgba(255,255,255,0.08)] text-foreground text-sm rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#10B981]"/></div>
              </div>
              <div><label className="text-xs text-muted-foreground mb-1.5 block">Correo electrónico</label><input value={editUser.email} onChange={e=>setEditUser(u=>u?{...u,email:e.target.value}:u)} className="w-full bg-[#1A1A22] border border-[rgba(255,255,255,0.08)] text-foreground text-sm rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#10B981]"/></div>
              <div><label className="text-xs text-muted-foreground mb-1.5 block">Cumpleaños (MM-DD)</label>
                <input type="date" value={editUser.birthday?`2000-${editUser.birthday}`:""}
                  onChange={e=>{const p=e.target.value.split("-");if(p.length>=3)setEditUser(u=>u?{...u,birthday:`${p[1]}-${p[2]}`}:u);}}
                  className="w-full bg-[#1A1A22] border border-[rgba(255,255,255,0.08)] text-foreground text-sm rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#10B981]"/>
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-2 block">Rol</label>
                <div className="flex gap-2">
                  {(["user","admin"] as Role[]).map(r=>(
                    <button key={r} onClick={()=>setEditUser(u=>u?{...u,role:r}:u)}
                      className={`flex-1 py-2 rounded-md text-xs font-medium border transition-colors ${editUser.role===r?"border-[#10B981] bg-[rgba(16,185,129,0.1)] text-[#10B981]":"border-[rgba(255,255,255,0.07)] text-muted-foreground hover:text-foreground"}`}>
                      {r==="admin"?"Administrador":"Colaborador"}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-2 block">Permisos</label>
                <div className="flex flex-col gap-2">
                  {([["canExport","Puede exportar reportes"],["canViewReports","Puede ver reportes"],["canSendGreetings","Puede enviar felicitaciones"]] as const).map(([k,label])=>(
                    <label key={k} className="flex items-center gap-3 cursor-pointer">
                      <div className="relative">
                        <input type="checkbox" checked={editUser.permissions[k]} onChange={e=>setEditUser(u=>u?{...u,permissions:{...u.permissions,[k]:e.target.checked}}:u)} className="sr-only"/>
                        <div className={`w-9 h-5 rounded-full transition-colors ${editUser.permissions[k]?"bg-[#10B981]":"bg-[rgba(255,255,255,0.1)]"}`}>
                          <div className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.75 transition-transform ${editUser.permissions[k]?"translate-x-4":"translate-x-0.5"}`} style={{top:"3px",left:"3px"}}/>
                        </div>
                      </div>
                      <span className="text-sm text-foreground">{label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="flex items-center gap-3 cursor-pointer">
                  <div className="relative">
                    <input type="checkbox" checked={editUser.active} onChange={e=>setEditUser(u=>u?{...u,active:e.target.checked}:u)} className="sr-only"/>
                    <div className={`w-9 h-5 rounded-full transition-colors ${editUser.active?"bg-[#10B981]":"bg-[rgba(255,255,255,0.1)]"}`}>
                      <div className={`w-3.5 h-3.5 rounded-full bg-white absolute transition-transform ${editUser.active?"translate-x-4":"translate-x-0.5"}`} style={{top:"3px",left:"3px"}}/>
                    </div>
                  </div>
                  <span className="text-sm text-foreground">Usuario activo</span>
                </label>
              </div>
              <div className="flex gap-2 pt-1">
                <button onClick={()=>setEditUser(null)} className="flex-1 py-2 rounded-md text-sm text-muted-foreground border border-[rgba(255,255,255,0.08)] hover:text-foreground transition-colors">Cancelar</button>
                <button onClick={()=>{onUpdateUser(editUser.id,editUser);setEditUser(null);toast.success("Usuario actualizado");}} className="flex-1 bg-[#10B981] text-[#020D09] text-sm font-semibold py-2 rounded-md hover:bg-[#0ea070] transition-colors">Guardar</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Equipo (admin) ───────────────────────────────────────────────────────────

function EquipoView({allUsers,actividades,periodo}:{allUsers:UserProfile[];actividades:Actividad[];periodo:number}) {
  const members=allUsers.filter(u=>u.role==="user");
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {members.map(u=>{
        const ua=actividades.filter(a=>a.userId===u.id&&a.periodo===periodo);
        const hrs=ua.reduce((s,a)=>s+a.horas,0);
        const isToday=u.birthday===TODAY_MMDD;
        return (
          <div key={u.id} className={`rounded-lg border bg-card p-5 flex flex-col gap-3 ${isToday?"border-amber-500/30":"border-[rgba(255,255,255,0.07)]"}`}>
            <div className="flex items-center gap-3">
              <Av u={u} size="lg"/>
              <div className="flex-1">
                <div className="text-sm font-semibold">{u.name} {u.lastName}</div>
                <div className="text-xs text-muted-foreground font-mono">{u.email}</div>
              </div>
              {isToday&&<span className="text-lg">🎂</span>}
              {!u.active&&<span className="text-xs px-1.5 py-0.5 rounded bg-red-500/15 text-red-300">Inactivo</span>}
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[rgba(255,255,255,0.06)]">
              <div className="text-center"><div className="font-mono text-lg font-semibold text-[#10B981]">{hrs}</div><div className="text-xs text-muted-foreground">horas</div></div>
              <div className="text-center"><div className="font-mono text-lg font-semibold text-foreground">{ua.length}</div><div className="text-xs text-muted-foreground">registros</div></div>
              <div className="text-center"><div className="font-mono text-lg font-semibold text-foreground">{new Set(ua.map(a=>a.mes)).size}</div><div className="text-xs text-muted-foreground">meses</div></div>
            </div>
            <div className="text-xs text-muted-foreground font-mono truncate">HRS X PROY {periodo} · {u.name} {u.lastName}</div>
          </div>
        );
      })}
    </div>
  );
}

// ─── App root ─────────────────────────────────────────────────────────────────

const NAV_USER=[
  {id:"dashboard",label:"Dashboard",icon:LayoutDashboard},
  {id:"captura",label:"Captura",icon:Clock},
  {id:"reportes",label:"Mis reportes",icon:BarChart3},
];
const NAV_ADMIN=[
  {id:"dashboard",label:"Dashboard",icon:LayoutDashboard},
  {id:"captura",label:"Captura",icon:Clock},
  {id:"reportes",label:"Reportes",icon:BarChart3},
  {id:"catalogos",label:"Catálogos",icon:BookOpen},
  {id:"equipo",label:"Equipo",icon:Users},
];

export default function App() {
  const [users,setUsers]=useState<UserProfile[]>(USERS_INIT);
  const [currentUser,setCurrentUser]=useState<UserProfile|null>(null);
  const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [showPw,setShowPw]=useState(false); const [loginErr,setLoginErr]=useState(""); const [loginLoading,setLoginLoading]=useState(false);
  const [section,setSection]=useState("dashboard");
  const [periodo,setPeriodo]=useState(2026);
  const [actividades,setActividades]=useState<Actividad[]>(MOCK_ACTIVITIES);
  const [clientes,setClientes]=useState(CLIENTES_INIT);
  const [soluciones,setSoluciones]=useState(SOLUCIONES_INIT);
  const [actividadesCat,setActividadesCat]=useState(ACTIVIDADES_INIT);
  const [theme,setTheme]=useState<Theme>("dark");
  const [showSettings,setShowSettings]=useState(false);
  const [greetings,setGreetings]=useState<Greeting[]>([]);
  const [showBalloons,setShowBalloons]=useState(false);
  const [birthdayToastShown,setBirthdayToastShown]=useState(false);

  // Sync current user data when users state changes
  useEffect(()=>{
    if(currentUser){const u=users.find(u=>u.id===currentUser.id);if(u)setCurrentUser(u);}
  },[users]);

  const handleLogin=()=>{
    setLoginErr("");
    if(!email||!password){setLoginErr("Completa todos los campos.");return;}
    setLoginLoading(true);
    setTimeout(()=>{
      const u=users.find(u=>u.email===email&&u.password===password);
      if(u){
        setCurrentUser(u); setSection("dashboard");
        // Birthday notifications
        const birthdays=users.filter(b=>b.birthday===TODAY_MMDD);
        const myBday=u.birthday===TODAY_MMDD;
        if(birthdays.length>0&&!birthdayToastShown){
          setBirthdayToastShown(true);
          if(myBday){
            setShowBalloons(true);
            setTimeout(()=>setShowBalloons(false),9000);
            toast("🎂 ¡Feliz cumpleaños!",{description:`${u.name}, hoy es tu día especial. ¡El equipo te felicita!`,duration:8000});
          } else {
            const bNames=birthdays.map(b=>`${b.name} ${b.lastName}`).join(", ");
            toast("🎉 Hoy tenemos cumpleañero",{description:`¡Felicita a ${bNames} en su día especial!`,duration:7000});
          }
        }
      } else {setLoginErr("Correo o contraseña incorrectos.");}
      setLoginLoading(false);
    },600);
  };

  const updateCurrentUser=(p:Partial<UserProfile>)=>{
    if(!currentUser)return;
    const updated={...currentUser,...p};
    setUsers(prev=>prev.map(u=>u.id===currentUser.id?updated:u));
    setCurrentUser(updated);
  };

  const updateUser=(id:string,p:Partial<UserProfile>)=>{
    setUsers(prev=>prev.map(u=>u.id===id?{...u,...p}:u));
    if(currentUser?.id===id)setCurrentUser(u=>u?{...u,...p}:u);
  };

  const handleLogout=()=>{setCurrentUser(null);setEmail("");setPassword("");setLoginErr("");setBirthdayToastShown(false);};

  if(!currentUser) return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4" style={{fontFamily:"'Inter',sans-serif"}}>
      <Toaster position="top-right" theme="dark"/>
      <div className="absolute inset-0 bg-[linear-gradient(rgba(16,185,129,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(16,185,129,0.03)_1px,transparent_1px)] bg-[size:48px_48px]"/>
      <div className="relative w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#10B981] mb-4 shadow-[0_0_32px_rgba(16,185,129,0.3)]">
            <FileText className="w-6 h-6 text-[#020D09]"/>
          </div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">HRS X PROY</h1>
          <p className="text-sm text-muted-foreground mt-1">B2B Negocios · Registro de actividades</p>
        </div>
        <div className="bg-card border border-[rgba(255,255,255,0.07)] rounded-xl p-6 shadow-2xl">
          <h2 className="text-sm font-semibold mb-5">Iniciar sesión</h2>
          <div className="flex flex-col gap-3">
            <div><label className="text-xs font-medium text-muted-foreground block mb-1.5">Correo electrónico</label>
              <input type="email" value={email} onChange={e=>setEmail(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleLogin()} placeholder="usuario@b2bnegocios.mx"
                className="w-full bg-[#1A1A22] border border-[rgba(255,255,255,0.08)] text-foreground text-sm rounded-md px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-[#10B981] placeholder:text-muted-foreground transition-colors"/>
            </div>
            <div><label className="text-xs font-medium text-muted-foreground block mb-1.5">Contraseña</label>
              <div className="relative">
                <input type={showPw?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleLogin()} placeholder="••••••••"
                  className="w-full bg-[#1A1A22] border border-[rgba(255,255,255,0.08)] text-foreground text-sm rounded-md px-3 py-2.5 pr-10 focus:outline-none focus:ring-1 focus:ring-[#10B981] placeholder:text-muted-foreground transition-colors"/>
                <button type="button" onClick={()=>setShowPw(p=>!p)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                  {showPw?<EyeOff className="w-4 h-4"/>:<Eye className="w-4 h-4"/>}
                </button>
              </div>
            </div>
            {loginErr&&<div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-md px-3 py-2"><AlertCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0"/><span className="text-xs text-red-300">{loginErr}</span></div>}
            <button onClick={handleLogin} disabled={loginLoading} className="w-full bg-[#10B981] text-[#020D09] text-sm font-semibold py-2.5 rounded-md hover:bg-[#0ea070] transition-colors disabled:opacity-60 mt-1">
              {loginLoading?"Verificando...":"Entrar"}
            </button>
          </div>
          <div className="mt-5 pt-4 border-t border-[rgba(255,255,255,0.06)]">
            <p className="text-xs text-muted-foreground mb-2 text-center">Cuentas de demostración</p>
            <div className="flex flex-col gap-1.5">
              {users.map(u=>(
                <button key={u.id} onClick={()=>{setEmail(u.email);setPassword(u.password);}}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-md bg-[rgba(255,255,255,0.03)] hover:bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.05)] transition-colors text-left">
                  <Av u={u} size="sm"/>
                  <div className="flex-1 min-w-0"><div className="text-xs font-medium text-foreground">{u.name} {u.lastName}</div><div className="text-xs text-muted-foreground font-mono truncate">{u.email}</div></div>
                  <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${u.role==="admin"?"bg-indigo-500/15 text-indigo-300":"bg-emerald-500/10 text-emerald-400"}`}>{u.role==="admin"?"Admin":"Usuario"}</span>
                  {u.birthday===TODAY_MMDD&&<span title="Cumpleaños hoy">🎂</span>}
                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground"/>
                </button>
              ))}
            </div>
          </div>
        </div>
        <p className="text-center text-xs text-muted-foreground mt-4 font-mono">HRS X PROY · B2B Negocios · v-1.0</p>
      </div>
    </div>
  );

  const isAdmin=currentUser.role==="admin";
  const NAV=isAdmin?NAV_ADMIN:NAV_USER;
  const myPeriodData=actividades.filter(a=>a.userId===currentUser.id&&a.periodo===periodo);
  const myTotalHoras=myPeriodData.reduce((s,a)=>s+a.horas,0);

  const addActividad=(a:Omit<Actividad,"id"|"periodo"|"userId">)=>
    setActividades(prev=>[...prev,{...a,id:Date.now().toString(),periodo,userId:currentUser.id}]);
  const deleteActividad=(id:string)=>setActividades(prev=>prev.filter(a=>a.id!==id));
  const editActividad=(id:string,a:Omit<Actividad,"id"|"periodo"|"userId">)=>
    setActividades(prev=>prev.map(r=>r.id===id?{...r,...a}:r));

  const sendGreeting=(toId:string,message:string)=>{
    const g:Greeting={id:Date.now().toString(),fromId:currentUser.id,toId,message,date:TODAY.toISOString()};
    setGreetings(prev=>[...prev,g]);
    const to=users.find(u=>u.id===toId);
    toast.success(`Felicitación enviada a ${to?.name} ${to?.lastName} 🎉`);
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground" style={{fontFamily:"'Inter',sans-serif"}}>
      <Toaster position="top-right" theme="dark"/>
      {showBalloons&&<BirthdayBalloons/>}
      {showSettings&&<SettingsModal user={currentUser} theme={theme} onTheme={setTheme} onClose={()=>setShowSettings(false)} onUpdate={updateCurrentUser}/>}

      {/* Sidebar */}
      <aside className="w-56 flex-shrink-0 flex flex-col bg-[#0A0A0F] border-r border-[rgba(255,255,255,0.06)]">
        <div className="px-5 py-5 border-b border-[rgba(255,255,255,0.06)]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-[#10B981] flex items-center justify-center flex-shrink-0"><FileText className="w-4 h-4 text-[#020D09]"/></div>
            <div>
              <div className="text-sm font-bold text-foreground leading-none tracking-tight">HRS X PROY</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-xs text-muted-foreground">B2B Negocios</span>
                <span className="text-[10px] font-mono font-semibold bg-[rgba(16,185,129,0.15)] text-[#10B981] px-1.5 py-0.5 rounded border border-[rgba(16,185,129,0.2)]">v-1.0</span>
              </div>
            </div>
          </div>
        </div>

        {/* User section with settings */}
        <div className="px-4 py-3 border-b border-[rgba(255,255,255,0.06)]">
          <div className="flex items-center gap-2.5">
            <Av u={currentUser} size="md"/>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-foreground truncate">{currentUser.name} {currentUser.lastName}</div>
              <div className={`flex items-center gap-1 mt-0.5 ${isAdmin?"text-indigo-400":"text-emerald-500"}`}>
                {isAdmin?<Shield className="w-2.5 h-2.5"/>:<User className="w-2.5 h-2.5"/>}
                <span className="text-xs font-medium">{isAdmin?"Administrador":"Colaborador"}</span>
              </div>
            </div>
            <button onClick={()=>setShowSettings(true)} className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-[rgba(255,255,255,0.06)] transition-colors" title="Configuración">
              <Settings className="w-3.5 h-3.5"/>
            </button>
          </div>
        </div>

        {/* Period */}
        <div className="px-5 py-3 border-b border-[rgba(255,255,255,0.06)]">
          <div className="text-xs text-muted-foreground mb-1.5">Período</div>
          <div className="flex gap-1 flex-wrap">
            {PERIODOS.map(p=>(
              <button key={p} onClick={()=>setPeriodo(p)}
                className={`font-mono text-xs px-2 py-1 rounded transition-colors ${periodo===p?"bg-[#10B981] text-[#020D09] font-semibold":"bg-[rgba(255,255,255,0.05)] text-muted-foreground hover:text-foreground"}`}>
                {p}
              </button>
            ))}
          </div>
        </div>

        <nav className="flex-1 px-3 py-3 flex flex-col gap-0.5">
          {NAV.map(item=>(
            <button key={item.id} onClick={()=>setSection(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors text-left ${section===item.id?"bg-[rgba(16,185,129,0.12)] text-[#10B981]":"text-muted-foreground hover:text-foreground hover:bg-[rgba(255,255,255,0.04)]"}`}>
              <item.icon className="w-4 h-4 flex-shrink-0"/>{item.label}
            </button>
          ))}
        </nav>

        <div className="px-5 py-4 border-t border-[rgba(255,255,255,0.06)]">
          <div className="text-xs text-muted-foreground">Mis hrs {periodo}</div>
          <div className="font-mono text-xl font-semibold text-[#10B981] mt-0.5">{myTotalHoras}</div>
          <div className="text-xs text-muted-foreground mb-3">{myPeriodData.length} registros</div>
          <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors">
            <LogOut className="w-3.5 h-3.5"/>Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="flex items-center px-6 py-3.5 border-b border-[rgba(255,255,255,0.07)] bg-[#0D0D12] flex-shrink-0">
          <div>
            <h1 className="text-base font-semibold text-foreground">{NAV.find(n=>n.id===section)?.label??""}</h1>
            <div className="text-xs text-muted-foreground font-mono">HRS X PROY {periodo} · {currentUser.name.toUpperCase()} {currentUser.lastName.toUpperCase()}</div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {currentUser.birthday===TODAY_MMDD&&<span className="text-xs bg-amber-500/10 border border-amber-500/20 text-amber-300 px-3 py-1.5 rounded-full">🎂 ¡Tu cumpleaños!</span>}
            {isAdmin&&<span className="flex items-center gap-1.5 text-xs font-medium bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 px-3 py-1.5 rounded-full"><Shield className="w-3 h-3"/>Admin</span>}
            <span className="font-mono text-xs bg-[rgba(16,185,129,0.08)] border border-[rgba(16,185,129,0.2)] text-[#10B981] px-3 py-1.5 rounded-full">{periodo} · {myTotalHoras} hrs</span>
            <button onClick={()=>setShowSettings(true)} className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-[rgba(255,255,255,0.06)] transition-colors"><Settings className="w-4 h-4"/></button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {section==="dashboard"&&<DashboardView user={currentUser} allUsers={users} actividades={actividades} periodo={periodo} greetings={greetings} onSendGreeting={sendGreeting}/>}
          {section==="captura"&&<CapturaView actividades={actividades} periodo={periodo} userId={currentUser.id} clientes={clientes} soluciones={soluciones} actividadesCat={actividadesCat} onAdd={addActividad} onDelete={deleteActividad} onEdit={editActividad}/>}
          {section==="reportes"&&<ReportesView actividades={actividades} periodo={periodo} currentUser={currentUser} allUsers={users}/>}
          {section==="catalogos"&&isAdmin&&<CatalogosView clientes={clientes} soluciones={soluciones} actividadesCat={actividadesCat} allUsers={users} onAddCliente={v=>setClientes(p=>[...p,v])} onAddSolucion={v=>setSoluciones(p=>[...p,v])} onAddActividad={v=>setActividadesCat(p=>[...p,v])} onDeleteCliente={v=>setClientes(p=>p.filter(x=>x!==v))} onDeleteSolucion={v=>setSoluciones(p=>p.filter(x=>x!==v))} onDeleteActividad={v=>setActividadesCat(p=>p.filter(x=>x!==v))} onUpdateUser={updateUser}/>}
          {section==="equipo"&&isAdmin&&<EquipoView allUsers={users} actividades={actividades} periodo={periodo}/>}
        </div>
      </main>
    </div>
  );
}
