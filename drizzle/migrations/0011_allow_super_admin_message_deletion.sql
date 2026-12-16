GRANT DELETE ON TABLE public.notifications TO authenticated;
CREATE POLICY "super admins delete message history"
ON public.notifications
FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'::public.app_role));