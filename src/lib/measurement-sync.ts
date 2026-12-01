import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { children, measurements } from "@/db/schema";

type DbOrTx = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function syncChildLatestMeasurement(tx: DbOrTx, childId: string) {
  const [latest] = await tx
    .select()
    .from(measurements)
    .where(eq(measurements.childId, childId))
    .orderBy(desc(measurements.date), desc(measurements.createdAt))
    .limit(1);

  if (latest) {
    await tx
      .update(children)
      .set({
        lastWeight: latest.weight,
        lastHeight: latest.height,
        lastWeightStatus: latest.weightStatus,
        lastLengthStatus: latest.lengthStatus === "excess" ? "adequate" : latest.lengthStatus,
        lastZScoreWFA: latest.zScoreWFA,
        lastZScoreHFA: latest.zScoreHFA,
        lastZScoreWFH: latest.zScoreWFH,
        lastNutritionStatus: latest.nutritionSummary,
        isStunted:
          latest.hfaStatus === "stunted" || latest.hfaStatus === "severely_stunted",
        isWasted:
          latest.wfhStatus === "wasted" || latest.wfhStatus === "severely_wasted",
        lastMeasurementDate: latest.date,
      })
      .where(eq(children.id, childId));
  } else {
    await tx
      .update(children)
      .set({
        lastWeight: null,
        lastHeight: null,
        lastWeightStatus: "unknown",
        lastLengthStatus: "unknown",
        lastZScoreWFA: null,
        lastZScoreHFA: null,
        lastZScoreWFH: null,
        lastNutritionStatus: null,
        isStunted: null,
        isWasted: null,
        lastMeasurementDate: null,
      })
      .where(eq(children.id, childId));
  }
}
