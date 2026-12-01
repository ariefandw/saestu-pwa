import {
  pgTable,
  text,
  timestamp,
  real,
  integer,
  boolean,
  jsonb,
} from "drizzle-orm/pg-core";
import crypto from "crypto";

const genId = () => crypto.randomUUID();

export const puskesmas = pgTable("puskesmas", {
  id: text("id").primaryKey().$defaultFn(genId),
  name: text("name").notNull(),
  address: text("address").notNull(),
  headName: text("head_name").notNull(),
  district: text("district").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const posyandus = pgTable("posyandus", {
  id: text("id").primaryKey().$defaultFn(genId),
  name: text("name").notNull(),
  village: text("village").notNull(),
  district: text("district").notNull(),
  address: text("address").notNull(),
  puskesmasId: text("puskesmas_id")
    .notNull()
    .references(() => puskesmas.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable("users", {
  uid: text("uid").primaryKey().$defaultFn(genId),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: text("role").$type<"master" | "puskesmas" | "kader" | "parent">().notNull(),
  posyanduId: text("posyandu_id").references(() => posyandus.id, {
    onDelete: "set null",
  }),
  puskesmasId: text("puskesmas_id").references(() => puskesmas.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const children = pgTable("children", {
  id: text("id").primaryKey().$defaultFn(genId),
  name: text("name").notNull(),
  nik: text("nik").notNull(),
  gender: text("gender").$type<"L" | "P">().notNull(),
  pob: text("pob").notNull(),
  dob: timestamp("dob", { withTimezone: true }).notNull(),
  parentName: text("parent_name").notNull(),
  parentId: text("parent_id").references(() => users.uid, {
    onDelete: "set null",
  }),
  posyanduId: text("posyandu_id")
    .notNull()
    .references(() => posyandus.id, { onDelete: "cascade" }),
  initialWeight: real("initial_weight").notNull(),
  initialHeight: real("initial_height").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),

  lastWeightStatus: text("last_weight_status").$type<
    "adequate" | "inadequate" | "excess" | "unknown"
  >(),
  lastLengthStatus: text("last_length_status").$type<
    "adequate" | "inadequate" | "unknown"
  >(),
  lastMeasurementDate: timestamp("last_measurement_date", { withTimezone: true }),
  lastWeight: real("last_weight"),
  lastHeight: real("last_height"),

  lastZScoreWFA: real("last_z_score_wfa"),
  lastZScoreHFA: real("last_z_score_hfa"),
  lastZScoreWFH: real("last_z_score_wfh"),
  lastNutritionStatus: text("last_nutrition_status"),
  isStunted: boolean("is_stunted"),
  isWasted: boolean("is_wasted"),
});

export const measurements = pgTable("measurements", {
  id: text("id").primaryKey().$defaultFn(genId),
  childId: text("child_id")
    .notNull()
    .references(() => children.id, { onDelete: "cascade" }),
  posyanduId: text("posyandu_id")
    .notNull()
    .references(() => posyandus.id, { onDelete: "cascade" }),
  date: timestamp("date", { withTimezone: true }).notNull(),
  ageInMonths: integer("age_in_months").notNull(),

  weight: real("weight").notNull(),
  height: real("height").notNull(),
  headCircumference: real("head_circumference"),

  weightStatus: text("weight_status")
    .$type<"adequate" | "inadequate" | "excess" | "unknown">()
    .notNull(),
  lengthStatus: text("length_status")
    .$type<"adequate" | "inadequate" | "excess" | "unknown">()
    .notNull(),

  weightIncrement: real("weight_increment"),
  lengthIncrement: real("length_increment"),

  zScoreWFA: real("z_score_wfa"),
  zScoreHFA: real("z_score_hfa"),
  zScoreWFH: real("z_score_wfh"),
  zScoreHCFA: real("z_score_hcfa"),

  wfaStatus: text("wfa_status").$type<
    "severely_underweight" | "underweight" | "normal" | "overweight_risk"
  >(),
  hfaStatus: text("hfa_status").$type<
    "severely_stunted" | "stunted" | "normal" | "tall"
  >(),
  wfhStatus: text("wfh_status").$type<
    "severely_wasted" | "wasted" | "normal" | "overweight_risk" | "overweight" | "obese"
  >(),
  nutritionSummary: text("nutrition_summary"),

  notes: text("notes"),
  aiRecommendation: jsonb("ai_recommendation"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  createdBy: text("created_by").notNull(),
});

export const interventions = pgTable("interventions", {
  id: text("id").primaryKey().$defaultFn(genId),
  childId: text("child_id")
    .notNull()
    .references(() => children.id, { onDelete: "cascade" }),
  posyanduId: text("posyandu_id")
    .notNull()
    .references(() => posyandus.id, { onDelete: "cascade" }),
  puskesmasId: text("puskesmas_id")
    .notNull()
    .references(() => puskesmas.id, { onDelete: "cascade" }),
  type: text("type").$type<"pmt" | "kunjungan" | "edukasi" | "rujukan">().notNull(),
  notes: text("notes").notNull(),
  date: timestamp("date", { withTimezone: true }).notNull(),
  status: text("status").$type<"pending" | "completed">().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  createdBy: text("created_by").notNull(),
});

export const masterFoods = pgTable("master_foods", {
  id: text("id").primaryKey().$defaultFn(genId),
  code: text("code").notNull(),
  name: text("name").notNull(),
  energyKJ: real("energy_kj").notNull(),
  protein: real("protein").notNull(),
  fat: real("fat").notNull(),
  carbs: real("carbs").notNull(),
  puskesmasId: text("puskesmas_id")
    .notNull()
    .references(() => puskesmas.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
