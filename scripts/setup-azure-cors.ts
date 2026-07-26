/**
 * setup-azure-cors.ts
 *
 * Configure les règles CORS sur le service Azure Blob Storage pour
 * autoriser le frontend à charger les fichiers JSON des leçons.
 *
 * Usage:
 *   pnpm blob:setup-cors
 *
 * À relancer si tu ajoutes un nouveau domaine de production.
 */

import { BlobServiceClient } from "@azure/storage-blob"
import * as dotenv from "dotenv"
import * as path from "path"

dotenv.config({ path: path.join(__dirname, "../.env") })

async function main() {
  const connStr = process.env.AZURE_STORAGE_CONNECTION_STRING
  if (!connStr) {
    console.error("❌ AZURE_STORAGE_CONNECTION_STRING manquant dans .env")
    process.exit(1)
  }

  const blobSvc = BlobServiceClient.fromConnectionString(connStr)

  // Origines autorisées — ajoute ton domaine de production ici
  const allowedOrigins = [
    "http://localhost:3001",
    "http://localhost:3000",
    "http://localhost:4173",
    "https://app.opuslab-edtech.com",
    "https://opuslab-edtech.com",
    "https://admin.opuslab-edtech.com",
    "https://instructor.opuslab-edtech.com",
  ]

  console.log("🔧 Configuration CORS Azure Blob Storage...")
  console.log("   Origines autorisées:", allowedOrigins.join(", "))

  await blobSvc.setProperties({
    cors: [
      {
        allowedHeaders: "*",
        allowedMethods: "GET,PUT,HEAD,OPTIONS",
        allowedOrigins: allowedOrigins.join(","),
        exposedHeaders: "Content-Type,Content-Length,ETag",
        maxAgeInSeconds: 3600,
      },
    ],
  })

  // Vérification
  const props = await blobSvc.getProperties()
  console.log("\n✅ Règles CORS appliquées:")
  for (const rule of props.cors ?? []) {
    console.log(`   Origins : ${rule.allowedOrigins}`)
    console.log(`   Methods : ${rule.allowedMethods}`)
    console.log(`   MaxAge  : ${rule.maxAgeInSeconds}s`)
  }

  console.log("\n💡 Recharge la page du cours dans le navigateur.")
}

main().catch((err: unknown) => {
  console.error("❌ Erreur:", err instanceof Error ? err.message : err)
  process.exit(1)
})
