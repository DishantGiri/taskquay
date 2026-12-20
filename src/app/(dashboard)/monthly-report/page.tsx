import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/permissions";
import { reportPeople } from "@/lib/reports/people";
import { MonthlyReportClient } from "@/components/dashboard/monthly-report-client";

export const metadata: Metadata = { title: "Monthly Report" };

export default async function MonthlyReportPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?reauth=1");
  return <MonthlyReportClient people={await reportPeople(user)} />;
}
