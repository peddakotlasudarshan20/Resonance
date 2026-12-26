import { MemberPage } from "@/components/member-page";
import { PublicQueries } from "@/components/public-queries";

export default function Page() {
  return <div className="wrap max-w-[64rem] py-12"><PublicQueries><MemberPage signedIn={false} /></PublicQueries></div>;
}
