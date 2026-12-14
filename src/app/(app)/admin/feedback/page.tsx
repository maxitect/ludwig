import { AdminShell } from "@/components/admin/admin-parts";
import { adminMetadata } from "@/components/admin/admit";
import { FeedbackReports } from "@/components/admin/feedback";

export const generateMetadata = adminMetadata;

export default function FeedbackAdminPage({
  searchParams,
}: Pick<PageProps<"/admin/feedback">, "searchParams">) {
  return (
    <AdminShell current="/admin/feedback" heading="Feedback">
      <Load searchParams={searchParams} />
    </AdminShell>
  );
}

async function Load({
  searchParams,
}: Pick<PageProps<"/admin/feedback">, "searchParams">) {
  const { subject, reason } = await searchParams;
  return <FeedbackReports subject={subject} reason={reason} />;
}
