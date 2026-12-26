import { redirect } from "next/navigation";

/** The link in an invitation. The dashboard already shows every invitation waiting for the signed-in address. */
export default async function Invite() {
  redirect("/app/organisations");
}
