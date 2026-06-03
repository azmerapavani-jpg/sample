import { useState, useRef } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

// ── colours ──────────────────────────────────────────────────────────────────
const C = {
  bg:"#080810", card:"#10101a", card2:"#161620", border:"#23233a",
  text:"#eeeef5", muted:"#7070a0", accent:"#7c6af7",
  green:"#22c55e", red:"#ef4444", amber:"#f59e0b",
};

// ── logistic regression model ─────────────────────────────────────────────────
const sigmoid = z => 1/(1+Math.exp(-z));
function predictChurn(c){
  const z = -1.2
    + (-0.045)*c.tenure
    + (0.028)*c.monthlyCharges
    + (-0.35)*c.numProducts
    + (0.42)*c.supportCalls
    + (c.contract==="Month-to-Month" ? 0.9 : 0)
    + (c.contract==="One Year" ? -0.6 : 0)
    + (c.hasTechSupport ? -0.5 : 0)
    + (-0.012)*c.age;
  return Math.round(sigmoid(z)*100)/100;
}

// ── CSV parser ─────────────────────────────────────────────────────────────────
function parseCSV(raw){
  const lines = raw.trim().split(/\r?\n/);
  const headers = lines[0].split(",").map(h=>h.trim().toLowerCase().replace(/\s+/g,"_").replace(/[^a-z0-9_]/g,""));
  return lines.slice(1).filter(l=>l.trim()).map((line,idx)=>{
    const vals = line.split(",").map(v=>v.trim().replace(/^"|"$/g,""));
    const row={};
    headers.forEach((h,i)=>row[h]=vals[i]||"");

    const g=(...keys)=>{ for(const k of keys) if(row[k]!=null&&row[k]!=="") return row[k]; return ""; };
    const n=(...keys)=>{ const v=g(...keys); return parseFloat(v)||0; };

    const rawContract = g("contract","contract_type","contracttype");
    const contract = rawContract.toLowerCase().includes("two")||rawContract.includes("2") ? "Two Year"
      : rawContract.toLowerCase().includes("one")||rawContract.includes("1") ? "One Year"
      : "Month-to-Month";

    const techRaw = g("techsupport","tech_support","has_tech_support").toLowerCase();
    const hasTechSupport = techRaw==="yes"||techRaw==="true"||techRaw==="1";

    const customer = {
      id: Date.now()+idx,
      name: g("name","customer_name","customername") || `Customer #${idx+1}`,
      tenure: n("tenure","months","tenure_months"),
      monthlyCharges: n("monthlycharges","monthly_charges","charges"),
      numProducts: n("numproducts","num_products","products") || 1,
      supportCalls: n("supportcalls","support_calls","calls"),
      contract,
      hasTechSupport,
      age: n("age","customer_age") || 35,
      source:"csv",
    };
    customer.prob = predictChurn(customer);
    customer.label = customer.prob>=0.5?"Churn":"Safe";
    return customer;
  });
}

const SAMPLE = `name,tenure,monthlyCharges,numProducts,supportCalls,contract,hasTechSupport,age
Alice Johnson,3,89.5,1,6,Month-to-Month,No,28
Bob Smith,24,55.0,2,1,One Year,Yes,45
Carol White,60,42.0,3,0,Two Year,Yes,52
David Brown,8,78.0,1,5,Month-to-Month,No,31
Eva Davis,36,61.5,2,2,One Year,Yes,39
Frank Lee,2,95.0,1,7,Month-to-Month,No,24
Grace Kim,48,49.0,3,1,Two Year,Yes,58
Henry Park,15,72.0,2,4,Month-to-Month,Yes,33`;

// ── tiny UI pieces ─────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@300;400;500;600&display=swap');
  *{box-sizing:border-box;margin:0;padding:0;}
  body{background:${C.bg};color:${C.text};font-family:'IBM Plex Sans',sans-serif;}
  ::-webkit-scrollbar{width:4px;} ::-webkit-scrollbar-thumb{background:${C.border};}
  input[type=range]{accent-color:${C.accent};width:100%;cursor:pointer;}
  @keyframes pop{from{opacity:0;transform:scale(0.96)}to{opacity:1;transform:scale(1)}}
  .pop{animation:pop 0.25s ease forwards;}
`;

const Card=({children,style={}})=>(
  <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"18px 22px",...style}}>{children}</div>
);
const Lbl=({t})=>(
  <div style={{fontSize:10,color:C.muted,fontFamily:"'IBM Plex Mono',monospace",letterSpacing:"0.1em",textTransform:"uppercase",marginBottom:7}}>{t}</div>
);
const Badge=({text,color})=>(
  <span style={{background:color+"22",color,border:`1px solid ${color}44`,borderRadius:5,padding:"3px 9px",fontSize:11,fontFamily:"'IBM Plex Mono',monospace"}}>{text}</span>
);
const RiskBar=({p})=>{
  const col=p>=0.7?C.red:p>=0.4?C.amber:C.green;
  return(
    <div style={{display:"flex",alignItems:"center",gap:8}}>
      <div style={{flex:1,height:5,background:C.border,borderRadius:3,overflow:"hidden"}}>
        <div style={{width:`${p*100}%`,height:"100%",background:col,borderRadius:3}}/>
      </div>
      <span style={{fontSize:12,fontFamily:"'IBM Plex Mono',monospace",color:col,minWidth:34}}>{Math.round(p*100)}%</span>
    </div>
  );
};
const Btn=({onClick,children,primary,danger,small})=>(
  <button onClick={onClick} style={{
    background:primary?C.accent:danger?C.red+"22":"transparent",
    border:`1px solid ${primary?C.accent:danger?C.red:C.border}`,
    borderRadius:7,padding:small?"5px 12px":"8px 18px",
    color:primary?"#fff":danger?C.red:C.text,
    fontSize:small?12:13,fontFamily:"'IBM Plex Sans',sans-serif",
    fontWeight:primary?500:400,cursor:"pointer",transition:"opacity .15s",
  }}>{children}</button>
);
const Field=({label,children})=>(
  <div style={{marginBottom:14}}>
    <div style={{fontSize:12,color:C.muted,marginBottom:6}}>{label}</div>
    {children}
  </div>
);
const Input=({...props})=>(
  <input {...props} style={{
    background:C.card2,border:`1px solid ${C.border}`,borderRadius:7,
    padding:"8px 12px",color:C.text,fontFamily:"'IBM Plex Sans',sans-serif",
    fontSize:13,width:"100%",outline:"none",
    ...props.style
  }}/>
);
const Select=({value,onChange,options})=>(
  <select value={value} onChange={e=>onChange(e.target.value)} style={{
    background:C.card2,border:`1px solid ${C.border}`,borderRadius:7,
    padding:"8px 12px",color:C.text,fontFamily:"'IBM Plex Sans',sans-serif",
    fontSize:13,width:"100%",cursor:"pointer",outline:"none",
  }}>
    {options.map(o=><option key={o}>{o}</option>)}
  </select>
);
const SliderField=({label,min,max,step=1,value,onChange,fmt=v=>v})=>(
  <div style={{marginBottom:14}}>
    <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
      <span style={{fontSize:12,color:C.muted}}>{label}</span>
      <span style={{fontSize:12,fontFamily:"'IBM Plex Mono',monospace",color:C.text}}>{fmt(value)}</span>
    </div>
    <input type="range" min={min} max={max} step={step} value={value} onChange={e=>onChange(Number(e.target.value))}/>
  </div>
);

// ══════════════════════════════════════════════════════════════════════════════
// TAB 1 — Manual Entry
// ══════════════════════════════════════════════════════════════════════════════
const DEF={name:"",tenure:12,monthlyCharges:65,numProducts:2,supportCalls:3,contract:"Month-to-Month",hasTechSupport:false,age:35};

function ManualTab({onSave}){
  const [f,setF]=useState(DEF);
  const [result,setResult]=useState(null);
  const set=(k,v)=>setF(p=>({...p,[k]:v}));

  const analyze=()=>{
    const c={...f,id:Date.now(),name:f.name.trim()||"Unnamed Customer",source:"manual"};
    c.prob=predictChurn(c);
    c.label=c.prob>=0.5?"Churn":"Safe";
    setResult(c);
  };

  const save=()=>{
    if(!result) return;
    onSave(result);
    setF(DEF);
    setResult(null);
    alert(`✅ "${result.name}" saved to Results tab!`);
  };

  const riskColor=result?(result.prob>=0.7?C.red:result.prob>=0.4?C.amber:C.green):C.accent;

  return(
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20,alignItems:"start"}}>
      {/* left — form */}
      <Card>
        <Lbl t="Enter Customer Details"/>
        <Field label="Customer Name">
          <Input type="text" placeholder="e.g. Priya Sharma" value={f.name} onChange={e=>set("name",e.target.value)}/>
        </Field>
        <SliderField label="Tenure (months)" min={1} max={72} value={f.tenure} onChange={v=>set("tenure",v)}/>
        <SliderField label="Monthly Charges" min={20} max={120} step={0.5} value={f.monthlyCharges} onChange={v=>set("monthlyCharges",v)} fmt={v=>`$${v}`}/>
        <SliderField label="Number of Products" min={1} max={5} value={f.numProducts} onChange={v=>set("numProducts",v)}/>
        <SliderField label="Support Calls / Year" min={0} max={10} value={f.supportCalls} onChange={v=>set("supportCalls",v)}/>
        <SliderField label="Age" min={18} max={75} value={f.age} onChange={v=>set("age",v)}/>
        <Field label="Contract Type">
          <Select value={f.contract} onChange={v=>set("contract",v)} options={["Month-to-Month","One Year","Two Year"]}/>
        </Field>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:20}}>
          <input type="checkbox" id="tech" checked={f.hasTechSupport} onChange={e=>set("hasTechSupport",e.target.checked)}
            style={{accentColor:C.accent,width:15,height:15,cursor:"pointer"}}/>
          <label htmlFor="tech" style={{fontSize:13,color:C.muted,cursor:"pointer"}}>Has Tech Support</label>
        </div>
        <div style={{display:"flex",gap:10}}>
          <Btn primary onClick={analyze}>🔍 Analyze Risk</Btn>
          {result && <Btn onClick={save}>💾 Save to Results</Btn>}
        </div>
      </Card>

      {/* right — result */}
      <div style={{display:"flex",flexDirection:"column",gap:16}}>
        {result ? (
          <Card className="pop">
            <Lbl t="Prediction Result"/>
            <div style={{fontSize:13,fontWeight:500,marginBottom:12,color:C.muted}}>{result.name}</div>
            <div style={{fontSize:64,fontWeight:600,fontFamily:"'IBM Plex Mono',monospace",color:riskColor,lineHeight:1}}>
              {Math.round(result.prob*100)}<span style={{fontSize:28}}>%</span>
            </div>
            <div style={{height:8,background:C.border,borderRadius:4,overflow:"hidden",margin:"14px 0"}}>
              <div style={{width:`${result.prob*100}%`,height:"100%",background:riskColor,transition:"width .5s"}}/>
            </div>
            <Badge text={result.prob>=0.5?"⚠ HIGH CHURN RISK":"✓ LOW CHURN RISK"} color={riskColor}/>

            <div style={{marginTop:18,fontSize:12,lineHeight:2}}>
              <div style={{color:C.muted,marginBottom:4,fontSize:11,textTransform:"uppercase",letterSpacing:"0.08em"}}>Risk Factors</div>
              {result.contract==="Month-to-Month"&&<div style={{color:C.red}}>↑ Month-to-month contract is high risk</div>}
              {result.tenure<12&&<div style={{color:C.red}}>↑ Very short tenure — likely to leave early</div>}
              {result.supportCalls>=5&&<div style={{color:C.amber}}>↑ Many support calls — customer frustrated</div>}
              {result.monthlyCharges>80&&<div style={{color:C.amber}}>↑ High monthly charges increase risk</div>}
              {result.hasTechSupport&&<div style={{color:C.green}}>↓ Tech support reduces churn risk</div>}
              {result.contract==="Two Year"&&<div style={{color:C.green}}>↓ Long-term contract — likely to stay</div>}
              {result.tenure>=24&&<div style={{color:C.green}}>↓ Established customer — loyal</div>}
              {result.numProducts>=3&&<div style={{color:C.green}}>↓ Multiple products — higher engagement</div>}
            </div>
          </Card>
        ):(
          <Card style={{minHeight:220,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:10}}>
            <div style={{fontSize:44}}>👤</div>
            <div style={{color:C.muted,fontSize:13,textAlign:"center"}}>
              Fill in the form and click<br/>
              <span style={{color:C.accent,fontWeight:500}}>Analyze Risk</span> to see prediction
            </div>
          </Card>
        )}

        <Card>
          <Lbl t="Model Feature Importance"/>
          {[["Contract Type","31%",C.red],["Support Calls","26%",C.amber],["Tenure","19%","#60a5fa"],["Tech Support","12%",C.green],["Monthly Charges","8%","#a78bfa"],["Age","4%",C.muted]].map(([f,p,col])=>(
            <div key={f} style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
              <span style={{fontSize:12,color:C.muted}}>{f}</span>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <div style={{width:80,height:4,background:C.border,borderRadius:2,overflow:"hidden"}}>
                  <div style={{width:p,height:"100%",background:col,borderRadius:2}}/>
                </div>
                <span style={{fontSize:11,fontFamily:"'IBM Plex Mono',monospace",color:col,minWidth:28}}>{p}</span>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// TAB 2 — Upload CSV
// ══════════════════════════════════════════════════════════════════════════════
function UploadTab({onLoad}){
  const [drag,setDrag]=useState(false);
  const [err,setErr]=useState("");
  const [preview,setPreview]=useState(null);
  const ref=useRef();

  const process=text=>{
    try{
      const rows=parseCSV(text);
      if(!rows.length) throw new Error("No data rows found");
      setPreview(rows);
      setErr("");
    }catch(e){ setErr("Parse error: "+e.message); }
  };

  const onFile=file=>{
    if(!file){return;}
    if(!file.name.endsWith(".csv")){ setErr("Please upload a .csv file"); return; }
    const r=new FileReader();
    r.onload=e=>process(e.target.result);
    r.readAsText(file);
  };

  const confirm=()=>{
    onLoad(preview);
    setPreview(null);
  };

  const downloadSample=()=>{
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([SAMPLE],{type:"text/csv"}));
    a.download="sample_customers.csv"; a.click();
  };

  return(
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      {/* drop zone */}
      {!preview&&(
        <>
          <div
            onDragOver={e=>{e.preventDefault();setDrag(true);}}
            onDragLeave={()=>setDrag(false)}
            onDrop={e=>{e.preventDefault();setDrag(false);onFile(e.dataTransfer.files[0]);}}
            onClick={()=>ref.current.click()}
            style={{
              border:`2px dashed ${drag?C.accent:C.border}`,borderRadius:14,
              padding:"60px 24px",textAlign:"center",cursor:"pointer",
              background:drag?C.accent+"0a":"transparent",transition:"all .2s"
            }}
          >
            <input ref={ref} type="file" accept=".csv" style={{display:"none"}} onChange={e=>onFile(e.target.files[0])}/>
            <div style={{fontSize:48,marginBottom:14}}>📂</div>
            <div style={{fontSize:16,fontWeight:500,marginBottom:6}}>Drop your CSV file here</div>
            <div style={{fontSize:12,color:C.muted}}>or click to browse your computer</div>
          </div>
          {err&&<div style={{color:C.red,fontSize:13,background:C.red+"11",border:`1px solid ${C.red}33`,borderRadius:7,padding:"10px 14px"}}>{err}</div>}
        </>
      )}

      {/* preview */}
      {preview&&(
        <Card className="pop">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
            <div>
              <Lbl t="Preview — CSV Loaded"/>
              <div style={{fontSize:14,fontWeight:500}}>{preview.length} customers found</div>
            </div>
            <div style={{display:"flex",gap:10}}>
              <Btn onClick={()=>setPreview(null)}>✕ Cancel</Btn>
              <Btn primary onClick={confirm}>✅ Load All to Results</Btn>
            </div>
          </div>
          <div style={{overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
              <thead>
                <tr>{["Name","Tenure","Charges","Products","Calls","Contract","Tech","Churn Risk"].map(h=>(
                  <th key={h} style={{padding:"8px 10px",textAlign:"left",fontSize:10,color:C.muted,letterSpacing:"0.06em",borderBottom:`1px solid ${C.border}`}}>{h.toUpperCase()}</th>
                ))}</tr>
              </thead>
              <tbody>
                {preview.slice(0,8).map(c=>(
                  <tr key={c.id} style={{borderBottom:`1px solid ${C.border}22`}}>
                    <td style={{padding:"8px 10px",fontWeight:500}}>{c.name}</td>
                    <td style={{padding:"8px 10px",color:C.muted}}>{c.tenure}mo</td>
                    <td style={{padding:"8px 10px"}}>${c.monthlyCharges}</td>
                    <td style={{padding:"8px 10px",color:C.muted}}>{c.numProducts}</td>
                    <td style={{padding:"8px 10px",color:c.supportCalls>=5?C.red:C.muted}}>{c.supportCalls}</td>
                    <td style={{padding:"8px 10px",fontSize:11,color:c.contract==="Month-to-Month"?C.amber:C.muted}}>{c.contract}</td>
                    <td style={{padding:"8px 10px",color:c.hasTechSupport?C.green:C.muted}}>{c.hasTechSupport?"Yes":"No"}</td>
                    <td style={{padding:"8px 10px",minWidth:120}}><RiskBar p={c.prob}/></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {preview.length>8&&<div style={{fontSize:11,color:C.muted,textAlign:"center",padding:"10px 0"}}>+{preview.length-8} more rows</div>}
          </div>
        </Card>
      )}

      {/* columns guide */}
      <Card>
        <Lbl t="Required CSV Columns"/>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:16}}>
          {[["name","Customer name (optional)"],["tenure","Months as a customer"],["monthlyCharges","Monthly bill amount ($)"],["numProducts","Number of products (1–5)"],["supportCalls","Support calls in last year"],["contract","Month-to-Month / One Year / Two Year"],["hasTechSupport","Yes or No"],["age","Customer age"]].map(([col,desc])=>(
            <div key={col} style={{background:C.card2,borderRadius:7,padding:"8px 12px",display:"flex",gap:10,alignItems:"flex-start"}}>
              <code style={{color:C.accent,fontSize:11,fontFamily:"'IBM Plex Mono',monospace",whiteSpace:"nowrap"}}>{col}</code>
              <span style={{fontSize:11,color:C.muted}}>{desc}</span>
            </div>
          ))}
        </div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",borderTop:`1px solid ${C.border}`,paddingTop:14}}>
          <span style={{fontSize:12,color:C.muted}}>Not sure about the format?</span>
          <Btn onClick={downloadSample}>⬇ Download Sample CSV</Btn>
        </div>
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// TAB 3 — Results
// ══════════════════════════════════════════════════════════════════════════════
function ResultsTab({customers,onClear}){
  const [search,setSearch]=useState("");
  const [filter,setFilter]=useState("All");
  const [page,setPage]=useState(0);
  const PER=10;

  if(!customers.length) return(
    <div style={{textAlign:"center",padding:"80px 0",color:C.muted}}>
      <div style={{fontSize:52,marginBottom:16}}>📊</div>
      <div style={{fontSize:16,marginBottom:8,color:C.text}}>No customers yet</div>
      <div style={{fontSize:13}}>Add via Manual Entry or upload a CSV file</div>
    </div>
  );

  const churned=customers.filter(c=>c.label==="Churn");
  const avgRisk=Math.round(customers.reduce((s,c)=>s+c.prob,0)/customers.length*100);
  const high=customers.filter(c=>c.prob>=0.7);

  const filtered=customers
    .filter(c=>filter==="All"||c.label===filter)
    .filter(c=>c.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a,b)=>b.prob-a.prob);
  const paged=filtered.slice(page*PER,(page+1)*PER);
  const pages=Math.ceil(filtered.length/PER);

  const pie=[{name:"Churn",value:churned.length},{name:"Safe",value:customers.length-churned.length}];
  const buckets=[["0–20%",0],["20–40%",0],["40–60%",0],["60–80%",0],["80–100%",0]];
  customers.forEach(c=>{ buckets[Math.min(Math.floor(c.prob*5),4)][1]++; });
  const colors=[C.green,"#86efac",C.amber,"#f97316",C.red];

  return(
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      {/* stat cards */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
        {[[customers.length,"Total Customers","all analysed",C.text],[`${Math.round(churned.length/customers.length*100)}%`,"Churn Rate",`${churned.length} at risk`,C.red],[`${avgRisk}%`,"Avg Risk","across all",C.amber],[high.length,"High Risk (>70%)","need action",C.red]].map(([v,l,s,col])=>(
          <Card key={l} style={{padding:"14px 16px"}}>
            <div style={{fontSize:10,color:C.muted,fontFamily:"'IBM Plex Mono',monospace",letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:6}}>{l}</div>
            <div style={{fontSize:28,fontWeight:600,color:col,fontFamily:"'IBM Plex Mono',monospace"}}>{v}</div>
            <div style={{fontSize:11,color:C.muted,marginTop:3}}>{s}</div>
          </Card>
        ))}
      </div>

      {/* charts */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 2fr",gap:16}}>
        <Card>
          <Lbl t="Churn Split"/>
          <div style={{height:160}}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pie} cx="50%" cy="50%" innerRadius={45} outerRadius={68} paddingAngle={3} dataKey="value">
                  <Cell fill={C.red}/><Cell fill={C.green}/>
                </Pie>
                <Tooltip contentStyle={{background:C.card,border:`1px solid ${C.border}`,fontSize:12}}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{display:"flex",justifyContent:"center",gap:16,fontSize:12}}>
            <span style={{color:C.red}}>● Churn {churned.length}</span>
            <span style={{color:C.green}}>● Safe {customers.length-churned.length}</span>
          </div>
        </Card>
        <Card>
          <Lbl t="Risk Score Distribution"/>
          <div style={{height:160}}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={buckets.map(([r,c],i)=>({range:r,count:c,fill:colors[i]}))} margin={{top:0,right:0,bottom:0,left:-20}}>
                <XAxis dataKey="range" tick={{fontSize:10,fill:C.muted}}/>
                <YAxis tick={{fontSize:10,fill:C.muted}}/>
                <Tooltip contentStyle={{background:C.card,border:`1px solid ${C.border}`,fontSize:12}}/>
                <Bar dataKey="count" radius={[3,3,0,0]}>
                  {buckets.map((_,i)=><Cell key={i} fill={colors[i]}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* table */}
      <Card style={{padding:0}}>
        <div style={{padding:"14px 18px",borderBottom:`1px solid ${C.border}`,display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}>
          <Input type="text" placeholder="Search by name…" value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}} style={{flex:1,minWidth:150}}/>
          <select value={filter} onChange={e=>{setFilter(e.target.value);setPage(0);}} style={{background:C.card2,border:`1px solid ${C.border}`,borderRadius:7,padding:"8px 12px",color:C.text,fontFamily:"'IBM Plex Sans',sans-serif",fontSize:13,cursor:"pointer"}}>
            <option>All</option><option>Churn</option><option>Safe</option>
          </select>
          <Btn danger small onClick={onClear}>✕ Clear All</Btn>
        </div>

        <div style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
            <thead>
              <tr>{["Name","Source","Tenure","Contract","Charges","Calls","Churn Risk","Status"].map(h=>(
                <th key={h} style={{padding:"10px 14px",textAlign:"left",fontSize:10,color:C.muted,letterSpacing:"0.06em",borderBottom:`1px solid ${C.border}`,whiteSpace:"nowrap"}}>{h.toUpperCase()}</th>
              ))}</tr>
            </thead>
            <tbody>
              {paged.map(c=>(
                <tr key={c.id} style={{borderBottom:`1px solid ${C.border}22`}}>
                  <td style={{padding:"10px 14px",fontWeight:500}}>{c.name}</td>
                  <td style={{padding:"10px 14px"}}><Badge text={c.source==="csv"?"CSV":"Manual"} color={c.source==="csv"?"#60a5fa":C.accent}/></td>
                  <td style={{padding:"10px 14px",fontFamily:"'IBM Plex Mono',monospace",color:C.muted}}>{c.tenure}mo</td>
                  <td style={{padding:"10px 14px",fontSize:12,color:c.contract==="Month-to-Month"?C.amber:C.muted}}>{c.contract}</td>
                  <td style={{padding:"10px 14px",fontFamily:"'IBM Plex Mono',monospace"}}>${c.monthlyCharges}</td>
                  <td style={{padding:"10px 14px",fontFamily:"'IBM Plex Mono',monospace",color:c.supportCalls>=5?C.red:C.muted}}>{c.supportCalls}</td>
                  <td style={{padding:"10px 14px",minWidth:130}}><RiskBar p={c.prob}/></td>
                  <td style={{padding:"10px 14px"}}><Badge text={c.label} color={c.label==="Churn"?C.red:C.green}/></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{padding:"10px 18px",borderTop:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:12,color:C.muted}}>
          <span>{filtered.length} customers</span>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <button onClick={()=>setPage(p=>Math.max(0,p-1))} disabled={page===0}
              style={{background:"none",border:`1px solid ${C.border}`,borderRadius:5,padding:"3px 10px",color:C.muted,fontSize:12,cursor:"pointer"}}>←</button>
            <span style={{fontFamily:"'IBM Plex Mono',monospace"}}>{page+1}/{pages}</span>
            <button onClick={()=>setPage(p=>Math.min(pages-1,p+1))} disabled={page>=pages-1}
              style={{background:"none",border:`1px solid ${C.border}`,borderRadius:5,padding:"3px 10px",color:C.muted,fontSize:12,cursor:"pointer"}}>→</button>
          </div>
        </div>
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// ROOT
// ══════════════════════════════════════════════════════════════════════════════
const TABS=["Manual Entry","Upload CSV","Results"];

export default function App(){
  const [tab,setTab]=useState("Manual Entry");
  const [customers,setCustomers]=useState([]);

  const saveOne=c=>setCustomers(p=>[...p,c]);
  const loadMany=list=>{setCustomers(list);setTab("Results");};

  return(
    <>
      <style>{css}</style>
      <div style={{minHeight:"100vh",background:C.bg,paddingBottom:60}}>
        {/* header */}
        <div style={{borderBottom:`1px solid ${C.border}`,padding:"18px 32px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div>
            <div style={{fontFamily:"'IBM Plex Mono',monospace",fontSize:10,color:C.accent,letterSpacing:"0.12em",marginBottom:4}}>CHURNGUARD · CUSTOMER ANALYSIS</div>
            <div style={{fontSize:20,fontWeight:600}}>Churn Predictor</div>
          </div>
          <div style={{display:"flex",gap:6}}>
            {TABS.map(t=>(
              <button key={t} onClick={()=>setTab(t)} style={{
                background:tab===t?C.accent+"22":"transparent",
                border:`1px solid ${tab===t?C.accent:C.border}`,
                borderRadius:7,padding:"7px 18px",
                color:tab===t?C.accent:C.muted,
                fontSize:13,fontWeight:tab===t?500:400,cursor:"pointer",
                position:"relative",fontFamily:"'IBM Plex Sans',sans-serif",
              }}>
                {t}
                {t==="Results"&&customers.length>0&&(
                  <span style={{position:"absolute",top:-7,right:-7,background:C.accent,color:"#fff",borderRadius:"50%",width:17,height:17,fontSize:10,fontWeight:600,display:"flex",alignItems:"center",justifyContent:"center"}}>{customers.length}</span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div style={{padding:"28px 32px"}}>
          {tab==="Manual Entry"&&<ManualTab onSave={saveOne}/>}
          {tab==="Upload CSV"&&<UploadTab onLoad={loadMany}/>}
          {tab==="Results"&&<ResultsTab customers={customers} onClear={()=>setCustomers([])}/>}
        </div>
      </div>
    </>
  );
}
