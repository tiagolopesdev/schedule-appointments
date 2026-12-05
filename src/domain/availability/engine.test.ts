// Testes do motor de disponibilidade (sem banco). Rode com: npm test
import { daySlots, bookableStarts, statusFromCounts } from "@/domain/availability/engine";
import { toHHMM } from "@/shared/utils/dates";
let fails=0; const eq=(n:string,a:unknown,b:unknown)=>{const ok=JSON.stringify(a)===JSON.stringify(b); if(!ok){fails++;console.log("FAIL",n,JSON.stringify(a),"!=",JSON.stringify(b));} else console.log("ok",n);};
const rules={slotIntervalMin:30,breakStart:"12:00",breakEnd:"13:00",minAdvanceHours:2,maxDaysAhead:60};
const weekly=[{weekday:4,enabled:true,start:"09:00",end:"14:00"}];
// Thursday 2026-12-10
const s=daySlots({weekday:4,weekly,override:null,rules,appointments:[{_id:"a",start:540,end:600,status:"confirmed"},{_id:"b",start:600,end:630,status:"cancelled"},{_id:"h",start:630,end:660,status:"hold",holdExpiresAt:new Date(Date.now()-60000)}]});
eq("slots count (9-12 + 13-14 = 8)", s.length, 8);
eq("09:00 booked", s[0].status, "booked"); eq("09:30 booked", s[1].status, "booked"); eq("10:00 free (cancelled)", s[2].status, "free"); eq("10:30 free (hold expired)", s[3].status, "free");
eq("no slot in lunch", s.map(x=>toHHMM(x.time)).includes("12:00"), false);
const b=bookableStarts({date:"2026-12-10",weekday:4,weekly,override:{closed:false,blocked:["11:00"]},rules,appointments:[{_id:"a",start:540,end:600,bufferMin:10,status:"confirmed"}],durationMin:60,bufferMin:0,today:"2026-12-01",nowMin:600});
eq("60min starts (buffer pushes 10:00 out, 11:00 blocked, lunch)", b.map(toHHMM), ["13:00"]);
const b2=bookableStarts({date:"2026-12-10",weekday:4,weekly,override:null,rules,appointments:[],durationMin:30,bufferMin:0,today:"2026-12-10",nowMin:9*60+10});
eq("min advance 2h today", toHHMM(b2[0]), "11:30");
eq("closed override", daySlots({weekday:4,weekly,override:{closed:true,blocked:[]},rules,appointments:[]}).length, 0);
eq("special hours override", daySlots({weekday:4,weekly,override:{closed:false,start:"15:00",end:"16:00",blocked:[]},rules,appointments:[]}).map(x=>toHHMM(x.time)), ["15:00","15:30"]);
eq("status full", statusFromCounts(8,0),"full"); eq("status few", statusFromCounts(10,3),"few"); eq("status closed", statusFromCounts(0,0),"closed");
console.log(fails? `${fails} FALHAS`:"TODOS OK"); process.exit(fails?1:0);
