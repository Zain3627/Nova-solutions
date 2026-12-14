import { passFile } from "@/lib/nova-api";

// Team picture n (1-3) of a match, from the Nova API (which checks the club).
export async function GET(_req: Request, { params }: { params: Promise<{ uploadId: string; n: string }> }) {
  const { uploadId, n } = await params;
  if (!/^\d+$/.test(uploadId) || !/^[1-3]$/.test(n)) return new Response("Not found", { status: 404 });
  return passFile(`/uploads/${uploadId}/frames/${n}`);
}
