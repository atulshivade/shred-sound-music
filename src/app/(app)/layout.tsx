import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

/**
 * Authenticated area. Anonymous visitors are bounced to /sign-in. The two
 * audiences get deliberately different shells: the dark, phone-style student
 * app lives in `(student)/layout.tsx`, the teacher studio in
 * `admin/layout.tsx`.
 */
export default async function AppShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) {
    // /start sends teachers to /admin and students to /challenges once they are
    // signed in. Hard-coding /feed here sent teachers who followed an admin link
    // to the student app after logging in.
    redirect("/sign-in?callbackUrl=/start");
  }
  return <>{children}</>;
}
