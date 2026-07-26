import { Types } from "mongoose"

import { CategoryModel } from "../models/category"

export const CATEGORY_IDS = {
  dataScience: "6a2bd06413139465f8eabcfc",
  design: "6a2bd06c51a5cdffdf60c387",
  marketingDigital: "6a2bd072c588a77622796b61",
  webDevelopment: "6a2bd07939e110f16dddca34",
}

export async function seedCategories() {
  await CategoryModel.deleteMany({})

  await CategoryModel.create([
    {
      _id: new Types.ObjectId(CATEGORY_IDS.webDevelopment),
      title: "Développement Web",
      totalCourses: 1,
    },
    {
      _id: new Types.ObjectId(CATEGORY_IDS.dataScience),
      title: "Data Science",
      totalCourses: 2,
    },
    {
      _id: new Types.ObjectId(CATEGORY_IDS.design),
      title: "Design",
      totalCourses: 0,
    },
    {
      _id: new Types.ObjectId(CATEGORY_IDS.marketingDigital),
      title: "Marketing Digital",
      totalCourses: 0,
    },
  ])

  console.log("  ✅ Categories seeded (4 categories)")
}
