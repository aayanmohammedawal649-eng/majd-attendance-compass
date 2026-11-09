import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe, type Role } from "@/hooks/use-me";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/manage")({
  head: () => ({ meta: [{ title: "Manage school — Majd Attendance" }] }),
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
        const list = roles.filter((x) => x.user_id === u.id).map((x) => x.role as Role);
        return { ...u, role: (list.includes("admin") ? "admin" : list.includes("teacher") ? "teacher" : "parent") as Role };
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
          <TabsTrigger value="users">People & roles</TabsTrigger>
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
      <div className="rounded-2xl border bg-card">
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
              <Button variant="ghost" size="icon" aria-label="Delete class" onClick={async () => {
                if (!confirm(`Delete ${c.name} and all its students?`)) return;
                await supabase.from("classes").delete().eq("id", c.id);
                refresh();
              }}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
        ))}
      </div>
      {teachers.length <= 1 && <p className="text-sm text-muted-foreground">Tip: make someone a teacher in “People & roles” to assign them here.</p>}
    </div>
  );
}

function StudentsTab() {
  const { data } = useSchool();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [classId, setClassId] = useState("");
  const [filter, setFilter] = useState("all");
  const parents = (data?.users ?? []).filter((u) => u.role === "parent");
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
      <form onSubmit={add} className="grid gap-2 rounded-2xl border bg-card p-4 md:grid-cols-[1fr_auto_auto] md:items-start">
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

      <div className="rounded-2xl border bg-card">
        {list.length === 0 && <p className="p-5 text-sm text-muted-foreground">No students yet.</p>}
        {list.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3 last:border-b-0">
            <div>
              <p className="font-medium">{s.full_name}</p>
              <p className="text-xs text-muted-foreground">{data?.classes.find((c) => c.id === s.class_id)?.name}</p>
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={s.parent_id ?? NONE}
                onValueChange={async (v) => {
                  const { error } = await supabase.from("students").update({ parent_id: v === NONE ? null : v }).eq("id", s.id);
                  if (error) toast.error(error.message); else refresh();
                }}
              >
                <SelectTrigger className="w-52"><SelectValue placeholder="Link parent" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>No parent linked</SelectItem>
                  {parents.map((p) => <SelectItem key={p.id} value={p.id}>{p.full_name || p.email}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button variant="ghost" size="icon" aria-label="Remove student" onClick={async () => {
                if (!confirm(`Remove ${s.full_name}?`)) return;
                await supabase.from("students").delete().eq("id", s.id);
                refresh();
              }}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function UsersTab() {
  const { data } = useSchool();
  const { data: me } = useMe();
  const qc = useQueryClient();

  async function setRole(userId: string, role: Role) {
    const del = await supabase.from("user_roles").delete().eq("user_id", userId);
    if (del.error) { toast.error(del.error.message); return; }
    const { error } = await supabase.from("user_roles").insert({ user_id: userId, role });
    if (error) { toast.error(error.message); return; }
    toast.success("Role updated");
    qc.invalidateQueries();
  }

  return (
    <div className="mt-4 space-y-3">
      <p className="text-sm text-muted-foreground">Everyone who signs up starts as a parent. Change their role here.</p>
      <div className="rounded-2xl border bg-card">
        {data?.users.map((u) => (
          <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3 last:border-b-0">
            <div>
              <p className="font-medium">{u.full_name || "—"}</p>
              <p className="text-xs text-muted-foreground">{u.email}</p>
            </div>
            <Select value={u.role} disabled={u.id === me?.user.id} onValueChange={(v) => setRole(u.id, v as Role)}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="teacher">Teacher</SelectItem>
                <SelectItem value="parent">Parent</SelectItem>
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>
    </div>
  );
}
