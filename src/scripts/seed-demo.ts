import "dotenv/config";
import { db, pool } from "@/db";
import {
  puskesmas,
  posyandus,
  users,
  children,
  measurements,
  masterFoods,
  interventions,
} from "@/db/schema";
import { hashPassword } from "@/lib/auth";

async function seed() {
  console.log("==================================================================");
  console.log("🚀 MEMULAI RESET & SEEDING DEMO SAESTU (POSTGRESQL + DRIZZLE)...");
  console.log("==================================================================");

  // 0. BERSIHKAN DATA SEBELUMNYA (urutan anak -> induk agar aman terhadap FK)
  console.log("🧹 Membersihkan tabel...");
  await db.delete(interventions);
  await db.delete(measurements);
  await db.delete(children);
  await db.delete(masterFoods);
  await db.delete(users);
  await db.delete(posyandus);
  await db.delete(puskesmas);

  const defaultPassword = "password123";
  const passwordHash = await hashPassword(defaultPassword);
  const now = new Date();

  // 1. DATA PUSKESMAS
  console.log("🏥 1. Membuat Data Puskesmas (2 Unit)...");
  const pusk1Id = "pusk-sukajadi-01";
  const pusk2Id = "pusk-coblong-02";

  await db.insert(puskesmas).values([
    {
      id: pusk1Id,
      name: "Puskesmas Sukajadi Terpadu",
      district: "Sukajadi",
      address: "Jl. Sukajadi No. 12, Kota Bandung",
      headName: "dr. Budi Santoso, Sp.A",
    },
    {
      id: pusk2Id,
      name: "Puskesmas Coblong Sehat",
      district: "Coblong",
      address: "Jl. Ir. H. Djuanda No. 120, Kota Bandung",
      headName: "dr. Siti Aminah, M.Kes",
    },
  ]);

  // 2. DATA POSYANDU
  console.log("🏠 2. Membuat Data Posyandu (3 Posyandu)...");
  const posyanduMelatiId = "posyandu-melati-01";
  const posyanduMawarId = "posyandu-mawar-02";
  const posyanduAnggrekId = "posyandu-anggrek-03";

  await db.insert(posyandus).values([
    {
      id: posyanduMelatiId,
      name: "Posyandu Melati 01",
      village: "Kelurahan Sukagalih",
      district: "Sukajadi",
      address: "Balai Warga RW 03, Sukagalih",
      puskesmasId: pusk1Id,
    },
    {
      id: posyanduMawarId,
      name: "Posyandu Mawar 02",
      village: "Kelurahan Pasteur",
      district: "Sukajadi",
      address: "Jl. Pasteur No. 88 RW 05",
      puskesmasId: pusk1Id,
    },
    {
      id: posyanduAnggrekId,
      name: "Posyandu Anggrek 01",
      village: "Kelurahan Dago",
      district: "Coblong",
      address: "Jl. Dago Asri No. 15",
      puskesmasId: pusk2Id,
    },
  ]);

  // 3. SEED 4 AKUN LOGIN DEMO UTAMA + 1 ORANG TUA KEDUA
  console.log("👤 3. Membuat Akun Demo (password: password123)...");
  const masterUid = "user-master-admin";
  const puskesmasUid = "user-puskesmas-sukajadi";
  const kaderUid = "user-kader-melati";
  const parentUid = "user-parent-siti";
  const parent2Uid = "parent-rina-lestari-uid";

  await db.insert(users).values([
    {
      uid: masterUid,
      email: "admin@saestu.com",
      passwordHash,
      name: "Super Admin Master",
      role: "master",
    },
    {
      uid: puskesmasUid,
      email: "puskesmas@saestu.com",
      passwordHash,
      name: "Bidan Ratna Sari, S.Tr.Keb",
      role: "puskesmas",
      puskesmasId: pusk1Id,
    },
    {
      uid: kaderUid,
      email: "kader@saestu.com",
      passwordHash,
      name: "Ibu Kader Aminah",
      role: "kader",
      posyanduId: posyanduMelatiId,
      puskesmasId: pusk1Id,
    },
    {
      uid: parentUid,
      email: "parent@saestu.com",
      passwordHash,
      name: "Ibu Siti Fatimah",
      role: "parent",
      posyanduId: posyanduMelatiId,
    },
    {
      uid: parent2Uid,
      email: "rina.lestari@gmail.com",
      passwordHash,
      name: "Ibu Rina Lestari",
      role: "parent",
      posyanduId: posyanduMelatiId,
    },
  ]);

  // 4. DATA ANAK / BALITA
  console.log("👶 4. Menyuntik Data Balita (4 Anak)...");
  const child1Id = "child-fikri";
  const child2Id = "child-aisyah";
  const child3Id = "child-budi";
  const child4Id = "child-citra";

  await db.insert(children).values([
    {
      id: child1Id,
      name: "Ahmad Fikri",
      nik: "3273012501240001",
      gender: "L",
      pob: "Bandung",
      dob: new Date("2024-04-15"),
      parentName: "Ibu Siti Fatimah",
      parentId: parentUid,
      posyanduId: posyanduMelatiId,
      initialWeight: 3.2,
      initialHeight: 49.5,
      lastWeight: 8.3,
      lastHeight: 69.2,
      lastWeightStatus: "adequate",
      lastLengthStatus: "adequate",
      lastMeasurementDate: now,
      lastZScoreWFA: 0.25,
      lastZScoreHFA: 0.15,
      lastZScoreWFH: 0.28,
      lastNutritionStatus: "Gizi Baik (Normal)",
      isStunted: false,
      isWasted: false,
    },
    {
      id: child2Id,
      name: "Siti Aisyah",
      nik: "3273016802240002",
      gender: "P",
      pob: "Bandung",
      dob: new Date("2024-02-10"),
      parentName: "Ibu Siti Fatimah",
      parentId: parentUid,
      posyanduId: posyanduMelatiId,
      initialWeight: 2.9,
      initialHeight: 48.0,
      lastWeight: 6.9,
      lastHeight: 66.5,
      lastWeightStatus: "inadequate",
      lastLengthStatus: "adequate",
      lastMeasurementDate: now,
      lastZScoreWFA: -2.35,
      lastZScoreHFA: -1.45,
      lastZScoreWFH: -2.15,
      lastNutritionStatus: "Risiko Gizi Kurang (Faltering)",
      isStunted: false,
      isWasted: true,
    },
    {
      id: child3Id,
      name: "Budi Santoso",
      nik: "3273011208230003",
      gender: "L",
      pob: "Bandung",
      dob: new Date("2023-08-12"),
      parentName: "Ibu Rina Lestari",
      parentId: parent2Uid,
      posyanduId: posyanduMelatiId,
      initialWeight: 3.1,
      initialHeight: 49.0,
      lastWeight: 8.8,
      lastHeight: 72.0,
      lastWeightStatus: "adequate",
      lastLengthStatus: "inadequate",
      lastMeasurementDate: now,
      lastZScoreWFA: -1.2,
      lastZScoreHFA: -2.45,
      lastZScoreWFH: -0.35,
      lastNutritionStatus: "Pendek (Stunted)",
      isStunted: true,
      isWasted: false,
    },
    {
      id: child4Id,
      name: "Citra Lestari",
      nik: "3273014411230004",
      gender: "P",
      pob: "Bandung",
      dob: new Date("2023-11-20"),
      parentName: "Ibu Rina Lestari",
      parentId: parent2Uid,
      posyanduId: posyanduMelatiId,
      initialWeight: 3.0,
      initialHeight: 48.5,
      lastWeight: 8.9,
      lastHeight: 73.5,
      lastWeightStatus: "adequate",
      lastLengthStatus: "adequate",
      lastMeasurementDate: now,
      lastZScoreWFA: 0.1,
      lastZScoreHFA: 0.3,
      lastZScoreWFH: -0.1,
      lastNutritionStatus: "Gizi Baik (Normal)",
      isStunted: false,
      isWasted: false,
    },
  ]);

  // 5. RIWAYAT PENGUKURAN
  console.log("📈 5. Menyuntik Riwayat Pengukuran (5 Record)...");
  await db.insert(measurements).values([
    {
      id: "meas-fikri-m4",
      childId: child1Id,
      posyanduId: posyanduMelatiId,
      date: new Date("2024-08-15"),
      ageInMonths: 4,
      weight: 6.8,
      height: 63.5,
      headCircumference: 41.5,
      weightStatus: "adequate",
      lengthStatus: "adequate",
      zScoreWFA: 0.18,
      zScoreHFA: 0.12,
      zScoreWFH: 0.15,
      wfaStatus: "normal",
      hfaStatus: "normal",
      wfhStatus: "normal",
      nutritionSummary: "Pertumbuhan normal sesuai standar WHO.",
      notes: "Imunisasi DPT-2 & Polio 3 diberikan.",
      createdBy: kaderUid,
    },
    {
      id: "meas-fikri-m5",
      childId: child1Id,
      posyanduId: posyanduMelatiId,
      date: new Date("2024-09-15"),
      ageInMonths: 5,
      weight: 7.5,
      height: 66.0,
      headCircumference: 42.3,
      weightStatus: "adequate",
      lengthStatus: "adequate",
      zScoreWFA: 0.22,
      zScoreHFA: 0.14,
      zScoreWFH: 0.2,
      wfaStatus: "normal",
      hfaStatus: "normal",
      wfhStatus: "normal",
      nutritionSummary: "Kenaikan BB adekuat (N).",
      notes: "Mulai diedukasi persiapan MPASI 6 bulan.",
      createdBy: kaderUid,
    },
    {
      id: "meas-fikri-m6",
      childId: child1Id,
      posyanduId: posyanduMelatiId,
      date: new Date("2024-10-15"),
      ageInMonths: 6,
      weight: 8.3,
      height: 69.2,
      headCircumference: 43.1,
      weightStatus: "adequate",
      lengthStatus: "adequate",
      zScoreWFA: 0.25,
      zScoreHFA: 0.15,
      zScoreWFH: 0.28,
      wfaStatus: "normal",
      hfaStatus: "normal",
      wfhStatus: "normal",
      nutritionSummary: "Status Gizi Sangat Baik.",
      notes: "MPASI berjalan lancar, makan telur & hati ayam.",
      createdBy: kaderUid,
    },
    {
      id: "meas-aisyah-m7",
      childId: child2Id,
      posyanduId: posyanduMelatiId,
      date: new Date("2024-09-10"),
      ageInMonths: 7,
      weight: 7.1,
      height: 65.5,
      headCircumference: 41.8,
      weightStatus: "inadequate",
      lengthStatus: "adequate",
      zScoreWFA: -1.8,
      zScoreHFA: -1.2,
      zScoreWFH: -1.75,
      wfaStatus: "underweight",
      hfaStatus: "normal",
      wfhStatus: "wasted",
      nutritionSummary: "Kenaikan berat badan tidak cukup (T).",
      notes: "Anak sempat batuk pilek 1 minggu.",
      createdBy: kaderUid,
    },
    {
      id: "meas-aisyah-m8",
      childId: child2Id,
      posyanduId: posyanduMelatiId,
      date: new Date("2024-10-10"),
      ageInMonths: 8,
      weight: 6.9,
      height: 66.5,
      headCircumference: 42.0,
      weightStatus: "inadequate",
      lengthStatus: "adequate",
      zScoreWFA: -2.35,
      zScoreHFA: -1.45,
      zScoreWFH: -2.15,
      wfaStatus: "underweight",
      hfaStatus: "normal",
      wfhStatus: "wasted",
      nutritionSummary: "Berat badan turun drastis. Indikasi Risiko Stunting / Gizi Kurang.",
      notes: "Perlu rujukan PMT Pemulihan Tinggi Kalori.",
      createdBy: kaderUid,
    },
  ]);

  // 6. DATABASE PANGAN LOKAL
  console.log("🍲 6. Menyuntik Master Data Pangan Lokal (15 Bahan Pangan)...");
  const masterFoodsData = [
    { code: "B001", name: "Telur Ayam Ras", energyKJ: 649, protein: 12.6, fat: 10.6, carbs: 1.1 },
    { code: "H001", name: "Hati Ayam Rebus", energyKJ: 650, protein: 24.0, fat: 6.0, carbs: 1.0 },
    { code: "D001", name: "Ikan Kembung Segar", energyKJ: 850, protein: 19.0, fat: 8.0, carbs: 4.0 },
    { code: "D002", name: "Ikan Lele Segar", energyKJ: 1050, protein: 18.0, fat: 15.0, carbs: 5.0 },
    { code: "G001", name: "Dada Ayam Fillet", energyKJ: 600, protein: 23.0, fat: 1.5, carbs: 0.0 },
    { code: "C001", name: "Tempe Kedelai Murni", energyKJ: 800, protein: 19.0, fat: 11.0, carbs: 9.0 },
    { code: "C002", name: "Tahu Putih Segar", energyKJ: 330, protein: 8.0, fat: 4.8, carbs: 1.9 },
    { code: "A001", name: "Nasi Putih Pulen", energyKJ: 544, protein: 2.7, fat: 0.3, carbs: 28.0 },
    { code: "U001", name: "Ubi Jalar Kuning", energyKJ: 480, protein: 1.5, fat: 0.5, carbs: 25.0 },
    { code: "E001", name: "Sayur Bayam Hijau", energyKJ: 150, protein: 1.5, fat: 0.2, carbs: 3.0 },
    { code: "E002", name: "Wortel Segar", energyKJ: 160, protein: 1.0, fat: 0.2, carbs: 9.0 },
    { code: "F001", name: "Pisang Ambon", energyKJ: 385, protein: 1.0, fat: 0.2, carbs: 23.0 },
    { code: "F002", name: "Pepaya California", energyKJ: 190, protein: 0.5, fat: 0.0, carbs: 10.0 },
    { code: "K001", name: "Kacang Hijau Kupas", energyKJ: 450, protein: 7.0, fat: 0.5, carbs: 18.0 },
    { code: "M001", name: "Minyak Kelapa / Santan", energyKJ: 3600, protein: 0.0, fat: 100.0, carbs: 0.0 },
  ];

  await db.insert(masterFoods).values(
    masterFoodsData.map((item) => ({
      id: `food-${item.code.toLowerCase()}`,
      ...item,
      puskesmasId: pusk1Id,
    }))
  );

  // 7. RIWAYAT INTERVENSI GIZI & PMT
  console.log("💊 7. Menyuntik Log Intervensi Medis & PMT (2 Record)...");
  await db.insert(interventions).values([
    {
      id: "interv-01",
      childId: child2Id,
      posyanduId: posyanduMelatiId,
      puskesmasId: pusk1Id,
      type: "pmt",
      date: new Date("2024-10-11"),
      status: "pending",
      notes: "Paket PMT Bahan Lokal Tinggi Protein Hewani (Telur + Ikan Kembung) 14 hari. Ibu diedukasi bubur padat kalori.",
      createdBy: puskesmasUid,
    },
    {
      id: "interv-02",
      childId: child1Id,
      posyanduId: posyanduMelatiId,
      puskesmasId: pusk1Id,
      type: "edukasi",
      date: new Date("2024-10-15"),
      status: "completed",
      notes: "Pemberian Kapsul Vitamin A Biru 100.000 IU & edukasi MPASI oleh kader.",
      createdBy: kaderUid,
    },
  ]);

  console.log("==================================================================");
  console.log("✨ RESET & SEEDING DEMO POSTGRES 100% SUKSES!");
  console.log("Seeded: 2 puskesmas, 3 posyandus, 5 users, 4 children, 5 measurements, 15 foods, 2 interventions");
  console.log("==================================================================");

  await pool.end();
  process.exit(0);
}

seed().catch(async (err) => {
  console.error("❌ Fatal Error Seeding:", err);
  await pool.end();
  process.exit(1);
});
