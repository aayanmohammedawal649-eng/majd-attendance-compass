-- Ensure parent contact records are inaccessible to unapproved staff.
-- Existing permissive role/teacher policies remain in place; this restrictive
-- policy additionally requires confirmed, approved staff access.
CREATE POLICY "current approved staff required"
ON public.parent_contacts
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (public.staff_has_access(auth.uid()))
WITH CHECK (public.staff_has_access(auth.uid()));
