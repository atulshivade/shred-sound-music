import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";

/** Post-sign-in landing: teachers go to their studio, students to their app. */
export default async function StartPage() {
  const { user } = await requireUser();
  redirect(user.role === "ADMIN" ? "/admin" : "/challenges");
}
