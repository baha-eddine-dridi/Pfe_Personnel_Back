/**
 * extra-courses.ts
 *
 * Cours de test supplémentaires — stables, indépendants de courses.ts.
 * But: tester la waitlist (aucune cohort associée à ces cours).
 */
import { Types } from "mongoose"

import { CourseModel } from "../models/course"
import { CATEGORY_IDS } from "./categories"

export const EXTRA_COURSE_IDS = {
  dataScienceWaitlist: "aabbcc000000000000000002",
  webDevWaitlist: "aabbcc000000000000000001",
}

export async function seedExtraCourses() {
  await CourseModel.deleteMany({
    _id: {
      $in: Object.values(EXTRA_COURSE_IDS).map((id) => new Types.ObjectId(id)),
    },
  })

  await CourseModel.create([
    {
      _id: new Types.ObjectId(EXTRA_COURSE_IDS.webDevWaitlist),
      category: new Types.ObjectId(CATEGORY_IDS.webDevelopment),
      coverURL: "https://placehold.co/800x450/1e293b/94a3b8?text=Web+Dev",
      descriptionURL: "https://placehold.co/1x1",
      enrollmentsCount: 0,
      lessonsCount: 0,
      modulesCount: 0,
      price: 180,
      rate: 4.5,
      title: "Développement Web Full Stack [TEST WAITLIST]",
    },
    {
      _id: new Types.ObjectId(EXTRA_COURSE_IDS.dataScienceWaitlist),
      category: new Types.ObjectId(CATEGORY_IDS.dataScience),
      coverURL: "https://placehold.co/800x450/1e293b/94a3b8?text=Data+Science",
      descriptionURL: "https://placehold.co/1x1",
      enrollmentsCount: 0,
      lessonsCount: 0,
      modulesCount: 0,
      price: 150,
      rate: 4.3,
      title: "Data Science avec Python [TEST WAITLIST]",
    },
  ])

  console.log("  ✅ Extra courses seeded (2 waitlist test courses)")
}
