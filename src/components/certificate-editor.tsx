import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Props = { winner: { student_id: string; full_name: string; gender?: string }; start: string; end: string; schoolName: string; logoUrl: string; className?: string; period?: "week" | "month" };
type Layout = { x: number; y: number; size: number; shape: "circle" | "square"; reason: string };
const recognitionMessages = [
  `For demonstrating focus, respect, and determination throughout the term, while encouraging classmates and contributing positively to learning and school life every single day.`,
  `For showing responsibility, curiosity, and steady effort in lessons, and approaching new challenges with confidence, patience, and a genuine desire to improve continually.`,
  `For being a thoughtful classmate who listens carefully, works hard, follows school values, and helps create a welcoming classroom for everyone at school.`,
  `For displaying perseverance in learning, respect towards others, and a positive attitude that makes a meaningful difference within the whole school community today.`,
  `For taking pride in {{possessive}} work, participating enthusiastically, and showing consistent commitment to personal progress and the success of {{possessive}} classmates each day.`,
  `For demonstrating honesty, teamwork, and excellent effort, while treating teachers and fellow students with courtesy, fairness, and consideration in class and beyond, always.`,
  `For approaching each lesson with enthusiasm, asking thoughtful questions, and showing the determination needed to make steady and meaningful progress throughout the term.`,
  `For setting a positive example through responsible choices, helpful actions, respectful communication, and a willingness to learn from every new experience at school.`,
  `For showing impressive growth, staying committed to learning goals, and contributing thoughtful ideas that make classroom activities richer and more engaging for everyone.`,
  `For demonstrating kindness, self-discipline, and perseverance, while encouraging others and helping maintain a respectful and supportive learning environment at school each school day.`,
  `For consistently giving {{possessive}} best effort, welcoming feedback, and showing maturity, responsibility, and enthusiasm across classroom and school activities throughout the term daily.`,
  `For celebrating progress through dedication, cooperation, and respectful behaviour, while inspiring classmates to participate, improve, and achieve their best throughout the school year.`
];
const generateRecognitionMessage = (gender?: string) => {
  const value = (gender ?? "").trim().toLowerCase();
  const possessive = value === "boy" || value === "male" ? "his" : value === "girl" || value === "female" ? "her" : "their";
  const message = recognitionMessages[Math.floor(Math.random() * recognitionMessages.length)];
  return message.replace(/{{possessive}}/g, possessive);
};
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c] ?? c));

export function CertificateEditor({ winner, start, end, schoolName, logoUrl, className, period = "week" }: Props) {
  const awardTitle = period === "month" ? "Student of the Month" : "Student of the Week";
  const certificateNo = "MJD-" + winner.student_id.replace(/[^a-z0-9]/gi, "").slice(-6).toUpperCase().padStart(6, "0");
  const [open, setOpen] = useState(false);
  const [photo, setPhoto] = useState("");
  const [layout, setLayout] = useState<Layout>(() => {
    const fallback: Layout = { x: 80, y: 48, size: 120, shape: "circle", reason: generateRecognitionMessage(winner.gender) };
    if (typeof window === "undefined") return fallback;
    try { return { ...fallback, ...JSON.parse(localStorage.getItem("majd-cert-layout:" + winner.student_id) || "{}") }; } catch { return fallback; }
  });
  const [drag, setDrag] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const change = (patch: Partial<Layout>) => setLayout(v => ({ ...v, ...patch }));

  const upload = async (f?: File) => {
    if (!f) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type) || f.size > 8 * 1024 * 1024) { alert("Choose a JPG, PNG or WebP photo under 8 MB."); return; }
    try {
      const b = await createImageBitmap(f);
      const scale = Math.min(1, 1000 / Math.max(b.width, b.height));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(b.width * scale)); c.height = Math.max(1, Math.round(b.height * scale));
      const ctx = c.getContext("2d"); if (!ctx) throw new Error();
      ctx.drawImage(b, 0, 0, c.width, c.height); b.close();
      setPhoto(c.toDataURL("image/jpeg", .88));
    } catch { alert("Could not read that photo."); }
  };
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag || !stage.current) return;
    const r = stage.current.getBoundingClientRect();
    change({ x: Math.max(4, Math.min(88, 100 * (e.clientX-r.left)/r.width)), y: Math.max(4, Math.min(84, 100 * (e.clientY-r.top)/r.height)) });
  };
  const save = () => {
    try { localStorage.setItem("majd-cert-layout:" + winner.student_id, JSON.stringify(layout)); alert("Certificate layout saved on this device."); }
    catch { alert("Could not save layout."); }
  };
  const print = () => {
    const w = window.open("", "_blank", "width=1100,height=800");
    if (!w) { alert("Allow pop-ups to print."); return; }
    const portrait = photo ? '<img class="portrait" src="' + photo + '" style="left:' + layout.x + '%;top:' + layout.y + '%;width:' + layout.size + 'px;height:' + layout.size + 'px;border-radius:' + (layout.shape === "circle" ? "50%" : "8px") + '">' : "";
    const cls = className ? " • " + esc(className) : "";
    const issued = new Date().toLocaleDateString();
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(awardTitle)} — ${esc(winner.full_name)}</title><style>
      @page{size:A4 landscape;margin:8mm}
      *{box-sizing:border-box}
      body{margin:0;background:#fff;color:#20382f;font-family:Georgia,'Times New Roman',serif}
      .sheet{height:194mm;position:relative;overflow:hidden;border:3px solid #174536;outline:2px solid #c7a45f;outline-offset:-8px;background:radial-gradient(ellipse at 50% 45%,rgba(255,255,255,.98),rgba(250,247,237,.96) 68%,#f2ead8 100%);padding:10mm 22mm;text-align:center}
      .sheet:before{content:"";position:absolute;inset:7mm;border:1px solid #c7a45f;pointer-events:none;background:repeating-linear-gradient(135deg,transparent 0 13px,rgba(199,164,95,.035) 13px 14px)}
      .corner{position:absolute;width:37mm;height:37mm;border-color:#b18a45;border-style:double;border-width:3px;opacity:.95;z-index:1}.tl{top:4mm;left:4mm;border-right:0;border-bottom:0}.tr{top:4mm;right:4mm;border-left:0;border-bottom:0}.bl{bottom:4mm;left:4mm;border-right:0;border-top:0}.br{bottom:4mm;right:4mm;border-left:0;border-top:0}
      .topline{position:relative;z-index:1;font:700 8px Arial,sans-serif;letter-spacing:.42em;text-transform:uppercase;color:#98733b;margin:0 0 2px}
      .logo{position:relative;z-index:1;width:62px;height:46px;object-fit:contain;margin:0 auto 2px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.08))}
      .school{position:relative;z-index:1;font:700 9px Arial,sans-serif;letter-spacing:.32em;text-transform:uppercase;color:#174536}
      .rule{position:relative;z-index:1;width:110px;height:2px;background:linear-gradient(90deg,transparent,#b18a45,transparent);margin:7px auto 8px}
      .eyebrow{position:relative;z-index:1;font:700 8px Arial,sans-serif;letter-spacing:.34em;text-transform:uppercase;color:#98733b}
      h1{position:relative;z-index:1;font-size:34px;line-height:1.05;letter-spacing:.055em;text-transform:uppercase;color:#174536;margin:6px 0 5px;text-shadow:0 1px #fff}
      .award{position:relative;z-index:1;display:inline-block;border-top:1px solid #c7a45f;border-bottom:1px solid #c7a45f;padding:5px 24px;font:700 9px Arial,sans-serif;letter-spacing:.28em;text-transform:uppercase;color:#98733b;margin:0 0 8px}
      .present{position:relative;z-index:1;font:italic 14px Georgia,serif;color:#69746a;margin:0 0 4px}
      .student{position:relative;z-index:1;font-size:36px;font-weight:bold;color:#173f32;display:inline-block;min-width:55%;padding:2px 24px 7px;border-bottom:2px solid #b18a45;letter-spacing:.025em}
      .reason{position:relative;z-index:1;font-size:13px;line-height:1.5;max-width:650px;margin:10px auto 7px;color:#46564c}
      .meta{position:relative;z-index:1;font:9px Arial,sans-serif;letter-spacing:.09em;color:#748076;margin-top:6px;text-transform:uppercase}
      .footer{position:relative;z-index:1;display:flex;justify-content:space-between;gap:40px;margin:18px 42px 0;font:9px Arial,sans-serif;color:#344b40}
      .sign{width:205px;border-top:1px solid #a98548;padding-top:6px;font-weight:700;letter-spacing:.13em;text-transform:uppercase}
      .seal{position:absolute;right:18mm;bottom:13mm;width:29mm;height:29mm;border:3px double #b18a45;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#98733b;font:700 7px Arial,sans-serif;letter-spacing:.14em;text-align:center;transform:rotate(-12deg);background:radial-gradient(circle,#fffdf7 45%,#efe4ca 100%);box-shadow:0 2px 8px rgba(64,48,20,.12);z-index:3}
      .number{position:absolute;left:18mm;bottom:17mm;font:8px Arial,sans-serif;letter-spacing:.15em;color:#8b8067;z-index:2}
      .portrait{position:absolute;object-fit:cover;border:4px double #b18a45;box-shadow:0 4px 14px rgba(23,63,50,.2);z-index:4}
      @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
    </style></head><body><main class="sheet"><i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>
      <div class="topline">A tradition of excellence</div><img class="logo" src="${esc(logoUrl)}"><div class="school">${esc(schoolName)}</div><div class="rule"></div>
      <div class="eyebrow">Honouring outstanding achievement</div><h1>Certificate of Achievement</h1><div class="award">${esc(awardTitle)}</div>
      <p class="present">This distinction is proudly presented to</p><div class="student">${esc(winner.full_name)}</div>
      <p class="reason">${esc(layout.reason)}</p><div class="meta">Recognition period: ${esc(start)} – ${esc(end)}${cls}</div>
      <div class="footer"><div class="sign">Class Teacher</div><div class="sign">Head of School</div></div>
      <div class="number">CERTIFICATE ${esc(certificateNo)} &nbsp; • &nbsp; ISSUED ${esc(issued)}</div><div class="seal">MAJD<br>HONOURS</div>${portrait}
    </main><script>const a=[...document.images];Promise.all(a.map(i=>i.complete?Promise.resolve():new Promise(r=>{i.onload=r;i.onerror=r}))).then(()=>setTimeout(()=>{window.focus();window.print()},300));</script></body></html>`);
    w.document.close(); setOpen(false);
  };

  return <Dialog open={open} onOpenChange={setOpen}>
    <Button size="sm" variant="outline" onClick={() => { change({ reason: generateRecognitionMessage(winner.gender) }); setOpen(true); }}>Edit certificate</Button>
    <DialogContent className="max-h-[92vh] max-w-6xl overflow-y-auto">
      <DialogHeader><DialogTitle>Certificate studio — {winner.full_name}</DialogTitle><DialogDescription>Prepare a print-ready school award. Upload and position the student photo, then personalise the recognition message.</DialogDescription></DialogHeader>
      <div className="grid gap-5 xl:grid-cols-[1fr_270px]">
        <div>
          <div ref={stage} onPointerMove={move} onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)} className="relative mx-auto aspect-[1.414/1] w-full max-w-[820px] touch-none overflow-hidden border-[3px] border-[#174536] bg-[radial-gradient(ellipse_at_50%_45%,rgba(255,255,255,.98),rgba(250,247,237,.96)_68%,#f2ead8_100%)] p-5 text-center text-[#20382f] shadow-2xl outline outline-2 outline-offset-[-8px] outline-[#c7a45f]">
            <div className="pointer-events-none absolute inset-3 border border-[#c7a45f] bg-[repeating-linear-gradient(135deg,transparent_0_13px,rgba(199,164,95,.035)_13px_14px)]" />
            <div className="text-[8px] font-bold uppercase tracking-[0.34em] text-[#9a7438]">A tradition of excellence</div>
            <img src={logoUrl} alt="School logo" className="relative z-[1] mx-auto mt-1 h-11 max-w-16 object-contain drop-shadow-sm" />
            <div className="text-[9px] font-bold uppercase tracking-[0.25em] text-[#174536]">{schoolName}</div>
            <div className="mx-auto my-2 h-[2px] w-16 bg-[#b18a45]" />
            <div className="text-[8px] font-bold uppercase tracking-[0.25em] text-[#9a7438]">Honouring outstanding achievement</div>
            <h2 className="relative z-[1] mt-2 font-serif text-2xl font-bold uppercase tracking-widest text-[#174536]">Certificate of Achievement</h2>
            <div className="relative z-[1] mx-auto mt-1 inline-block border-y border-[#c7a45f] px-6 py-1 text-[9px] font-bold uppercase tracking-[0.25em] text-[#98733b]">{awardTitle}</div>
            <p className="mt-3 font-serif text-xs italic text-[#5b655c]">This distinction is proudly presented to</p>
            <div className="relative z-[1] mx-auto mt-1 max-w-[76%] border-b-2 border-[#b18a45] px-3 pb-2 font-serif text-2xl font-bold tracking-wide text-[#173f32]">{winner.full_name}</div>
            <p className="relative z-[1] mx-auto mt-3 max-w-[72%] whitespace-pre-wrap font-serif text-xs leading-relaxed text-[#46564c]">{layout.reason}</p>
            <div className="mt-2 text-[8px] text-[#66746a]">{start} – {end}{className ? " • " + className : ""}</div>
            <div className="absolute bottom-5 left-8 right-8 flex justify-between text-[8px] font-semibold uppercase tracking-wider text-[#344b40]"><span className="border-t border-[#9a7438] px-5 pt-1">Class Teacher</span><span className="border-t border-[#9a7438] px-5 pt-1">Head of School</span></div>
            <div className="absolute bottom-2 left-4 text-[7px] tracking-widest text-[#8b8067]">CERTIFICATE {certificateNo}</div>
            <div className="absolute bottom-4 right-5 z-20 flex h-14 w-14 rotate-[-12deg] items-center justify-center rounded-full border-[3px] border-double border-[#b18a45] bg-[radial-gradient(circle,#fffdf7_45%,#efe4ca_100%)] text-[6px] font-bold tracking-widest text-[#98733b] shadow-md">MAJD<br/>HONOURS</div>
            {photo && <img src={photo} alt="Student photo; drag to move" onPointerDown={e => { e.preventDefault(); setDrag(true); e.currentTarget.parentElement?.setPointerCapture(e.pointerId); }} style={{ left: layout.x + "%", top: layout.y + "%", width: layout.size/7.8 + "%", height: layout.size/7.8 + "%", borderRadius: layout.shape === "circle" ? "50%" : "8px" }} className="absolute z-10 cursor-move touch-none border-[3px] border-[#b18a45] object-cover shadow-lg" />}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Live A4 landscape preview. Drag the photo to reposition it.</p>
        </div>
        <div className="space-y-3 rounded-xl border bg-card p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Personalise award</div>
          <Button type="button" variant="outline" className="w-full" onClick={() => file.current?.click()}>{photo ? "Change student photo" : "Upload student photo"}</Button>
          <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={e => upload(e.target.files?.[0])} />
          {photo && <Button type="button" variant="ghost" size="sm" onClick={() => setPhoto("")}>Remove photo</Button>}
          <p className="text-xs text-muted-foreground">JPG, PNG or WebP · maximum 8 MB. The photo is included in this print only.</p>
          <label className="text-sm font-medium" htmlFor={"size-" + winner.student_id}>Photo size</label>
          <input id={"size-" + winner.student_id} type="range" min="72" max="210" value={layout.size} onChange={e => change({ size: Number(e.target.value) })} className="w-full accent-[#b18a45]" />
          <div className="flex gap-2"><Button type="button" size="sm" variant={layout.shape === "circle" ? "default" : "outline"} onClick={() => change({ shape: "circle" })}>Circle</Button><Button type="button" size="sm" variant={layout.shape === "square" ? "default" : "outline"} onClick={() => change({ shape: "square" })}>Square</Button></div>
          <div className="flex items-center justify-between gap-2"><label className="text-sm font-medium" htmlFor={"reason-" + winner.student_id}>Recognition message</label><Button type="button" size="sm" variant="outline" onClick={() => change({ reason: generateRecognitionMessage(winner.gender) })}>Generate new</Button></div>
          <textarea id={"reason-" + winner.student_id} value={layout.reason} onChange={e => change({ reason: e.target.value })} maxLength={450} rows={5} className="w-full rounded-md border bg-background p-2 text-sm" />
          <div className="rounded-lg bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">Certificate number: <strong className="text-foreground">{certificateNo}</strong><br/>Issue date is added automatically when printed.</div>
          <Button type="button" variant="outline" className="w-full" onClick={save}>Save layout on this device</Button>
          <Button type="button" className="w-full bg-[#174536] text-white hover:bg-[#12382c]" onClick={print}>Print / Save as PDF</Button>
          <p className="text-[11px] text-muted-foreground">Layout is saved in this browser only. Choose the photo again next time. Student photos are not uploaded to the school database.</p>
        </div>
      </div>
    </DialogContent>
  </Dialog>;
}
