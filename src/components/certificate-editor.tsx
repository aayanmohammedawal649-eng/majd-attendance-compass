import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Props = { winner: { student_id: string; full_name: string }; start: string; end: string; schoolName: string; logoUrl: string; className?: string; period?: "week" | "month" };
type Layout = { x: number; y: number; size: number; shape: "circle" | "square"; reason: string };
const defaultReason = "This student has shown commitment to learning, positive behaviour, respect for others and a thoughtful contribution to our school community.";
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c] ?? c));

export function CertificateEditor({ winner, start, end, schoolName, logoUrl, className, period = "week" }: Props) {
  const awardTitle = period === "month" ? "Student of the Month" : "Student of the Week";
  const [open, setOpen] = useState(false);
  const [photo, setPhoto] = useState("");
  const [layout, setLayout] = useState<Layout>(() => {
    const fallback: Layout = { x: 50, y: 50, size: 120, shape: "circle", reason: defaultReason };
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
      const scale = Math.min(1, 850 / Math.max(b.width, b.height));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(b.width * scale)); c.height = Math.max(1, Math.round(b.height * scale));
      const ctx = c.getContext("2d"); if (!ctx) throw new Error();
      ctx.drawImage(b, 0, 0, c.width, c.height); b.close();
      setPhoto(c.toDataURL("image/jpeg", .82));
    } catch { alert("Could not read that photo."); }
  };
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag || !stage.current) return;
    const r = stage.current.getBoundingClientRect();
    change({ x: Math.max(5, Math.min(95, 100 * (e.clientX-r.left)/r.width)), y: Math.max(5, Math.min(95, 100 * (e.clientY-r.top)/r.height)) });
  };
  const save = () => {
    try { localStorage.setItem("majd-cert-layout:" + winner.student_id, JSON.stringify(layout)); alert("Layout saved on this device."); }
    catch { alert("Could not save layout."); }
  };
  const print = () => {
    const w = window.open("", "_blank", "width=1100,height=800");
    if (!w) { alert("Allow pop-ups to print."); return; }
    const portrait = photo ? '<img class="portrait" src="' + photo + '" style="left:' + layout.x + '%;top:' + layout.y + '%;width:' + layout.size + 'px;height:' + layout.size + 'px;border-radius:' + (layout.shape === "circle" ? "50%" : "10px") + '">' : "";
    const cls = className ? " • Class: " + esc(className) : "";
    w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Certificate</title><style>@page{size:A4 landscape;margin:12mm}*{box-sizing:border-box}body{margin:0;color:#182b38;font-family:Georgia,serif}.sheet{height:186mm;position:relative;overflow:hidden;border:10px double #b08a45;outline:1px solid #17384a;outline-offset:-13px;background:radial-gradient(ellipse at center,#fffefa 0%,#f8f5ec 100%);padding:15mm 22mm;text-align:center;box-shadow:inset 0 0 0 1px #d9c79f}.logo{width:82px;height:62px;object-fit:contain;margin:7px auto}.gold{color:#9a763b;font:700 10px Arial;letter-spacing:.24em;text-transform:uppercase}h1{color:#17384a;font:700 34px Georgia,serif;letter-spacing:.07em;text-transform:uppercase;margin:12px 0 8px}.student{font-size:38px;font-weight:bold;color:#17384a;border-bottom:2px solid #c8ad78;padding:10px 12px;display:inline-block;min-width:55%;letter-spacing:.02em}.reason{font-size:16px;line-height:1.65;max-width:680px;margin:20px auto;color:#344654}.meta{font:12px Arial;color:#667;margin-top:12px}.footer{display:flex;justify-content:space-between;margin:31px 25px 0;font:11px Arial;color:#344654}.sign{width:220px;border-top:1px solid #9a763b;padding-top:8px;font-weight:700;letter-spacing:.04em}.portrait{position:absolute;object-fit:cover;border:4px solid #b08a45}</style></head><body><main class="sheet"><div class="gold">Proudly presented by</div><img class="logo" src="' + esc(logoUrl) + '"><div class="gold">' + esc(schoolName) + '</div><h1>Certificate of Achievement</h1><div class="gold">' + esc(awardTitle) + '</div><p>This certificate is proudly awarded to</p><div class="student">' + esc(winner.full_name) + '</div><p class="reason">' + esc(layout.reason) + '</p><div class="meta">Recognition period: ' + esc(start) + ' – ' + esc(end) + cls + '</div><div class="footer"><div class="sign">Class Teacher</div><div class="sign">Head of School</div></div>' + portrait + '</main><script>const a=[...document.images];Promise.all(a.map(i=>i.complete?Promise.resolve():new Promise(r=>{i.onload=r;i.onerror=r}))).then(()=>setTimeout(()=>{window.focus();window.print()},250));</script></body></html>');
    w.document.close(); setOpen(false);
  };

  return <Dialog open={open} onOpenChange={setOpen}>
    <Button size="sm" variant="outline" onClick={() => setOpen(true)}>Edit certificate</Button>
    <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto">
      <DialogHeader><DialogTitle>Certificate — {winner.full_name}</DialogTitle><DialogDescription>Upload a photo, drag it into place, and explain why the student deserves the award.</DialogDescription></DialogHeader>
      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <div>
          <div ref={stage} onPointerMove={move} onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)} className="relative mx-auto aspect-[1.414/1] w-full max-w-[720px] touch-none overflow-hidden border-[8px] border-double border-amber-700 bg-[radial-gradient(ellipse_at_center,#fffefa_0%,#f8f5ec_100%)] p-5 text-center text-slate-800 shadow-xl ring-1 ring-inset ring-[#17384a]/30">
            <div className="text-[9px] uppercase tracking-widest text-amber-800">Proudly presented by</div>
            <img src={logoUrl} alt="School logo" className="mx-auto h-10 max-w-16 object-contain" />
            <div className="text-[9px] uppercase tracking-widest text-amber-800">{schoolName}</div>
            <h2 className="mt-3 font-serif text-2xl font-bold uppercase tracking-widest text-[#17384a]">Certificate of Achievement</h2>
            <div className="text-[9px] uppercase tracking-widest text-amber-800">{awardTitle}</div>
            <p className="mt-3 text-xs">This certificate is proudly awarded to</p>
            <div className="mx-auto mt-1 max-w-[80%] border-b border-amber-300 pb-1 font-serif text-xl font-bold">{winner.full_name}</div>
            <p className="mx-auto mt-3 max-w-[75%] whitespace-pre-wrap text-xs">{layout.reason}</p>
            <div className="mt-2 text-[9px]">{start} – {end}{className ? " • " + className : ""}</div>
            <div className="absolute bottom-5 left-8 right-8 flex justify-between text-[9px]"><span className="border-t px-5 pt-1">Class Teacher</span><span className="border-t px-5 pt-1">Head of School</span></div>
            {photo && <img src={photo} alt="Student photo; drag to move" onPointerDown={e => { e.preventDefault(); setDrag(true); e.currentTarget.parentElement?.setPointerCapture(e.pointerId); }} style={{ left: layout.x + "%", top: layout.y + "%", width: layout.size/6.5 + "%", height: layout.size/6.5 + "%", borderRadius: layout.shape === "circle" ? "50%" : "10px" }} className="absolute z-10 cursor-move touch-none border-2 border-amber-700 object-cover" />}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Drag the photo to any position.</p>
        </div>
        <div className="space-y-4">
          <Button type="button" variant="outline" className="w-full" onClick={() => file.current?.click()}>{photo ? "Change photo" : "Upload student photo"}</Button>
          <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={e => upload(e.target.files?.[0])} />
          {photo && <Button type="button" variant="ghost" size="sm" onClick={() => setPhoto("")}>Remove photo</Button>}
          <p className="text-xs text-muted-foreground">Photo is used for this print only, not stored in the school database.</p>
          <label className="text-sm font-medium" htmlFor={"size-" + winner.student_id}>Photo size</label>
          <input id={"size-" + winner.student_id} type="range" min="72" max="210" value={layout.size} onChange={e => change({ size: Number(e.target.value) })} className="w-full" />
          <div className="flex gap-2"><Button type="button" size="sm" variant={layout.shape === "circle" ? "default" : "outline"} onClick={() => change({ shape: "circle" })}>Circle</Button><Button type="button" size="sm" variant={layout.shape === "square" ? "default" : "outline"} onClick={() => change({ shape: "square" })}>Square</Button></div>
          <label className="text-sm font-medium" htmlFor={"reason-" + winner.student_id}>Why this student deserves it</label>
          <textarea id={"reason-" + winner.student_id} value={layout.reason} onChange={e => change({ reason: e.target.value })} maxLength={450} rows={5} className="w-full rounded-md border bg-background p-2 text-sm" />
          <Button type="button" variant="outline" className="w-full" onClick={save}>Save layout on this device</Button>
          <Button type="button" className="w-full" onClick={print}>Print certificate</Button>
          <p className="text-xs text-muted-foreground">Layout is saved on this browser only. Select the photo again next time. Shared photo storage needs secure database permissions.</p>
        </div>
      </div>
    </DialogContent>
  </Dialog>;
}
