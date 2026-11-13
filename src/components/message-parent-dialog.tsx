import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Mail, MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { emailLink, SCHOOL_NAME, whatsappLink } from "@/lib/contact";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type MessageKind = "behaviour" | "absence" | "message";

export interface MessageRequest {
  studentId: string;
  studentName: string;
  kind: MessageKind;
  /** Identifies the incident/absence so the same parent is not messaged twice. */
  sourceKey?: string;
  guardianId?: string;
  subject: string;
  /** Builds the message text for a parent's name. */
  body: (parentName: string) => string;
}

export function MessageParentDialog({ request, onClose }: { request: MessageRequest | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [guardianId, setGuardianId] = useState<string>("");
  const [body, setBody] = useState("");

  const { data: links = [] } = useQuery({
    queryKey: ["student-guardians", request?.studentId],
    enabled: !!request,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("guardian_students")
        .select("relationship, guardians(id, full_name, whatsapp, email, preferred_method, consent)")
        .eq("student_id", request!.studentId);
      if (error) throw error;
      return (data ?? []).flatMap((l) => (l.guardians ? [{ ...l.guardians, relationship: l.relationship }] : []));
    },
  });

  const { data: already = [] } = useQuery({
    queryKey: ["notified", request?.kind, request?.sourceKey],
    enabled: !!request?.sourceKey,
    queryFn: async () =>
      (await supabase.from("notifications").select("guardian_id,channel,created_at").eq("kind", request!.kind).eq("source_key", request!.sourceKey!)).data ?? [],
  });

  const g = links.find((l) => l.id === guardianId);

  useEffect(() => {
    if (!request) return;
    const first = links.find((l) => l.id === request.guardianId) ?? links[0];
    setGuardianId(first?.id ?? "");
  }, [request, links]);

  useEffect(() => {
    if (request) setBody(request.body(g?.full_name ?? "Parent"));
  }, [request, g?.full_name]);

  async function record(channel: "whatsapp" | "email", recipient: string) {
    if (!request || !g) return;
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("notifications").insert({
      student_id: request.studentId,
      guardian_id: g.id,
      kind: request.kind,
      source_key: request.sourceKey ?? crypto.randomUUID(),
      channel,
      recipient,
      body: body.trim().slice(0, 2000),
      status: "opened",
      created_by: u.user?.id ?? "",
    });
    if (error && error.code !== "23505") toast.error(`Could not save to message history: ${error.message}`);
    qc.invalidateQueries({ queryKey: ["notifications"] });
    qc.invalidateQueries({ queryKey: ["notified"] });
    onClose();
  }

  const sentBefore = (channel: string) => already.find((a) => a.guardian_id === guardianId && a.channel === channel);
  const blocked = !g || !g.consent || !body.trim();

  return (
    <Dialog open={!!request} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Message parent — {request?.studentName}</DialogTitle>
          <DialogDescription>Read the message, then open WhatsApp or email. You press send there.</DialogDescription>
        </DialogHeader>

        {links.length === 0 ? (
          <p className="rounded-lg bg-muted p-4 text-sm">No parent is attached to {request?.studentName} yet. An admin can attach one on the Parents page.</p>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Send to</Label>
              <div className="flex flex-wrap gap-2">
                {links.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setGuardianId(l.id)}
                    className={`rounded-full border px-3 py-1.5 text-sm transition ${l.id === guardianId ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted"}`}
                  >
                    {l.full_name} <span className="opacity-75">({l.relationship})</span>
                  </button>
                ))}
              </div>
              {g && !g.consent && <p className="text-sm text-destructive">{g.full_name} has not agreed to receive school messages. An admin can update this on the Parents page.</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="msg-body">Message</Label>
              <Textarea id="msg-body" rows={9} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} />
            </div>
            {(sentBefore("whatsapp") || sentBefore("email")) && (
              <p className="text-sm text-warning-foreground rounded-lg bg-warning/20 p-3">This parent was already messaged about this. Only send again if the first message did not go through.</p>
            )}
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          {g?.email && (
            <Button asChild variant="outline" disabled={blocked} className={blocked ? "pointer-events-none opacity-50" : ""}>
              <a href={emailLink(g.email, `${request?.subject} — ${SCHOOL_NAME}`, body)} onClick={() => record("email", g.email!)}>
                <Mail className="h-4 w-4" /> Open email
              </a>
            </Button>
          )}
          {g?.whatsapp && (
            <Button asChild disabled={blocked} className={`bg-success text-success-foreground hover:bg-success/90 ${blocked ? "pointer-events-none opacity-50" : ""}`}>
              <a href={whatsappLink(g.whatsapp, body)} target="_blank" rel="noreferrer" onClick={() => record("whatsapp", g.whatsapp!)}>
                <MessageCircle className="h-4 w-4" /> Open WhatsApp
              </a>
            </Button>
          )}
          {g && !g.whatsapp && !g.email && <p className="text-sm text-muted-foreground">No WhatsApp number or email saved for this parent.</p>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
