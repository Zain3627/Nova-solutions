import { passFile } from "@/lib/nova-api";

// The report page itself (one HTML file), from the Nova API (which checks the club).
export async function GET(_req: Request, { params }: { params: Promise<{ reportId: string }> }) {
  const { reportId } = await params;
  if (!/^\d+$/.test(reportId)) return new Response("Not found", { status: 404 });
  return passFile(`/reports/${reportId}/file`);
}
