import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BUILTIN_IMAGES } from "@/lib/site-images";
import { cn } from "@/lib/utils";

export const ONBOARDING_KEY = "mac-onboarding-done";

const steps = [
  { title: "Welcome to Majd Attendance Compass", text: "The staff platform of Majd International School — built for the way our teachers really work.", image: BUILTIN_IMAGES["builtin/slide-1.jpg"] },
  { title: "Simplify attendance and school management", text: "Mark every lesson in seconds, record behaviour, and see the whole school at a glance.", image: BUILTIN_IMAGES["builtin/slide-2.jpg"] },
  { title: "Connect teachers, parents and administrators", text: "Prepare parent messages, share announcements and keep everyone on the same page.", image: BUILTIN_IMAGES["builtin/slide-3.jpg"] },
];

/** Three onboarding slides shown before first sign-in. */
export function Onboarding({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const last = i === steps.length - 1;
  const step = steps[i]!;
  const move = (d: 1 | -1) => { setDir(d); setI((x) => x + d); };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background p-4" role="dialog" aria-modal="true" aria-label="Welcome tour">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border bg-card shadow-soft md:grid-cols-2">
        <div className="relative h-56 overflow-hidden md:h-auto">
          <img key={step.image} src={step.image} alt="" className="h-full w-full object-cover animate-in fade-in zoom-in-95 duration-700" />
        </div>
        <div className="flex flex-col p-8 md:p-10">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Step {i + 1} of {steps.length}</p>
            {!last && <button type="button" onClick={onDone} className="text-sm font-medium text-muted-foreground hover:text-foreground">Skip</button>}
          </div>
          <div key={i} className={cn("mt-8 flex-1 animate-in fade-in duration-500", dir === 1 ? "slide-in-from-right-6" : "slide-in-from-left-6")}>
            <h2 className="text-3xl font-bold leading-tight">{step.title}</h2>
            <p className="mt-4 text-muted-foreground">{step.text}</p>
          </div>
          <div className="mt-8 flex gap-2">
            {steps.map((_, k) => <span key={k} className={cn("h-1.5 rounded-full transition-all", k === i ? "w-8 bg-primary" : "w-3 bg-muted")} />)}
          </div>
          <div className="mt-6 flex items-center justify-between gap-3">
            <Button variant="ghost" onClick={() => move(-1)} disabled={i === 0}><ArrowLeft className="h-4 w-4" /> Back</Button>
            {last
              ? <Button onClick={onDone}>Get started <ArrowRight className="h-4 w-4" /></Button>
              : <Button onClick={() => move(1)}>Next <ArrowRight className="h-4 w-4" /></Button>}
          </div>
        </div>
      </div>
    </div>
  );
}
