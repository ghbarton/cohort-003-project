import { describe, it, expect, beforeEach, vi } from "vitest";
import { createTestDb, seedBaseData } from "~/test/setup";
import * as schema from "~/db/schema";

let testDb: ReturnType<typeof createTestDb>;
let base: ReturnType<typeof seedBaseData>;

vi.mock("~/db", () => ({
  get db() {
    return testDb;
  },
}));

import {
  upsertReview,
  findUserReview,
  getCourseRatingSummary,
  getCourseRatingSummaries,
} from "./reviewService";

describe("reviewService", () => {
  beforeEach(() => {
    testDb = createTestDb();
    base = seedBaseData(testDb);
  });

  describe("upsertReview", () => {
    it("creates a new review", () => {
      const review = upsertReview(base.user.id, base.course.id, 4);
      expect(review).toBeDefined();
      expect(review.rating).toBe(4);
      expect(review.userId).toBe(base.user.id);
      expect(review.courseId).toBe(base.course.id);
    });

    it("updates an existing review", () => {
      upsertReview(base.user.id, base.course.id, 3);
      const updated = upsertReview(base.user.id, base.course.id, 5);
      expect(updated.rating).toBe(5);

      // Should only be one review
      const all = testDb
        .select()
        .from(schema.reviews)
        .all();
      expect(all).toHaveLength(1);
    });

    it("throws for rating below 1", () => {
      expect(() => upsertReview(base.user.id, base.course.id, 0)).toThrow(
        "Rating must be an integer between 1 and 5"
      );
    });

    it("throws for rating above 5", () => {
      expect(() => upsertReview(base.user.id, base.course.id, 6)).toThrow(
        "Rating must be an integer between 1 and 5"
      );
    });

    it("throws for non-integer rating", () => {
      expect(() => upsertReview(base.user.id, base.course.id, 3.5)).toThrow(
        "Rating must be an integer between 1 and 5"
      );
    });
  });

  describe("findUserReview", () => {
    it("returns null when no review exists", () => {
      const review = findUserReview(base.user.id, base.course.id);
      expect(review).toBeUndefined();
    });

    it("returns the review when one exists", () => {
      upsertReview(base.user.id, base.course.id, 4);
      const review = findUserReview(base.user.id, base.course.id);
      expect(review).toBeDefined();
      expect(review!.rating).toBe(4);
    });
  });

  describe("getCourseRatingSummary", () => {
    it("returns null average and 0 count when no reviews", () => {
      const summary = getCourseRatingSummary(base.course.id);
      expect(summary.averageRating).toBeNull();
      expect(summary.reviewCount).toBe(0);
    });

    it("returns correct average and count", () => {
      const student2 = testDb
        .insert(schema.users)
        .values({
          name: "Student 2",
          email: "student2@example.com",
          role: schema.UserRole.Student,
        })
        .returning()
        .get();

      upsertReview(base.user.id, base.course.id, 4);
      upsertReview(student2.id, base.course.id, 5);

      const summary = getCourseRatingSummary(base.course.id);
      expect(summary.averageRating).toBe(4.5);
      expect(summary.reviewCount).toBe(2);
    });
  });

  describe("getCourseRatingSummaries", () => {
    it("returns empty map for empty input", () => {
      const map = getCourseRatingSummaries([]);
      expect(map.size).toBe(0);
    });

    it("returns summaries for multiple courses", () => {
      const course2 = testDb
        .insert(schema.courses)
        .values({
          title: "Course 2",
          slug: "course-2",
          description: "Another course",
          instructorId: base.instructor.id,
          categoryId: base.category.id,
          status: schema.CourseStatus.Published,
        })
        .returning()
        .get();

      upsertReview(base.user.id, base.course.id, 5);
      upsertReview(base.user.id, course2.id, 3);

      const map = getCourseRatingSummaries([base.course.id, course2.id]);
      expect(map.get(base.course.id)?.averageRating).toBe(5);
      expect(map.get(base.course.id)?.reviewCount).toBe(1);
      expect(map.get(course2.id)?.averageRating).toBe(3);
      expect(map.get(course2.id)?.reviewCount).toBe(1);
    });

    it("omits courses with no reviews", () => {
      const map = getCourseRatingSummaries([base.course.id]);
      expect(map.has(base.course.id)).toBe(false);
    });
  });
});
