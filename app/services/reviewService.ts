import { eq, and, sql, inArray } from "drizzle-orm";
import { db } from "~/db";
import { reviews } from "~/db/schema";

export function findUserReview(userId: number, courseId: number) {
  return db
    .select()
    .from(reviews)
    .where(and(eq(reviews.userId, userId), eq(reviews.courseId, courseId)))
    .get();
}

export function upsertReview(userId: number, courseId: number, rating: number) {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error("Rating must be an integer between 1 and 5");
  }

  const existing = findUserReview(userId, courseId);

  if (existing) {
    db.update(reviews)
      .set({ rating, updatedAt: new Date().toISOString() })
      .where(eq(reviews.id, existing.id))
      .run();
    return { ...existing, rating, updatedAt: new Date().toISOString() };
  }

  const result = db
    .insert(reviews)
    .values({ userId, courseId, rating })
    .returning()
    .get();
  return result;
}

export function getCourseRatingSummary(courseId: number) {
  const result = db
    .select({
      averageRating: sql<number>`avg(${reviews.rating})`,
      reviewCount: sql<number>`count(*)`,
    })
    .from(reviews)
    .where(eq(reviews.courseId, courseId))
    .get();

  return {
    averageRating: result?.averageRating
      ? Math.round(result.averageRating * 10) / 10
      : null,
    reviewCount: result?.reviewCount ?? 0,
  };
}

export function getCourseRatingSummaries(courseIds: number[]) {
  if (courseIds.length === 0) {
    return new Map<number, { averageRating: number | null; reviewCount: number }>();
  }

  const results = db
    .select({
      courseId: reviews.courseId,
      averageRating: sql<number>`avg(${reviews.rating})`,
      reviewCount: sql<number>`count(*)`,
    })
    .from(reviews)
    .where(inArray(reviews.courseId, courseIds))
    .groupBy(reviews.courseId)
    .all();

  const map = new Map<number, { averageRating: number | null; reviewCount: number }>();
  for (const row of results) {
    map.set(row.courseId, {
      averageRating: row.averageRating
        ? Math.round(row.averageRating * 10) / 10
        : null,
      reviewCount: row.reviewCount,
    });
  }
  return map;
}
