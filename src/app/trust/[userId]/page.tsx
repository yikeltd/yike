import type { Metadata } from "next";
import { getOrCreateTrustIdentity } from "@/lib/identity/service";
import { TrustPassportExperience } from "@/components/trust/trust-passport-experience";
import { createClient } from "@/lib/supabase/server";
import type { Property } from "@/types/database";
import type { ProfileType } from "@/lib/identity/types";

type Props = { params: Promise<{ userId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { userId } = await params;
  const passport = await getOrCreateTrustIdentity(userId);
  return {
    title: `${passport.fullName} | Trust profile | Yike`,
    description: `Public trust profile for ${passport.fullName} on Yike. Verification and scores reflect available platform records.`,
  };
}

export default async function TrustProfilePage({ params }: Props) {
  const { userId } = await params;
  const supabase = await createClient();
  let userListings: Property[] = [];
  let profileDefaults: Parameters<typeof getOrCreateTrustIdentity>[1];

  if (supabase) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, email, phone, avatar_url, agent_type, trust_score, created_at")
      .eq("id", userId)
      .maybeSingle();
    if (profile) {
      const agentType = profile.agent_type;
      const profileType: ProfileType =
        agentType === "agency" || agentType === "developer" ? agentType : "individual";
      profileDefaults = {
        fullName: profile.full_name ?? undefined,
        email: profile.email ?? undefined,
        phone: profile.phone ?? undefined,
        avatarUrl: profile.avatar_url ?? undefined,
        profileType,
        trustScore:
          profile.trust_score != null && Number.isFinite(Number(profile.trust_score))
            ? Math.round(Number(profile.trust_score))
            : undefined,
        memberSince: profile.created_at
          ? new Date(profile.created_at).getFullYear().toString()
          : undefined,
      };
    }
    const { data } = await supabase
      .from("properties")
      .select("*")
      .eq("agent_id", userId)
      .eq("status", "approved")
      .limit(6);
    if (data) userListings = data;
  }

  const passport = await getOrCreateTrustIdentity(userId, profileDefaults);

  return (
    <main>
      <TrustPassportExperience passport={passport} userListings={userListings} />
    </main>
  );
}