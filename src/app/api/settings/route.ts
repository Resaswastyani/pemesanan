import { apiError, HttpError, requireApi } from "@/lib/auth";
import { q } from "@/lib/db";

export async function PUT(req: Request) {
  try {
    await requireApi("settings");
    const { store, pricing } = await req.json();
    if (pricing) {
      const tax = Number(pricing.tax_rate), svc = Number(pricing.service_rate);
      if (!(tax >= 0 && tax <= 30 && svc >= 0 && svc <= 30)) throw new HttpError(400, "Persentase pajak/service 0 sampai 30%");
      await q("INSERT INTO settings (key,value) VALUES ('pricing',$1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value", [
        JSON.stringify({ tax_rate: tax, service_rate: svc }),
      ]);
    }
    if (store) {
      await q("INSERT INTO settings (key,value) VALUES ('store',$1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value", [
        JSON.stringify(store),
      ]);
    }
    return Response.json({ ok: true });
  } catch (e) {
    return apiError(e);
  }
}
