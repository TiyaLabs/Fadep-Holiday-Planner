"use client";

import { useRef, useState } from "react";
import { format } from "date-fns";
import { Download, Map, Wallet, ListChecks, MapPin } from "lucide-react";
import { useTripStore } from "@/lib/store";
import { EmptyTripNotice } from "@/components/EmptyTripNotice";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function ExportPage() {
  const { trips, activeTripId, profile } = useTripStore();
  const activeTrip = trips.find((t) => t.id === activeTripId);
  const reportRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);

  if (!activeTrip) {
    return <EmptyTripNotice sectionName="Ekspor PDF" />;
  }

  const totalExpenses = activeTrip.expenses.reduce(
    (acc, curr) => acc + curr.amount,
    0
  );

  async function handleExportPDF() {
    if (!reportRef.current || !activeTrip) return;
    setExporting(true);
    toast.info("Menyiapkan dokumen PDF...");
    try {
      const html2pdf = (await import("html2pdf.js")).default;
      await html2pdf()
        .set({
          margin: 10,
          filename: `Laporan_Liburan_${activeTrip.destination.replace(/\s+/g, "_")}.pdf`,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        })
        .from(reportRef.current)
        .save();
      toast.success("PDF berhasil diunduh.");
    } catch {
      toast.error("Gagal membuat PDF. Coba lagi.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="p-5 md:p-8 max-w-5xl mx-auto space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Ekspor Rencana PDF
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Unduh ringkasan jadwal dan anggaran kalian berdua untuk disimpan offline.
          </p>
        </div>
        <Button
          type="button"
          disabled={exporting}
          onClick={handleExportPDF}
          className="min-h-11 px-5 rounded-xl"
        >
          <Download className="mr-2 h-4 w-4" aria-hidden="true" />
          {exporting ? "Membuat PDF..." : "Unduh PDF"}
        </Button>
      </header>

      {/* Printable A4 Sheet (intentionally bright paper surface for print clarity) */}
      <div className="bg-white text-[#161B2E] p-6 sm:p-8 rounded-2xl border border-border overflow-auto">
        <div ref={reportRef} className="p-2 sm:p-4 space-y-7 max-w-3xl mx-auto">
          <div className="text-center border-b border-[#DFE6F2] pb-5">
            <p className="text-xs font-semibold text-[#BE185D] mb-1">
              {profile.partnerOne} &amp; {profile.partnerTwo}
            </p>
            <h2 className="font-heading text-3xl font-bold text-[#161B2E]">
              Liburan ke {activeTrip.destination}
            </h2>
            <p className="text-sm text-[#4A5568] mt-1 tabular-nums">
              {format(new Date(activeTrip.startDate), "dd MMMM yyyy")} -{" "}
              {format(new Date(activeTrip.endDate), "dd MMMM yyyy")}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 tabular-nums">
            <div className="bg-[#F5F7FC] p-4 rounded-xl border border-[#DFE6F2]">
              <div className="flex items-center gap-2 mb-2 text-[#1D4ED8]">
                <Wallet className="h-4 w-4" aria-hidden="true" />
                <h3 className="font-heading font-semibold text-sm">
                  Ringkasan Keuangan
                </h3>
              </div>
              <p className="text-sm">
                Target Anggaran:{" "}
                <strong>Rp {activeTrip.totalBudget.toLocaleString("id-ID")}</strong>
              </p>
              <p className="text-sm">
                Total Terpakai:{" "}
                <strong>Rp {totalExpenses.toLocaleString("id-ID")}</strong>
              </p>
              <p className="text-sm text-[#BE185D] mt-2 font-bold">
                Sisa: Rp {(activeTrip.totalBudget - totalExpenses).toLocaleString("id-ID")}
              </p>
            </div>

            <div className="bg-[#F5F7FC] p-4 rounded-xl border border-[#DFE6F2]">
              <div className="flex items-center gap-2 mb-2 text-[#BE185D]">
                <Map className="h-4 w-4" aria-hidden="true" />
                <h3 className="font-heading font-semibold text-sm">
                  Detail Perjalanan
                </h3>
              </div>
              <p className="text-sm">
                Peserta: <strong>{activeTrip.peopleCount} orang</strong>
              </p>
              <p className="text-sm">
                Transportasi: <strong>{activeTrip.transport}</strong>
              </p>
              <p className="text-sm">
                Destinasi tersimpan:{" "}
                <strong>{activeTrip.customDestinations?.length || 0} tempat</strong>
              </p>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-4 border-b border-[#DFE6F2] pb-2">
              <ListChecks className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />
              <h3 className="font-heading text-xl font-bold text-[#161B2E]">
                Jadwal Perjalanan
              </h3>
            </div>

            {activeTrip.itinerary.length === 0 ? (
              <p className="text-sm text-[#4A5568]">
                Belum ada jadwal harian yang disusun.
              </p>
            ) : (
              <div className="space-y-5">
                {activeTrip.itinerary.map((day, idx) => (
                  <div key={day.id} className="break-inside-avoid">
                    <h4 className="font-heading text-base font-bold text-[#1E40AF] bg-[#EFF6FF] px-3.5 py-2 rounded-t-xl border border-b-0 border-[#DFE6F2]">
                      Hari {idx + 1} ({format(new Date(day.date), "EEEE, dd MMM")})
                    </h4>
                    <div className="border border-[#DFE6F2] rounded-b-xl divide-y divide-[#DFE6F2]">
                      {day.activities.length === 0 ? (
                        <p className="p-4 text-sm text-[#4A5568]">
                          Belum ada aktivitas.
                        </p>
                      ) : (
                        day.activities.map((activity) => (
                          <div key={activity.id} className="p-3.5 flex gap-4">
                            <div className="w-28 shrink-0 font-bold text-sm text-[#161B2E] tabular-nums">
                              {activity.time}
                              {activity.endTime ? ` - ${activity.endTime}` : ""}
                            </div>
                            <div className="space-y-0.5">
                              <p className="font-semibold text-sm text-[#161B2E]">
                                {activity.title}
                              </p>
                              {activity.location && (
                                <p className="text-xs text-[#BE185D] flex items-center gap-1">
                                  <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  {activity.location}
                                </p>
                              )}
                              {activity.description && (
                                <p className="text-xs text-[#4A5568]">
                                  {activity.description}
                                </p>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
