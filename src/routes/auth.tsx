import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBranding } from "@/hooks/use-site";
import { useMe } from "@/hooks/use-me";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Majd Attendance Compass" },
      { name: "description", content: "Sign in to the Majd International School attendance system." },
      { property: "og:title", content: "Sign in — Majd Attendance Compass" },
      { property: "og:description", content: "Sign in to the Majd International School attendance system." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: me, error: accessError } = useMe();
  const [accessDenied, setAccessDenied] = useState(false);
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);
  const { logoUrl, schoolName } = useBranding();

  useEffect(() => {
    if (!me) return;
    if (me.role) {
      navigate({ to: "/dashboard", replace: true });
      return;
    }
    setAccessDenied(true);
    setConfirmationEmail(null);
    setPassword("");
    void (async () => {
      await queryClient.cancelQueries();
      queryClient.clear();
      await supabase.auth.signOut();
    })();
  }, [me, navigate, queryClient]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "up") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin + "/auth",
            data: { full_name: name.trim() },
          },
        });
        if (error) throw error;
        if (!data.session) {
          setConfirmationEmail(email.trim());
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) {
          if (error.message.toLowerCase().includes("email not confirmed")) {
            setConfirmationEmail(email.trim());
            toast.error("Please confirm your email before signing in.");
            return;
          }
          throw error;
        }
      }
      await queryClient.invalidateQueries({ queryKey: ["me"] });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function resendConfirmation() {
    if (!confirmationEmail) return;
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: confirmationEmail,
        options: { emailRedirectTo: window.location.origin + "/auth" },
      });
      if (error) throw error;
      toast.success("A new confirmation email has been sent. Check your inbox and spam folder.");
    } catch (err) {
      toast.error((err as Error).message || "Could not resend the confirmation email.");
    } finally {
      setResending(false);
    }
  }

  async function google() {
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/auth" });
    if (result.error) { toast.error(result.error.message ?? "Google sign-in failed"); return; }
    if (result.redirected) return;
    await queryClient.invalidateQueries({ queryKey: ["me"] });
  }

  return (
    <div className="min-h-screen bg-[#F4F6F1] lg:grid lg:grid-cols-[1fr_0.9fr]">
      <aside className="relative hidden min-h-screen overflow-hidden bg-[#203B2C] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <img src={logoUrl} alt={schoolName} className="relative z-10 h-14 w-fit object-contain brightness-0 invert" />
        <div className="relative z-10 max-w-xl pb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D8C49A]">Staff portal</p>
          <h1 className="mt-5 font-display text-5xl font-semibold leading-tight">The work behind every school day.</h1>
          <p className="mt-6 max-w-md text-base leading-7 text-white/75">Attendance, student progress and family communication for the team at {schoolName}.</p>
        </div>
        <img src="/majd-school-entrance.jpg" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-20" />
        <div className="absolute inset-0 bg-[#203B2C]/65" />
        <p className="relative z-10 text-xs text-white/65">East Legon · Accra, Ghana</p>
      </aside>
      <div className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-8">
      <div className="w-full max-w-md rounded-xl border border-[#E0E6DC] bg-white p-6 shadow-[0_8px_30px_rgba(32,59,44,0.06)] sm:p-9">
        <div className="mb-6 flex items-center gap-3 lg:hidden">
          <img src={logoUrl} alt={schoolName} className="h-12 w-auto" />
          <span className="border-l pl-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Staff portal</span>
        </div>
        <img src={logoUrl} alt={schoolName} className="mx-auto hidden h-14 w-auto lg:block" />

        {accessDenied && (
          <p role="alert" className="mt-5 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            Access denied. Ask the school’s super admin to approve your exact email under Staff access, then sign in with that same email. This also applies to Google sign-in.
          </p>
        )}
        {accessError && (
          <p role="alert" className="mt-5 text-sm text-destructive">Could not verify staff approval. Please try again; access remains blocked.</p>
        )}

        {confirmationEmail ? (
          <div className="pt-6 text-center">
            <h1 className="mt-5 text-2xl font-bold">Check your email</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              We sent a confirmation link to <span className="font-semibold text-foreground">{confirmationEmail}</span>.
              Open the email and click the link to confirm your account before signing in.
            </p>
            <p className="mt-3 text-xs text-muted-foreground">
              If you don't see it, check your spam or junk folder.
            </p>
            <Button type="button" className="mt-6 w-full" onClick={resendConfirmation} disabled={resending}>
              {resending ? "Sending..." : "Resend confirmation email"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="mt-2 w-full"
              onClick={() => { setConfirmationEmail(null); setMode("in"); setPassword(""); }}
            >
              Back to sign in
            </Button>
          </div>
        ) : (
          <>
            <h1 className="mt-6 text-center text-2xl font-bold">{mode === "in" ? "Welcome back" : "Create your account"}</h1>
            <p className="mt-1 text-center text-sm text-muted-foreground">Majd Attendance Compass · staff only</p>
            <p className="mt-3 text-center text-sm text-muted-foreground">Use the exact email approved by the school’s super admin, including for Google sign-in.</p>

            <button
              type="button"
              onClick={google}
              className="mt-6 flex h-10 w-full items-center justify-center gap-2.5 rounded-md border border-[#747775] bg-[#FFFFFF] px-3 text-sm font-medium text-[#1F1F1F]"
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.160-4.070 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.950 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
              Continue with Google
            </button>

            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
              <div className="h-px flex-1 bg-border" /> or <div className="h-px flex-1 bg-border" />
            </div>

            <form onSubmit={submit} className="space-y-4">
              {mode === "up" && (
                <div className="space-y-1.5">
                  <Label htmlFor="name">Full name</Label>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Please wait..." : mode === "in" ? "Sign in" : "Sign up"}
              </Button>
            </form>
            <p className="mt-5 text-center text-sm text-muted-foreground">
              {mode === "in" ? "New here?" : "Already have an account?"}{" "}
              <button className="font-semibold text-primary underline-offset-4 hover:underline" onClick={() => setMode(mode === "in" ? "up" : "in")}>
                {mode === "in" ? "Create an account" : "Sign in"}
              </button>
            </p>
          </>
        )}
      </div>
      </div>
    </div>
  );
}
