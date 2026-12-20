import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe, type Role } from "@/hooks/use-me";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/manage")({
  head: () => ({ meta: [
    { title: "Manage school — Majd Attendance Compass" },
    { name: "description", content: "Manage classes, students and approved staff emails for Majd International School." },
    { property: "og:title", content: "Manage school — Majd Attendance Compass" },
    { property: "og:description", content: "School administration and super-admin-managed staff email approval." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Manage,
});

const NONE = "none";

function useSchool() {
  return useQuery({
    queryKey: ["school"],
    queryFn: async () => {
      const [c, s, p, r] = await Promise.all([
        supabase.from("classes").select("*").order("name"),
        supabase.from("students").select("*").order("full_name"),
        supabase.from("profiles").select("*").order("full_name"),
        supabase.from("user_roles").select("*"),
      ]);
      const roles = r.data ?? [];
      const users = (p.data ?? []).map((u) => {
        const list = roles.filter((x) => x.user_id === u.id).map((x) => x.role);
        const role: Role | null = list.includes("admin") || list.includes("super_admin") ? "admin" : list.includes("teacher") ? "teacher" : null;
        return { ...u, role };
      });
      return { classes: c.data ?? [], students: s.data ?? [], users };
    },
  });
}

function Manage() {
  const { data: me } = useMe();
  if (me && me.role !== "admin") return <p className="text-muted-foreground">Only admins can manage the school.</p>;
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Manage school</h1>
      <Tabs defaultValue="classes">
        <TabsList>
          <TabsTrigger value="classes">Classes</TabsTrigger>
          <TabsTrigger value="students">Students</TabsTrigger>
          <TabsTrigger value="users">Staff access</TabsTrigger>
        </TabsList>
        <TabsContent value="classes"><ClassesTab /></TabsContent>
        <TabsContent value="students"><StudentsTab /></TabsContent>
        <TabsContent value="users"><UsersTab /></TabsContent>
      </Tabs>
    </div>
  );
}

function ClassesTab() {
  const { data } = useSchool();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const teachers = (data?.users ?? []).filter((u) => u.role === "teacher" || u.role === "admin");
  const refresh = () => qc.invalidateQueries();

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("classes").insert({ name });
    if (error) { toast.error(error.message); return; }
    setName("");
    refresh();
  }

  return (
    <div className="mt-4 space-y-4">
      <form onSubmit={add} className="flex gap-2">
        <Input placeholder="e.g. Grade 5A" value={name} onChange={(e) => setName(e.target.value)} required className="max-w-xs bg-card" />
        <Button type="submit">Add class</Button>
      </form>
      <div className="rounded-xl border bg-card">
        {data?.classes.length === 0 && <p className="p-5 text-sm text-muted-foreground">No classes yet.</p>}
        {data?.classes.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3 last:border-b-0">
            <div>
              <p className="font-medium">{c.name}</p>
              <p className="text-xs text-muted-foreground">{data.students.filter((s) => s.class_id === c.id).length} students</p>
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={c.teacher_id ?? NONE}
                onValueChange={async (v) => {
                  const { error } = await supabase.from("classes").update({ teacher_id: v === NONE ? null : v }).eq("id", c.id);
                  if (error) toast.error(error.message); else refresh();
                }}
              >
                <SelectTrigger className="w-52"><SelectValue placeholder="Assign teacher" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>No teacher</SelectItem>
                  {teachers.map((t) => <SelectItem key={t.id} value={t.id}>{t.full_name || t.email}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button variant="ghost" size="sm" onClick={async () => {
                const confirmation = window.prompt(
                  `This will permanently delete the class "${c.name}" and may remove its linked student records. Type the class name to confirm:`
                );
                if (confirmation !== c.name) {
                  if (confirmation !== null) toast.error("Confirmation did not match. Nothing was deleted.");
                  return;
                }
                const { error } = await supabase.from("classes").delete().eq("id", c.id);
                if (error) { toast.error(`Could not delete class: ${error.message}`); return; }
                toast.success(`Class "${c.name}" deleted`);
                refresh();
              }}>Delete</Button>
            </div>
          </div>
        ))}
      </div>
      {teachers.length <= 1 && <p className="text-sm text-muted-foreground">Tip: add teachers' emails under “Staff access”. Once they sign up, you can assign them here.</p>}
    </div>
  );
}

function StudentsTab() {
  const winnerId = useStudentOfMonthWinnerId();
  const { data } = useSchool();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [classId, setClassId] = useState("");
  const [filter, setFilter] = useState("all");
  const refresh = () => qc.invalidateQueries();

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!classId) { toast.error("Choose a class"); return; }
    const names = name.split("\n").map((n) => n.trim()).filter(Boolean);
    const { error } = await supabase.from("students").insert(names.map((full_name) => ({ full_name, class_id: classId })));
    if (error) { toast.error(error.message); return; }
    toast.success(`Added ${names.length} student(s)`);
    setName("");
    refresh();
  }

  const list = (data?.students ?? []).filter((s) => filter === "all" || s.class_id === filter);

  return (
    <div className="mt-4 space-y-4">
      <form onSubmit={add} className="grid gap-2 rounded-xl border bg-card p-4 md:grid-cols-[1fr_auto_auto] md:items-start">
        <textarea
          placeholder={"Student names — one per line"}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          rows={3}
          className="rounded-md border bg-background px-3 py-2 text-sm"
        />
        <Select value={classId} onValueChange={setClassId}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Class" /></SelectTrigger>
          <SelectContent>{data?.classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
        </Select>
        <Button type="submit">Add students</Button>
      </form>

      <Select value={filter} onValueChange={setFilter}>
        <SelectTrigger className="w-56 bg-card"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All classes</SelectItem>
          {data?.classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
        </SelectContent>
      </Select>

      <div className="rounded-xl border bg-card">
        {list.length === 0 && <p className="p-5 text-sm text-muted-foreground">No students yet.</p>}
        {list.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3 last:border-b-0">
            <div>
              <p className="font-medium">{s.full_name}{winnerId === s.id && <VerificationTick kind="student" />}</p>
              <p className="text-xs text-muted-foreground">{data?.classes.find((c) => c.id === s.class_id)?.name}</p>
            </div>
            <div className="flex items-center gap-2">
              <ParentEmail studentId={s.id} name={s.full_name} value={s.parent_email} onSaved={refresh} />
              <Button variant="ghost" size="sm" onClick={async () => {
                const confirmation = window.prompt(
                  `This will permanently remove the student record for "${s.full_name}". Type the student's full name to confirm:`
                );
                if (confirmation !== s.full_name) {
                  if (confirmation !== null) toast.error("Confirmation did not match. Nothing was removed.");
                  return;
                }
                const { error } = await supabase.from("students").delete().eq("id", s.id);
                if (error) { toast.error(`Could not remove student: ${error.message}`); return; }
                toast.success(`Student "${s.full_name}" removed`);
                refresh();
              }}>Remove</Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ParentEmail({ studentId, name, value, onSaved }: { studentId: string; name: string; value: string | null; onSaved: () => void }) {
  const [v, setV] = useState(value ?? "");
  const dirty = v.trim().toLowerCase() !== (value ?? "");
  async function save() {
    const clean = v.trim().toLowerCase();
    if (clean && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) { toast.error("Enter a valid parent email address."); return; }
    const { error } = await supabase.from("students").update({ parent_email: clean || null }).eq("id", studentId);
    if (error) { toast.error(error.message); return; }
    toast.success(clean ? `Parent email saved for ${name}` : `Parent email removed for ${name}`);
    onSaved();
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }} className="flex items-center gap-2">
      <Input type="email" aria-label={`Parent email for ${name}`} placeholder="Parent email" value={v} onChange={(e) => setV(e.target.value)} className="h-9 w-56" />
      {dirty && <Button type="submit" size="sm">Save</Button>}
    </form>
  );
}

function UsersTab() {
  const { data } = useSchool();
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"teacher" | "admin">("teacher");
  const canEdit = !!me?.isSuperAdmin;
  const myEmail = me?.user.email?.toLowerCase();

  const { data: list = [] } = useQuery({
    queryKey: ["staff-access"],
    queryFn: async () => (await supabase.from("staff_access").select("*").order("email")).data ?? [],
  });

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) { toast.error("Enter a valid email address."); return; }
    const { error } = await supabase.from("staff_access").insert({ email: clean, role, added_by: me?.user.id ?? null });
    if (error) { toast.error(error.code === "23505" ? "That email is already on the list." : error.message); return; }
    toast.success(`${clean} can now sign in`);
    setEmail("");
    qc.invalidateQueries();
  }

  async function change(addr: string, next: "teacher" | "admin") {
    const { error } = await supabase.from("staff_access").update({ role: next }).eq("email", addr);
    if (error) toast.error(error.message); else { toast.success("Role updated"); qc.invalidateQueries(); }
  }

  async function remove(addr: string) {
    const confirmation = window.prompt(
      `This will revoke staff approval for ${addr}. Type the email address to confirm:`
    );
    if (confirmation !== addr) {
      if (confirmation !== null) toast.error("Confirmation did not match. Access was not changed.");
      return;
    }
    const { error } = await supabase.from("staff_access").delete().eq("email", addr);
    if (error) toast.error(`Could not revoke access: ${error.message}`);
    else { toast.success("Staff approval removed"); qc.invalidateQueries(); }
  }

  const signedUp = new Set((data?.users ?? []).map((u) => u.email.toLowerCase()));

  return (
    <div className="mt-4 space-y-4">
      <p className="text-sm text-muted-foreground">
        Only the super admin and staff with an exact approved email can use the website. The same list applies to email sign-in and Continue with Google. Email sign-ups must confirm their address first; removing approval also blocks existing sessions.
        {!canEdit && " Only the super admin can change this list."}
      </p>
      {canEdit && (
        <form onSubmit={add} className="flex flex-wrap gap-2 rounded-xl border bg-card p-4">
          <Input type="email" placeholder="teacher@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="max-w-xs" />
          <Select value={role} onValueChange={(v) => setRole(v as "teacher" | "admin")}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="teacher">Teacher</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
            </SelectContent>
          </Select>
          <Button type="submit">Approve email</Button>
        </form>
      )}
      <div className="rounded-xl border bg-card">
        {list.length === 0 && <p className="p-5 text-sm text-muted-foreground">No approved emails yet.</p>}
        {list.map((a) => {
          const isMe = a.email === myEmail;
          return (
            <div key={a.email} className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3 last:border-b-0">
              <div>
                <p className="font-medium">{a.email}{isMe && <span className="ml-2 text-xs font-semibold text-primary">You · Super admin</span>}</p>
                <p className="text-xs text-muted-foreground">{signedUp.has(a.email) ? "Signed up" : "Not signed up yet"}</p>
              </div>
              <div className="flex items-center gap-2">
                <Select value={a.role} disabled={!canEdit || isMe} onValueChange={(v) => change(a.email, v as "teacher" | "admin")}>
                  <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="teacher">Teacher</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
                {canEdit && !isMe && (
                  <Button variant="ghost" size="sm" onClick={() => remove(a.email)}>
                    Remove
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
