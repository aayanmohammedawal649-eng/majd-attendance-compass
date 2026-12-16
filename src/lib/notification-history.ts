import { supabase } from "@/integrations/supabase/client";

/** RLS authorizes the caller; returned rows prove the requested message was removed. */
export async function deleteHistoryMessage(id: string): Promise<void> {
  const { data, error } = await supabase.from("notifications").delete().eq("id", id).select("id");
  if (error) throw new Error("The message could not be deleted. Please try again.");
  if (data?.length !== 1 || data[0]?.id !== id) {
    throw new Error("The message was not deleted. It may already be removed, or your account may not have permission.");
  }
}