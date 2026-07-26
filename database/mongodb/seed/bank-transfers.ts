import { Types } from "mongoose"

import { BankTransferModel } from "../models/bank-transfer"
import { generateId } from "./generate-id"
import { SUBSCRIPTION_IDS } from "./subscriptions"

export async function seedBankTransfers() {
  const BANK_TRANSFER_IDS = Array.from({ length: 8 }, () => generateId())

  await BankTransferModel.deleteMany({
    _id: {
      $in: BANK_TRANSFER_IDS.map((id) => new Types.ObjectId(id)),
    },
  })

  await BankTransferModel.create([
    // Alice — Web Dev (accepted)
    {
      _id: new Types.ObjectId(BANK_TRANSFER_IDS[0]),
      bankTransferDocumentURL:
        "content/bank-transfers/alice-webdev-transfer.pdf",
      reviewedAt: new Date("2026-03-09"),
      status: "accepted",
      submittedAt: new Date("2026-03-08"),
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.aliceWebDev),
    },
    // Alice — Data Science (accepted)
    {
      _id: new Types.ObjectId(BANK_TRANSFER_IDS[1]),
      bankTransferDocumentURL:
        "content/bank-transfers/alice-datascience-transfer.pdf",
      reviewedAt: new Date("2026-03-09"),
      status: "accepted",
      submittedAt: new Date("2026-03-08"),
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.aliceDataScience),
    },
    // Bob — Web Dev (accepted)
    {
      _id: new Types.ObjectId(BANK_TRANSFER_IDS[2]),
      bankTransferDocumentURL: "content/bank-transfers/bob-webdev-transfer.pdf",
      reviewedAt: new Date("2026-03-10"),
      status: "accepted",
      submittedAt: new Date("2026-03-09"),
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.bobWebDev),
    },
    // Bob — Node Backend (pending)
    {
      _id: new Types.ObjectId(BANK_TRANSFER_IDS[3]),
      bankTransferDocumentURL:
        "content/bank-transfers/bob-nodebackend-transfer.pdf",
      status: "pending",
      submittedAt: new Date("2026-03-11"),
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.bobNodeBackend),
    },
    // Clara — Node Backend (accepted)
    {
      _id: new Types.ObjectId(BANK_TRANSFER_IDS[4]),
      bankTransferDocumentURL:
        "content/bank-transfers/clara-nodebackend-transfer.pdf",
      reviewedAt: new Date("2026-03-14"),
      status: "accepted",
      submittedAt: new Date("2026-03-13"),
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.claraNodeBackend),
    },
    // David — Web Dev (accepted)
    {
      _id: new Types.ObjectId(BANK_TRANSFER_IDS[5]),
      bankTransferDocumentURL:
        "content/bank-transfers/david-webdev-transfer.pdf",
      reviewedAt: new Date("2026-03-19"),
      status: "accepted",
      submittedAt: new Date("2026-03-18"),
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.davidWebDev),
    },
    // David — Data Science (pending)
    {
      _id: new Types.ObjectId(BANK_TRANSFER_IDS[6]),
      bankTransferDocumentURL:
        "content/bank-transfers/david-datascience-transfer.pdf",
      status: "pending",
      submittedAt: new Date("2026-03-20"),
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.davidDataScience),
    },
    // Emma — Data Science (accepted)
    {
      _id: new Types.ObjectId(BANK_TRANSFER_IDS[7]),
      bankTransferDocumentURL:
        "content/bank-transfers/emma-datascience-transfer.pdf",
      reviewedAt: new Date("2026-03-17"),
      status: "accepted",
      submittedAt: new Date("2026-03-16"),
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.emmaDataScience),
    },
  ] as any[])

  console.log("  ✅ Bank transfers seeded (8 bank transfers)")
}
