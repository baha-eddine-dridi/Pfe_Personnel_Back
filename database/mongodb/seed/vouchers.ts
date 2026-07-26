import { Types } from "mongoose"

import { VoucherModel } from "../models/voucher"
import { VoucherRequestModel } from "../models/voucher-request"
import { COURSE_IDS } from "./courses"
import { generateId } from "./generate-id"
import { PLAN_IDS } from "./plans"
import { SUBSCRIPTION_IDS } from "./subscriptions"
import { SEED_IDS } from "./users"

export const VOUCHER_IDS = {
  fullGrant: generateId(),
  promo10: generateId(),
  promo25: generateId(),
  promo25used: generateId(),
  promo50: generateId(),
}

export const VOUCHER_REQUEST_IDS = {
  claraNodeBackend: generateId(),
  davidDataScience: generateId(),
  emmaWebDev: generateId(),
  student3DataScience: generateId(),
}

export async function seedVouchers() {
  await VoucherModel.deleteMany({})
  await VoucherRequestModel.deleteMany({})

  // ── Vouchers — liés à une subscription (modèle: code + subscription + status + dates) ──
  await VoucherModel.create([
    {
      _id: new Types.ObjectId(VOUCHER_IDS.promo50),
      code: "PROMO50",
      generatedAt: new Date("2026-01-10"),
      status: "pending",
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.bobWebDev),
    },
    {
      _id: new Types.ObjectId(VOUCHER_IDS.promo25),
      code: "PROMO25",
      generatedAt: new Date("2026-01-15"),
      status: "pending",
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.emmaDataScience),
    },
    {
      _id: new Types.ObjectId(VOUCHER_IDS.promo25used),
      code: "WELCOME25",
      generatedAt: new Date("2026-01-05"),
      redeemedAt: new Date("2026-01-08"),
      status: "redeemed",
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.aliceWebDev),
    },
    {
      _id: new Types.ObjectId(VOUCHER_IDS.promo10),
      code: "PROMO10",
      generatedAt: new Date("2026-02-01"),
      redeemedAt: new Date("2026-02-03"),
      status: "redeemed",
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.claraNodeBackend),
    },
    {
      _id: new Types.ObjectId(VOUCHER_IDS.fullGrant),
      code: "FULLFREE2026",
      generatedAt: new Date("2026-01-20"),
      redeemedAt: new Date("2026-01-22"),
      status: "redeemed",
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.davidWebDev),
    },
  ] as any[])

  // ── Voucher Requests — champs: student (ref users) + course (ref courses) ────
  await VoucherRequestModel.create([
    // Clara demande un voucher pour Node Backend (approuvé)
    {
      _id: new Types.ObjectId(VOUCHER_REQUEST_IDS.claraNodeBackend),
      course: new Types.ObjectId(COURSE_IDS.nodeBackend),
      createdAt: new Date(),
      plan: new Types.ObjectId(PLAN_IDS.max),
      requestedAt: new Date("2026-03-01"),
      status: "approved",
      student: new Types.ObjectId(SEED_IDS.student3),
      updatedAt: new Date(),
    },
    // David demande un voucher pour Data Science (en attente)
    {
      _id: new Types.ObjectId(VOUCHER_REQUEST_IDS.davidDataScience),
      course: new Types.ObjectId(COURSE_IDS.dataScience),
      createdAt: new Date(),
      plan: new Types.ObjectId(PLAN_IDS.pro),
      requestedAt: new Date("2026-03-05"),
      status: "pending",
      student: new Types.ObjectId(SEED_IDS.student4),
      updatedAt: new Date(),
    },
    // Emma demande un voucher pour Web Dev (rejeté)
    {
      _id: new Types.ObjectId(VOUCHER_REQUEST_IDS.emmaWebDev),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      createdAt: new Date(),
      plan: new Types.ObjectId(PLAN_IDS.normal),
      requestedAt: new Date("2026-03-10"),
      status: "rejected",
      student: new Types.ObjectId(SEED_IDS.student5),
      updatedAt: new Date(),
    },
    // Student3 demande voucher pour Data Science (approuvé)
    {
      _id: new Types.ObjectId(VOUCHER_REQUEST_IDS.student3DataScience),
      course: new Types.ObjectId(COURSE_IDS.dataScience),
      createdAt: new Date(),
      plan: new Types.ObjectId(PLAN_IDS.pro),
      requestedAt: new Date("2026-03-12"),
      status: "approved",
      student: new Types.ObjectId(SEED_IDS.student3),
      updatedAt: new Date(),
    },
  ] as any)

  console.log("  ✅ Vouchers seeded (5 vouchers, 4 voucher requests)")
}
