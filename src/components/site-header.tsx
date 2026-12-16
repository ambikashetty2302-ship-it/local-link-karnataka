import { createClient } from "@/lib/supabase/server";
import { SiteHeaderClient, type NavbarUser } from "@/components/site-header-client";
import { connection } from "next/server";

export async function SiteHeader() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let navbarUser: NavbarUser | null = null;

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    const profileName =
      (profile && typeof profile.name === "string" && profile.name.trim()) ||
      (profile &&
        typeof profile.full_name === "string" &&
        profile.full_name.trim()) ||
      "";

    const metadataName =
      (typeof user.user_metadata?.full_name === "string" &&
        user.user_metadata.full_name.trim()) ||
      (typeof user.user_metadata?.name === "string" &&
        user.user_metadata.name.trim()) ||
      "";

    navbarUser = {
      id: user.id,
      name: profileName || metadataName || user.email || "Account",
    };
  }

  return <SiteHeaderClient user={navbarUser} />;
}

