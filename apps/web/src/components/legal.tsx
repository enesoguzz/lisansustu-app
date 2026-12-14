import { LEGAL } from "@/lib/site";

/** Veri sorumlusunun kimliği ve başvuru adresi; doldurulmadıysa bunu açıkça söyler. */
export function Controller() {
  if (!LEGAL.controller) {
    return (
      <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800 ring-2 ring-amber-200">
        Taslak: veri sorumlusunun adı ve iletişim bilgileri site herkese açılmadan önce eklenecek. Bu sürede taleplerini İletişim sayfasından iletebilirsin.
      </p>
    );
  }
  return (
    <ul>
      <li>
        <strong>Veri sorumlusu:</strong> {LEGAL.controller}
      </li>
      {LEGAL.address && (
        <li>
          <strong>Adres:</strong> {LEGAL.address}
        </li>
      )}
      {LEGAL.email && (
        <li>
          <strong>E-posta:</strong> <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>
        </li>
      )}
    </ul>
  );
}
