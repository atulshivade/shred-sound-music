import { redirect } from "next/navigation";

/** Old bookmark target; challenges are now created in a dialog. */
export default function NewChallengePage() {
  redirect("/admin/challenges?create=1");
}
