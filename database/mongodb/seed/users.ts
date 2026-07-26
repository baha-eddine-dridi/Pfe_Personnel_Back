import { Types } from "mongoose"

import { UserModel } from "../models/user"
import { generateId } from "./generate-id"

// ── User IDs (= _id in "users" collection, also used as FK by other seeds) ──
export const SEED_IDS = {
  admin: generateId(),
  instructor1: generateId(),
  instructor2: generateId(),
  student1: generateId(),
  student2: generateId(),
  student3: generateId(),
  student4: generateId(),
  student5: generateId(),
}

export async function seedUsers() {
  await UserModel.deleteMany({
    _id: { $in: Object.values(SEED_IDS).map((id) => new Types.ObjectId(id)) },
  })

  await UserModel.create([
    // ── Admin ────────────────────────────────────────────────────────────────
    {
      _id: new Types.ObjectId(SEED_IDS.admin),
      avatar:
        "https://ui-avatars.com/api/?name=Fedi+Abdouli&background=9810fa&color=fff",
      email: "fedi.abd01@gmail.com",
      fullName: "Fedi Abdouli",
      provider: "google",
      role: "admin",
      status: "active",
      userId: SEED_IDS.admin,
    },
    // ── Instructors ──────────────────────────────────────────────────────────
    {
      _id: new Types.ObjectId(SEED_IDS.instructor1),
      avatar:
        "https://ui-avatars.com/api/?name=Jean+Leclerc&background=f59e0b&color=fff",
      email: "jean.leclerc@example.com",
      fullName: "Jean Leclerc",
      provider: "google",
      role: "instructor",
      status: "active",
      userId: SEED_IDS.instructor1,
    },
    {
      _id: new Types.ObjectId(SEED_IDS.instructor2),
      avatar:
        "https://ui-avatars.com/api/?name=Sarah+Hassan&background=ec4899&color=fff",
      email: "sarah.hassan@example.com",
      fullName: "Dr. Sarah Hassan",
      provider: "google",
      role: "instructor",
      status: "active",
      userId: SEED_IDS.instructor2,
    },
    // ── Students ─────────────────────────────────────────────────────────────
    {
      _id: new Types.ObjectId(SEED_IDS.student1),
      avatar:
        "https://ui-avatars.com/api/?name=Alice+Martin&background=0ea5e9&color=fff",
      email: "alice.martin@example.com",
      fullName: "Alice Martin",
      provider: "google",
      role: "student",
      status: "active",
      userId: SEED_IDS.student1,
    },
    {
      _id: new Types.ObjectId(SEED_IDS.student2),
      avatar:
        "https://ui-avatars.com/api/?name=Bob+Dupont&background=22c55e&color=fff",
      email: "bob.dupont@example.com",
      fullName: "Bob Dupont",
      provider: "google",
      role: "student",
      status: "active",
      userId: SEED_IDS.student2,
    },
    {
      _id: new Types.ObjectId(SEED_IDS.student3),
      avatar:
        "https://ui-avatars.com/api/?name=Clara+Petit&background=ef4444&color=fff",
      email: "clara.petit@example.com",
      fullName: "Clara Petit",
      provider: "google",
      role: "student",
      status: "active",
      userId: SEED_IDS.student3,
    },
    {
      _id: new Types.ObjectId(SEED_IDS.student4),
      avatar:
        "https://ui-avatars.com/api/?name=David+Moreau&background=8b5cf6&color=fff",
      email: "david.moreau@example.com",
      fullName: "David Moreau",
      provider: "google",
      role: "student",
      status: "active",
      userId: SEED_IDS.student4,
    },
    {
      _id: new Types.ObjectId(SEED_IDS.student5),
      avatar:
        "https://ui-avatars.com/api/?name=Emma+Leroy&background=14b8a6&color=fff",
      email: "emma.leroy@example.com",
      fullName: "Emma Leroy",
      provider: "google",
      role: "student",
      status: "active",
      userId: SEED_IDS.student5,
    },
  ])

  console.log("  ✅ Users seeded (1 admin, 2 instructors, 5 students)")
}
