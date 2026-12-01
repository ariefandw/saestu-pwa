"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Child, InterventionLog, Measurement, Posyandu } from "@/types/schema";
import { getChildById } from "@/lib/services/children";
import { getMeasurementsByChild } from "@/lib/services/measurements";
import { getPosyanduById } from "@/lib/services/posyandu";
import { addIntervention, getInterventionsByChild } from "@/lib/services/interventions";
import { calculateAgeInMonths } from "@/lib/who-standards";
import ChildMedicalHistory from "@/components/medical/ChildMedicalHistory";
import {
  ArrowLeft,
  Baby,
  ClipboardCheck,
  MapPin,
  Plus,
  Siren,
  User,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Toast, ToastType } from "@/components/ui/Toast";

export default function PuskesmasChildDetailPage() {
  const params = useParams();
  const childId = params.id as string;
  const { userProfile } = useAuth();

  const [child, setChild] = useState<Child | null>(null);
  const [posyandu, setPosyandu] = useState<Posyandu | null>(null);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [interventions, setInterventions] = useState<InterventionLog[]>([]);
  const [loading, setLoading] = useState(true);

  const [type, setType] = useState<InterventionLog["type"]>("pmt");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const [toast, setToast] = useState<{
    message: string;
    type: ToastType;
    isVisible: boolean;
  }>({ message: "", type: "success", isVisible: false });

  const loadData = useCallback(async () => {
    if (!childId) return;
    try {
      const [childData, measList, intervList] = await Promise.all([
        getChildById(childId),
        getMeasurementsByChild(childId),
        getInterventionsByChild(childId),
      ]);

      setChild(childData);
      setMeasurements(
        measList.sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        )
      );
      setInterventions(intervList);

      if (childData?.posyanduId) {
        const posData = await getPosyanduById(childData.posyanduId);
        setPosyandu(posData);
      }
    } catch (error) {
      console.error("Gagal memuat detail kasus anak:", error);
      setToast({
        message: "Gagal memuat rekam medis balita.",
        type: "error",
        isVisible: true,
      });
    } finally {
      setLoading(false);
    }
  }, [childId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddIntervention = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!child || !userProfile || !notes.trim()) return;

    const puskesmasId = posyandu?.puskesmasId || userProfile.puskesmasId;
    if (!puskesmasId) {
      setToast({
        message: "ID Puskesmas tidak ditemukan.",
        type: "error",
        isVisible: true,
      });
      return;
    }

    setSaving(true);
    try {
      await addIntervention({
        childId: child.id,
        posyanduId: child.posyanduId,
        puskesmasId,
        type,
        notes: notes.trim(),
        date: new Date(),
        status: "pending",
        createdBy: userProfile.uid,
      });
      setNotes("");
      setToast({
        message: "Catatan intervensi berhasil disimpan.",
        type: "success",
        isVisible: true,
      });
      await loadData();
    } catch (error) {
      console.error(error);
      setToast({
        message: "Gagal menyimpan intervensi.",
        type: "error",
        isVisible: true,
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!child) {
    return (
      <div className="p-8 max-w-3xl mx-auto text-center space-y-4">
        <p className="text-slate-600 font-bold">Data balita tidak ditemukan.</p>
        <Link href="/puskesmas">
          <Button variant="outline">Kembali ke Dashboard</Button>
        </Link>
      </div>
    );
  }

  const ageMonths = calculateAgeInMonths(new Date(child.dob));

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 font-sans pb-24 max-w-5xl mx-auto">
      <Toast
        message={toast.message}
        type={toast.type}
        isVisible={toast.isVisible}
        onClose={() => setToast((prev) => ({ ...prev, isVisible: false }))}
      />

      <div className="flex items-center justify-between gap-4">
        <Link
          href="/puskesmas"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3.5 py-2 rounded-xl shadow-xs"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Dashboard Puskesmas
        </Link>
      </div>

      {/* Header Identitas Kasus */}
      <Card className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center font-black text-2xl shrink-0">
              {child.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900">
                  {child.name}
                </h1>
                {child.isStunted && (
                  <Badge variant="danger" className="text-[10px]">
                    STUNTING
                  </Badge>
                )}
                {child.isWasted && (
                  <Badge variant="warning" className="text-[10px]">
                    GIZI KURANG
                  </Badge>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-medium mt-1">
                <span className="inline-flex items-center gap-1">
                  <Baby className="w-3.5 h-3.5" /> {ageMonths} Bulan (
                  {child.gender === "L" ? "Laki-laki" : "Perempuan"})
                </span>
                <span className="inline-flex items-center gap-1">
                  <User className="w-3.5 h-3.5" /> {child.parentName}
                </span>
                {posyandu && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {posyandu.name}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              NIK
            </p>
            <p className="font-mono text-xs font-bold text-slate-700">
              {child.nik || "-"}
            </p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Rekam Medis & Kurva WHO */}
        <div className="lg:col-span-2">
          <ChildMedicalHistory child={child} measurements={measurements} />
        </div>

        {/* Log & Form Intervensi Puskesmas */}
        <div className="space-y-6">
          <Card className="p-5 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Siren className="w-5 h-5 text-rose-600" />
              <h2 className="text-base font-black text-slate-900">
                Catat Tindak Lanjut
              </h2>
            </div>

            <form onSubmit={handleAddIntervention} className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Jenis Intervensi
                </label>
                <select
                  value={type}
                  onChange={(e) =>
                    setType(e.target.value as InterventionLog["type"])
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800"
                >
                  <option value="pmt">Pemberian Makanan Tambahan (PMT)</option>
                  <option value="kunjungan">Kunjungan Rumah</option>
                  <option value="edukasi">Edukasi Gizi / MPASI</option>
                  <option value="rujukan">Rujukan Faskes / Dokter</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Catatan Klinis
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  required
                  placeholder="Instruksi PMT, jadwal kunjungan ulang, atau rujukan..."
                  className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800"
                />
              </div>
              <Button
                type="submit"
                disabled={saving}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl h-10 text-xs"
              >
                <Plus className="w-4 h-4 mr-1" />
                {saving ? "Menyimpan..." : "Simpan Intervensi"}
              </Button>
            </form>
          </Card>

          <Card className="p-5 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-black text-slate-900">
                Riwayat Intervensi ({interventions.length})
              </h3>
            </div>
            {interventions.length === 0 ? (
              <p className="text-xs text-slate-400">
                Belum ada catatan intervensi.
              </p>
            ) : (
              <div className="space-y-2.5">
                {interventions.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-[10px] uppercase">
                        {item.type}
                      </Badge>
                      <span className="text-[10px] text-slate-400">
                        {new Date(item.date).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {item.notes}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
