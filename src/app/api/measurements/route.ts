import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, lt } from "drizzle-orm";
import { differenceInMonths } from "date-fns";
import { db } from "@/db";
import { children, measurements } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { calculateChildZScores, calculateGrowthStatus } from "@/lib/who-standards";
import { syncChildLatestMeasurement } from "@/lib/measurement-sync";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const childId = searchParams.get("childId");
    const posyanduId = searchParams.get("posyanduId");

    if (auth.user.role === "parent") {
      if (!childId) {
        return NextResponse.json({ error: "childId wajib diisi." }, { status: 400 });
      }
      const [childRow] = await db
        .select({ parentId: children.parentId })
        .from(children)
        .where(eq(children.id, childId))
        .limit(1);
      if (!childRow || childRow.parentId !== auth.user.uid) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const rows = childId
      ? await db
          .select()
          .from(measurements)
          .where(eq(measurements.childId, childId))
          .orderBy(desc(measurements.date))
      : posyanduId
        ? await db
            .select()
            .from(measurements)
            .where(eq(measurements.posyanduId, posyanduId))
            .orderBy(desc(measurements.date))
        : await db.select().from(measurements).orderBy(desc(measurements.date));

    return NextResponse.json({ measurements: rows });
  } catch (error) {
    console.error("Error fetching measurements:", error);
    return NextResponse.json({ error: "Gagal memuat data pengukuran." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(["master", "puskesmas", "kader"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const childId = String(body.childId);
    const posyanduId = String(body.posyanduId);
    const currentMeasDate = new Date(body.date);
    const weight = Number(body.weight);
    const height = Number(body.height);
    const headCircumference =
      body.headCircumference !== undefined && body.headCircumference !== null && body.headCircumference !== ""
        ? Number(body.headCircumference)
        : 0;
    const createdBy = String(body.kaderId || auth.user.uid);

    const created = await db.transaction(async (tx) => {
      const [child] = await tx
        .select()
        .from(children)
        .where(eq(children.id, childId))
        .limit(1);

      if (!child) {
        return null;
      }

      const childDob = new Date(child.dob);

      const [prevData] = await tx
        .select()
        .from(measurements)
        .where(
          and(
            eq(measurements.childId, childId),
            lt(measurements.date, currentMeasDate)
          )
        )
        .orderBy(desc(measurements.date))
        .limit(1);

      const prevDate = prevData ? new Date(prevData.date) : childDob;
      const prevWeight = prevData ? prevData.weight : child.initialWeight;
      const prevHeight = prevData ? prevData.height : child.initialHeight;

      const weightAnalysis = calculateGrowthStatus(
        child.gender,
        childDob,
        prevDate,
        currentMeasDate,
        prevWeight,
        weight,
        "weight"
      );

      const lengthAnalysis = calculateGrowthStatus(
        child.gender,
        childDob,
        prevDate,
        currentMeasDate,
        prevHeight,
        height,
        "length"
      );

      const ageInMonths = differenceInMonths(currentMeasDate, childDob);
      const zScoreAssessment = calculateChildZScores({
        gender: child.gender,
        ageInMonths,
        weight,
        height,
        headCircumference,
      });

      const combinedNotes = `[AUTO] Z-Score: ${zScoreAssessment.summaryDiagnosis} | Vel BB: ${weightAnalysis.message} | Vel TB: ${lengthAnalysis.message}`;

      const [inserted] = await tx
        .insert(measurements)
        .values({
          childId,
          posyanduId,
          date: currentMeasDate,
          ageInMonths,
          weight,
          height,
          headCircumference,
          weightStatus: weightAnalysis.status,
          lengthStatus: lengthAnalysis.status,
          weightIncrement: weightAnalysis.actualIncrement,
          lengthIncrement: lengthAnalysis.actualIncrement,
          zScoreWFA: zScoreAssessment.wfa.zScore,
          zScoreHFA: zScoreAssessment.hfa.zScore,
          zScoreWFH: zScoreAssessment.wfh.zScore,
          zScoreHCFA: zScoreAssessment.hcfa?.zScore ?? null,
          wfaStatus: zScoreAssessment.wfa.status,
          hfaStatus: zScoreAssessment.hfa.status,
          wfhStatus: zScoreAssessment.wfh.status,
          nutritionSummary: zScoreAssessment.summaryDiagnosis,
          notes: combinedNotes,
          createdBy,
        })
        .returning();

      await syncChildLatestMeasurement(tx, childId);

      return inserted;
    });

    if (!created) {
      return NextResponse.json({ error: "Data anak tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ id: created.id, measurement: created }, { status: 201 });
  } catch (error) {
    console.error("Error adding measurement:", error);
    return NextResponse.json({ error: "Gagal menyimpan pengukuran." }, { status: 500 });
  }
}
