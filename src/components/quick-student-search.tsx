import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { studentSearchOptions } from "@/lib/student-search";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { VerificationTick, useStudentOfMonthWinnerId } from "@/components/verification-tick";

export function QuickStudentSearch() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const term = name.trim();
  const winnerId = useStudentOfMonthWinnerId();
  const { data, isFetching, error, refetch } = useQuery({ ...studentSearchOptions(name), enabled: open && term.length >= 2 });

  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) setName("");
  }

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  return (
    <>
      <Button variant="outline" onClick={() => changeOpen(true)} aria-keyshortcuts="Control+k Meta+k">
        Find student <span className="ml-3 hidden text-xs text-muted-foreground sm:inline" aria-hidden="true">Ctrl / Cmd K</span>
      </Button>
      <Dialog open={open} onOpenChange={changeOpen}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-xl">
          <DialogHeader>
            <DialogTitle>Quick student search</DialogTitle>
            <DialogDescription>Find a student by name, then open their class. You only see students you have access to.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="quick-student-name">Student name</Label>
            <Input id="quick-student-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} placeholder="Type at least 2 letters…" autoComplete="off" />
          </div>
          <div aria-live="polite" aria-busy={isFetching}>
            {term.length < 2 ? <p className="text-sm text-muted-foreground">Type at least 2 letters to search.</p>
              : error ? <div role="alert" className="space-y-3"><p className="text-sm text-destructive">Student search is unavailable. Please try again.</p><Button variant="outline" size="sm" onClick={() => void refetch()}>Try again</Button></div>
              : isFetching ? <p className="text-sm text-muted-foreground">Searching students…</p>
              : !data?.students.length ? <p className="text-sm text-muted-foreground">No students match “{term}”. Try another name.</p>
              : <>
                <p className="mb-3 text-sm text-muted-foreground">{data.students.length} {data.students.length === 1 ? "student" : "students"} found{data.hasMore ? " · More matches available; type more of the name." : "."}</p>
                <ul aria-label="Matching students" className="max-h-[45vh] overflow-y-auto rounded-md border divide-y">
                  {data.students.map((student) => (
                    <li key={student.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
                      <div className="min-w-0 flex-1"><p className="break-words font-medium">{student.full_name}{winnerId === student.id && <VerificationTick kind="student" />}</p><p className="text-sm text-muted-foreground">{student.classes?.name ?? "Class"}</p></div>
                      <div className="flex shrink-0 gap-3 text-sm">
                        <Link to="/attendance" search={{ classId: student.class_id }} onClick={() => changeOpen(false)} aria-label={`Attendance for ${student.full_name}, ${student.classes?.name ?? "class"}`} className="font-medium underline underline-offset-4">Attendance</Link>
                        <Link to="/behaviour" search={{ classId: student.class_id }} onClick={() => changeOpen(false)} aria-label={`Behaviour for ${student.full_name}, ${student.classes?.name ?? "class"}`} className="font-medium underline underline-offset-4">Behaviour</Link>
                      </div>
                    </li>
                  ))}
                </ul>
              </>}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}