import { apiError, requireApi } from "@/lib/auth";
import { buildReport } from "@/lib/report-data";
import { rangeDays } from "@/lib/report-types";

export const dynamic = "force-dynamic";

/** Data laporan lengkap (termasuk semua transaksi) untuk pratinjau, cetak, Excel & PDF. */
export async function GET(req: Request) {
  try {
    const session = await requireApi("reports");
    const days = rangeDays(new URL(req.url).searchParams.get("d"));
    return Response.json(await buildReport(days, session.name));
  } catch (e) {
    return apiError(e);
  }
}
