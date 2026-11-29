import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ServiceNoticeBanner } from "@/components/service-notice-banner";
import { TeacherTopbar } from "@/components/teacher/teacher-topbar";
import { TeacherNav } from "@/components/teacher/teacher-nav";
import { getTeacherNotifications } from "@/lib/teacher-data";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Defence in depth — middleware also blocks, but server components must
  // never trust the URL alone.
  const session = await auth();
  if (!session?.user) redirect("/sign-in?callbackUrl=/admin");
  if (session.user.role !== "ADMIN") redirect("/feed");
  const notifications = await getTeacherNotifications();
  return (
    <div className="teacher-app teacher-bg min-h-dvh">
      <TeacherTopbar
        name={session.user.name ?? "Teacher"}
        email={session.user.email ?? ""}
        notifications={notifications}
      />
      <ServiceNoticeBanner role={session.user.role} />
      <main className="mx-auto w-full max-w-3xl px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
        {children}
      </main>
      <TeacherNav />
    </div>
  );
}
