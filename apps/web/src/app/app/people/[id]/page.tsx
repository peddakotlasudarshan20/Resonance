"use client";

import { MemberPage } from "@/components/member-page";
import { useMe } from "@/lib/session";

export default function Person() {
  return <MemberPage signedIn myId={useMe().profile!.id} />;
}
