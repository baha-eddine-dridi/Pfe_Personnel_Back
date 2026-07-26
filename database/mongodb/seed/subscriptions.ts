import { Types } from "mongoose"

import { SubscriptionModel } from "../models/subscription"
import { COURSE_IDS } from "./courses"
import { generateId } from "./generate-id"
import { PLAN_IDS } from "./plans"
import { SEED_IDS } from "./users"

export const SUBSCRIPTION_IDS = {
  aliceDataScience: generateId(),
  aliceWebDev: generateId(),
  bobNodeBackend: generateId(),
  bobWebDev: generateId(),
  claraNodeBackend: generateId(),
  davidDataScience: generateId(),
  davidWebDev: generateId(),
  emmaDataScience: generateId(),
  emmaWebDev: generateId(),
}

export async function seedSubscriptions() {
  await SubscriptionModel.deleteMany({
    _id: {
      $in: Object.values(SUBSCRIPTION_IDS).map((id) => new Types.ObjectId(id)),
    },
  })

  await SubscriptionModel.create([
    // Alice — Web Dev (voucher)
    {
      _id: new Types.ObjectId(SUBSCRIPTION_IDS.aliceWebDev),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      plan: new Types.ObjectId(PLAN_IDS.normal),
      student: new Types.ObjectId(SEED_IDS.student1),
      subscriptionType: "voucher",
    },
    // Alice — Data Science (bankTransfer)
    {
      _id: new Types.ObjectId(SUBSCRIPTION_IDS.aliceDataScience),
      course: new Types.ObjectId(COURSE_IDS.dataScience),
      plan: new Types.ObjectId(PLAN_IDS.pro),
      student: new Types.ObjectId(SEED_IDS.student1),
      subscriptionType: "bankTransfer",
    },
    // Bob — Web Dev (voucher)
    {
      _id: new Types.ObjectId(SUBSCRIPTION_IDS.bobWebDev),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      plan: new Types.ObjectId(PLAN_IDS.normal),
      student: new Types.ObjectId(SEED_IDS.student2),
      subscriptionType: "voucher",
    },
    // Bob — Node Backend (bankTransfer)
    {
      _id: new Types.ObjectId(SUBSCRIPTION_IDS.bobNodeBackend),
      course: new Types.ObjectId(COURSE_IDS.nodeBackend),
      plan: new Types.ObjectId(PLAN_IDS.pro),
      student: new Types.ObjectId(SEED_IDS.student2),
      subscriptionType: "bankTransfer",
    },
    // Clara — Node Backend (voucher)
    {
      _id: new Types.ObjectId(SUBSCRIPTION_IDS.claraNodeBackend),
      course: new Types.ObjectId(COURSE_IDS.nodeBackend),
      plan: new Types.ObjectId(PLAN_IDS.max),
      student: new Types.ObjectId(SEED_IDS.student3),
      subscriptionType: "voucher",
    },
    // David — Web Dev (bankTransfer)
    {
      _id: new Types.ObjectId(SUBSCRIPTION_IDS.davidWebDev),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      plan: new Types.ObjectId(PLAN_IDS.normal),
      student: new Types.ObjectId(SEED_IDS.student4),
      subscriptionType: "bankTransfer",
    },
    // David — Data Science (voucher)
    {
      _id: new Types.ObjectId(SUBSCRIPTION_IDS.davidDataScience),
      course: new Types.ObjectId(COURSE_IDS.dataScience),
      plan: new Types.ObjectId(PLAN_IDS.pro),
      student: new Types.ObjectId(SEED_IDS.student4),
      subscriptionType: "voucher",
    },
    // Emma — Data Science (voucher)
    {
      _id: new Types.ObjectId(SUBSCRIPTION_IDS.emmaDataScience),
      course: new Types.ObjectId(COURSE_IDS.dataScience),
      plan: new Types.ObjectId(PLAN_IDS.normal),
      student: new Types.ObjectId(SEED_IDS.student5),
      subscriptionType: "voucher",
    },
    // Emma — Web Dev (bankTransfer)
    {
      _id: new Types.ObjectId(SUBSCRIPTION_IDS.emmaWebDev),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      plan: new Types.ObjectId(PLAN_IDS.max),
      student: new Types.ObjectId(SEED_IDS.student5),
      subscriptionType: "bankTransfer",
    },
  ] as any[])

  console.log("  ✅ Subscriptions seeded (9 subscriptions)")
}
