import pg from "pg";
import bcrypt from "bcryptjs";

const { Pool } = pg;

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS "puskesmas" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "address" text NOT NULL,
  "head_name" text NOT NULL,
  "district" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "posyandus" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "village" text NOT NULL,
  "district" text NOT NULL,
  "address" text NOT NULL,
  "puskesmas_id" text NOT NULL REFERENCES "puskesmas"("id") ON DELETE CASCADE,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "users" (
  "uid" text PRIMARY KEY NOT NULL,
  "email" text NOT NULL UNIQUE,
  "password_hash" text NOT NULL,
  "name" text NOT NULL,
  "role" text NOT NULL,
  "posyandu_id" text REFERENCES "posyandus"("id") ON DELETE SET NULL,
  "puskesmas_id" text REFERENCES "puskesmas"("id") ON DELETE SET NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "children" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "nik" text NOT NULL,
  "gender" text NOT NULL,
  "pob" text NOT NULL,
  "dob" timestamp with time zone NOT NULL,
  "parent_name" text NOT NULL,
  "parent_id" text REFERENCES "users"("uid") ON DELETE SET NULL,
  "posyandu_id" text NOT NULL REFERENCES "posyandus"("id") ON DELETE CASCADE,
  "initial_weight" real NOT NULL,
  "initial_height" real NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "last_weight_status" text,
  "last_length_status" text,
  "last_measurement_date" timestamp with time zone,
  "last_weight" real,
  "last_height" real,
  "last_z_score_wfa" real,
  "last_z_score_hfa" real,
  "last_z_score_wfh" real,
  "last_nutrition_status" text,
  "is_stunted" boolean,
  "is_wasted" boolean
);

CREATE TABLE IF NOT EXISTS "measurements" (
  "id" text PRIMARY KEY NOT NULL,
  "child_id" text NOT NULL REFERENCES "children"("id") ON DELETE CASCADE,
  "posyandu_id" text NOT NULL REFERENCES "posyandus"("id") ON DELETE CASCADE,
  "date" timestamp with time zone NOT NULL,
  "age_in_months" integer NOT NULL,
  "weight" real NOT NULL,
  "height" real NOT NULL,
  "head_circumference" real,
  "weight_status" text NOT NULL,
  "length_status" text NOT NULL,
  "weight_increment" real,
  "length_increment" real,
  "z_score_wfa" real,
  "z_score_hfa" real,
  "z_score_wfh" real,
  "z_score_hcfa" real,
  "wfa_status" text,
  "hfa_status" text,
  "wfh_status" text,
  "nutrition_summary" text,
  "notes" text,
  "ai_recommendation" jsonb,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_by" text NOT NULL
);

CREATE TABLE IF NOT EXISTS "interventions" (
  "id" text PRIMARY KEY NOT NULL,
  "child_id" text NOT NULL REFERENCES "children"("id") ON DELETE CASCADE,
  "posyandu_id" text NOT NULL REFERENCES "posyandus"("id") ON DELETE CASCADE,
  "puskesmas_id" text NOT NULL REFERENCES "puskesmas"("id") ON DELETE CASCADE,
  "type" text NOT NULL,
  "notes" text NOT NULL,
  "date" timestamp with time zone NOT NULL,
  "status" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_by" text NOT NULL
);

CREATE TABLE IF NOT EXISTS "master_foods" (
  "id" text PRIMARY KEY NOT NULL,
  "code" text NOT NULL,
  "name" text NOT NULL,
  "energy_kj" real NOT NULL,
  "protein" real NOT NULL,
  "fat" real NOT NULL,
  "carbs" real NOT NULL,
  "puskesmas_id" text NOT NULL REFERENCES "puskesmas"("id") ON DELETE CASCADE,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
`;

async function connectWithRetry(pool, maxAttempts = 10, delayMs = 2000) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const client = await pool.connect();
      return client;
    } catch (err) {
      console.warn(`[init-db] Postgres connection attempt ${attempt}/${maxAttempts} failed: ${err.message}`);
      if (attempt === maxAttempts) throw err;
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}

async function seedIfEmpty(client) {
  const { rows } = await client.query('SELECT COUNT(*)::int AS count FROM "users"');
  if (rows[0].count > 0) {
    console.log(`[init-db] Database already has ${rows[0].count} users; skipping seed.`);
    return;
  }

  console.log("[init-db] Empty database detected — seeding demo data...");
  const passwordHash = await bcrypt.hash("password123", 10);
  const now = new Date();

  const pusk1Id = "pusk-sukajadi-01";
  const pusk2Id = "pusk-coblong-02";
  const posyanduMelatiId = "posyandu-melati-01";
  const posyanduMawarId = "posyandu-mawar-02";
  const posyanduAnggrekId = "posyandu-anggrek-03";

  const masterUid = "user-master-admin";
  const puskesmasUid = "user-puskesmas-sukajadi";
  const kaderUid = "user-kader-melati";
  const parentUid = "user-parent-siti";
  const parent2Uid = "parent-rina-lestari-uid";

  const child1Id = "child-fikri";
  const child2Id = "child-aisyah";
  const child3Id = "child-budi";
  const child4Id = "child-citra";

  await client.query("BEGIN");
  try {
    await client.query(
      `INSERT INTO "puskesmas" ("id", "name", "district", "address", "head_name") VALUES
        ($1, $2, $3, $4, $5),
        ($6, $7, $8, $9, $10)`,
      [
        pusk1Id, "Puskesmas Sukajadi Terpadu", "Sukajadi", "Jl. Sukajadi No. 12, Kota Bandung", "dr. Budi Santoso, Sp.A",
        pusk2Id, "Puskesmas Coblong Sehat", "Coblong", "Jl. Ir. H. Djuanda No. 120, Kota Bandung", "dr. Siti Aminah, M.Kes",
      ]
    );

    await client.query(
      `INSERT INTO "posyandus" ("id", "name", "village", "district", "address", "puskesmas_id") VALUES
        ($1, $2, $3, $4, $5, $6),
        ($7, $8, $9, $10, $11, $12),
        ($13, $14, $15, $16, $17, $18)`,
      [
        posyanduMelatiId, "Posyandu Melati 01", "Kelurahan Sukagalih", "Sukajadi", "Balai Warga RW 03, Sukagalih", pusk1Id,
        posyanduMawarId, "Posyandu Mawar 02", "Kelurahan Pasteur", "Sukajadi", "Jl. Pasteur No. 88 RW 05", pusk1Id,
        posyanduAnggrekId, "Posyandu Anggrek 01", "Kelurahan Dago", "Coblong", "Jl. Dago Asri No. 15", pusk2Id,
      ]
    );

    await client.query(
      `INSERT INTO "users" ("uid", "email", "password_hash", "name", "role", "posyandu_id", "puskesmas_id") VALUES
        ($1, $2, $3, $4, $5, $6, $7),
        ($8, $9, $10, $11, $12, $13, $14),
        ($15, $16, $17, $18, $19, $20, $21),
        ($22, $23, $24, $25, $26, $27, $28),
        ($29, $30, $31, $32, $33, $34, $35)`,
      [
        masterUid, "admin@saestu.com", passwordHash, "Super Admin Master", "master", null, null,
        puskesmasUid, "puskesmas@saestu.com", passwordHash, "Bidan Ratna Sari, S.Tr.Keb", "puskesmas", null, pusk1Id,
        kaderUid, "kader@saestu.com", passwordHash, "Ibu Kader Aminah", "kader", posyanduMelatiId, pusk1Id,
        parentUid, "parent@saestu.com", passwordHash, "Ibu Siti Fatimah", "parent", posyanduMelatiId, null,
        parent2Uid, "rina.lestari@gmail.com", passwordHash, "Ibu Rina Lestari", "parent", posyanduMelatiId, null,
      ]
    );

    await client.query(
      `INSERT INTO "children" (
        "id", "name", "nik", "gender", "pob", "dob", "parent_name", "parent_id", "posyandu_id",
        "initial_weight", "initial_height", "last_weight", "last_height", "last_weight_status",
        "last_length_status", "last_measurement_date", "last_z_score_wfa", "last_z_score_hfa",
        "last_z_score_wfh", "last_nutrition_status", "is_stunted", "is_wasted"
      ) VALUES
        ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22),
        ($23, $24, $25, $26, $27, $28, $29, $30, $31, $32, $33, $34, $35, $36, $37, $38, $39, $40, $41, $42, $43, $44),
        ($45, $46, $47, $48, $49, $50, $51, $52, $53, $54, $55, $56, $57, $58, $59, $60, $61, $62, $63, $64, $65, $66),
        ($67, $68, $69, $70, $71, $72, $73, $74, $75, $76, $77, $78, $79, $80, $81, $82, $83, $84, $85, $86, $87, $88)`,
      [
        child1Id, "Ahmad Fikri", "3273012501240001", "L", "Bandung", new Date("2024-04-15"), "Ibu Siti Fatimah", parentUid, posyanduMelatiId,
        3.2, 49.5, 8.3, 69.2, "adequate", "adequate", now, 0.25, 0.15, 0.28, "Gizi Baik (Normal)", false, false,
        child2Id, "Siti Aisyah", "3273016802240002", "P", "Bandung", new Date("2024-02-10"), "Ibu Siti Fatimah", parentUid, posyanduMelatiId,
        2.9, 48.0, 6.9, 66.5, "inadequate", "adequate", now, -2.35, -1.45, -2.15, "Risiko Gizi Kurang (Faltering)", false, true,
        child3Id, "Budi Santoso", "3273011208230003", "L", "Bandung", new Date("2023-08-12"), "Ibu Rina Lestari", parent2Uid, posyanduMelatiId,
        3.1, 49.0, 8.8, 72.0, "adequate", "inadequate", now, -1.2, -2.45, -0.35, "Pendek (Stunted)", true, false,
        child4Id, "Citra Lestari", "3273014411230004", "P", "Bandung", new Date("2023-11-20"), "Ibu Rina Lestari", parent2Uid, posyanduMelatiId,
        3.0, 48.5, 8.9, 73.5, "adequate", "adequate", now, 0.1, 0.3, -0.1, "Gizi Baik (Normal)", false, false,
      ]
    );

    await client.query(
      `INSERT INTO "measurements" (
        "id", "child_id", "posyandu_id", "date", "age_in_months", "weight", "height", "head_circumference",
        "weight_status", "length_status", "z_score_wfa", "z_score_hfa", "z_score_wfh",
        "wfa_status", "hfa_status", "wfh_status", "nutrition_summary", "notes", "created_by"
      ) VALUES
        ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19),
        ($20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31, $32, $33, $34, $35, $36, $37, $38),
        ($39, $40, $41, $42, $43, $44, $45, $46, $47, $48, $49, $50, $51, $52, $53, $54, $55, $56, $57),
        ($58, $59, $60, $61, $62, $63, $64, $65, $66, $67, $68, $69, $70, $71, $72, $73, $74, $75, $76),
        ($77, $78, $79, $80, $81, $82, $83, $84, $85, $86, $87, $88, $89, $90, $91, $92, $93, $94, $95)`,
      [
        "meas-fikri-m4", child1Id, posyanduMelatiId, new Date("2024-08-15"), 4, 6.8, 63.5, 41.5,
        "adequate", "adequate", 0.18, 0.12, 0.15, "normal", "normal", "normal",
        "Pertumbuhan normal sesuai standar WHO.", "Imunisasi DPT-2 & Polio 3 diberikan.", kaderUid,
        "meas-fikri-m5", child1Id, posyanduMelatiId, new Date("2024-09-15"), 5, 7.5, 66.0, 42.3,
        "adequate", "adequate", 0.22, 0.14, 0.2, "normal", "normal", "normal",
        "Kenaikan BB adekuat (N).", "Mulai diedukasi persiapan MPASI 6 bulan.", kaderUid,
        "meas-fikri-m6", child1Id, posyanduMelatiId, new Date("2024-10-15"), 6, 8.3, 69.2, 43.1,
        "adequate", "adequate", 0.25, 0.15, 0.28, "normal", "normal", "normal",
        "Status Gizi Sangat Baik.", "MPASI berjalan lancar, makan telur & hati ayam.", kaderUid,
        "meas-aisyah-m7", child2Id, posyanduMelatiId, new Date("2024-09-10"), 7, 7.1, 65.5, 41.8,
        "inadequate", "adequate", -1.8, -1.2, -1.75, "underweight", "normal", "wasted",
        "Kenaikan berat badan tidak cukup (T).", "Anak sempat batuk pilek 1 minggu.", kaderUid,
        "meas-aisyah-m8", child2Id, posyanduMelatiId, new Date("2024-10-10"), 8, 6.9, 66.5, 42.0,
        "inadequate", "adequate", -2.35, -1.45, -2.15, "underweight", "normal", "wasted",
        "Berat badan turun drastis. Indikasi Risiko Stunting / Gizi Kurang.", "Perlu rujukan PMT Pemulihan Tinggi Kalori.", kaderUid,
      ]
    );

    const foods = [
      ["food-b001", "B001", "Telur Ayam Ras", 649, 12.6, 10.6, 1.1],
      ["food-h001", "H001", "Hati Ayam Rebus", 650, 24.0, 6.0, 1.0],
      ["food-d001", "D001", "Ikan Kembung Segar", 850, 19.0, 8.0, 4.0],
      ["food-d002", "D002", "Ikan Lele Segar", 1050, 18.0, 15.0, 5.0],
      ["food-g001", "G001", "Dada Ayam Fillet", 600, 23.0, 1.5, 0.0],
      ["food-c001", "C001", "Tempe Kedelai Murni", 800, 19.0, 11.0, 9.0],
      ["food-c002", "C002", "Tahu Putih Segar", 330, 8.0, 4.8, 1.9],
      ["food-a001", "A001", "Nasi Putih Pulen", 544, 2.7, 0.3, 28.0],
      ["food-u001", "U001", "Ubi Jalar Kuning", 480, 1.5, 0.5, 25.0],
      ["food-e001", "E001", "Sayur Bayam Hijau", 150, 1.5, 0.2, 3.0],
      ["food-e002", "E002", "Wortel Segar", 160, 1.0, 0.2, 9.0],
      ["food-f001", "F001", "Pisang Ambon", 385, 1.0, 0.2, 23.0],
      ["food-f002", "F002", "Pepaya California", 190, 0.5, 0.0, 10.0],
      ["food-k001", "K001", "Kacang Hijau Kupas", 450, 7.0, 0.5, 18.0],
      ["food-m001", "M001", "Minyak Kelapa / Santan", 3600, 0.0, 100.0, 0.0],
    ];

    for (const [id, code, name, energyKJ, protein, fat, carbs] of foods) {
      await client.query(
        `INSERT INTO "master_foods" ("id", "code", "name", "energy_kj", "protein", "fat", "carbs", "puskesmas_id")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [id, code, name, energyKJ, protein, fat, carbs, pusk1Id]
      );
    }

    await client.query(
      `INSERT INTO "interventions" ("id", "child_id", "posyandu_id", "puskesmas_id", "type", "date", "status", "notes", "created_by") VALUES
        ($1, $2, $3, $4, $5, $6, $7, $8, $9),
        ($10, $11, $12, $13, $14, $15, $16, $17, $18)`,
      [
        "interv-01", child2Id, posyanduMelatiId, pusk1Id, "pmt", new Date("2024-10-11"), "pending",
        "Paket PMT Bahan Lokal Tinggi Protein Hewani (Telur + Ikan Kembung) 14 hari. Ibu diedukasi bubur padat kalori.", puskesmasUid,
        "interv-02", child1Id, posyanduMelatiId, pusk1Id, "edukasi", new Date("2024-10-15"), "completed",
        "Pemberian Kapsul Vitamin A Biru 100.000 IU & edukasi MPASI oleh kader.", kaderUid,
      ]
    );

    await client.query("COMMIT");
    console.log("[init-db] Demo seed completed (5 users, 4 children, 5 measurements, 15 foods, 2 interventions).");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  }
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("[init-db] DATABASE_URL environment variable is required.");
  }

  const pool = new Pool({ connectionString });
  let client;
  try {
    client = await connectWithRetry(pool);
    await client.query(SCHEMA_SQL);
    console.log("[init-db] Schema verified.");
    await seedIfEmpty(client);
  } finally {
    if (client) client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("[init-db] Fatal error:", err);
  process.exit(1);
});
