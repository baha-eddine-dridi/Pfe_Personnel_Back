/**
 * blob-seed-generator.ts
 *
 * AdaptÃ© au format RÃ‰EL des blobs Azure du projet.
 *
 * â”€â”€â”€ Ce que fait ce script â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
 *  1. TÃ©lÃ©charge python/python-course-metadata.json (ou le chemin passÃ© en arg)
 *  2. Extrait titre FR, description FR, cover
 *  3. Upload la description FR comme blob JSON â†’ descriptionURL
 *  4. DÃ©couvre les dossiers de modules en listant les blobs Azure
 *  5. Pour chaque leÃ§on : tÃ©lÃ©charge â†’ supprime "questions" â†’ rÃ©upload
 *  6. GÃ©nÃ¨re database/mongodb/seed/courses.ts avec les vrais URLs blob
 *  7. Puis tu lances `pnpm mongoose:seed:run`
 *
 * â”€â”€â”€ Usage â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
 *  pnpm seed:from-blob                               (utilise COURSE_METADATA_BLOB depuis .env)
 *  pnpm seed:from-blob python/python-course-metadata.json
 *
 * â”€â”€â”€ Format attendu du metadata (ton vrai format) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
 *  {
 *    "metadata": {
 *      "slug": "teen-python-curriculum",
 *      "title": [{"content":"...", "language":"fr"}, ...],
 *      "description": [{"content":{"heading":"...","elements":[...]}, "language":"fr"}, ...],
 *      "cover": {"code":"python-teens-cover", "alt":"...", "title":"...", "description":"..."},
 *      "metaTags": ["python", ...]
 *    },
 *    "modules": [
 *      {
 *        "title": [{"content":"Introduction","language":"fr"}, ...],
 *        "lessons": [
 *          {
 *            "title": [{"content":"Bienvenue...","language":"fr"}, ...],
 *            "difficulty": 1,
 *            ...
 *          }
 *        ]
 *      }
 *    ]
 *  }
 *
 * â”€â”€â”€ Format attendu des fichiers lesson (ton vrai format) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
 *  {
 *    "metadata": {"title":"...","slug":"...","language":"fr",...},
 *    "content": {"heading":"...","elements":[...]},
 *    "questions": [...]   â† sera supprimÃ©
 *  }
 */

import { BlobServiceClient, ContainerClient } from "@azure/storage-blob"
import * as dotenv from "dotenv"
import * as fs from "fs"
import * as path from "path"

import { generateId } from "./generate-id"

// â”€â”€ Charger .env â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
dotenv.config({ path: path.join(__dirname, "../../../.env") })

// â”€â”€ Types correspondant au vrai format Azure â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

interface CourseCover {
  alt: string
  code: string
  description: string
  title: string
}

interface CourseMetadataFile {
  metadata: {
    cover: CourseCover
    defaultLanguage: string
    description: MultilingualContent[]
    metaTags: string[]
    slug: string
    title: MultilingualString[]
  }
  modules: ModuleMeta[]
}

interface LessonMeta {
  contains_code_example: boolean
  contains_diagrams: boolean
  contains_images: boolean
  contains_video: boolean
  difficulty: number
  objectives: string[]
  title: MultilingualString[]
}

interface ModuleMeta {
  lessons: LessonMeta[]
  title: MultilingualString[]
}

interface MultilingualContent {
  content: {
    elements: unknown[]
    heading: string
  }
  language: string
}

interface MultilingualString {
  content: string
  language: string
}

/** Fichier leÃ§on stockÃ© dans Azure (ton vrai format) */
interface RawLessonFile {
  [key: string]: unknown
  content: {
    elements: unknown[]
    heading: string
  }
  metadata: {
    description: string
    difficulty: number
    estimatedTime: number
    language: string
    slug: string
    tags: string[]
    title: string
  }
  questions?: unknown[] // sera supprimÃ©
}

// â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

interface SeedLesson {
  blobUrl: string
  difficulty: number
  id: string
  questions: SeedQuizQuestion[]
  title: string
}

interface SeedModule {
  id: string
  lessons: SeedLesson[]
  title: string
}

interface SeedQuizQuestion {
  id: string
  idealOptions: number[]
  options: string[]
  question: string
  score: number
}

/** Construit l'URL publique d'un blob */
function blobPublicUrl(blobPath: string): string {
  const connStr = process.env.AZURE_STORAGE_CONNECTION_STRING ?? ""
  const accountName = connStr.match(/AccountName=([^;]+)/)?.[1]
  if (!accountName)
    throw new Error(
      "Impossible d'extraire AccountName depuis AZURE_STORAGE_CONNECTION_STRING",
    )
  const container = getContainerName()
  return `https://${accountName}.blob.core.windows.net/${container}/${blobPath}`
}

/** DÃ©rive le slug du dossier module depuis son index et son titre anglais
 *  Ex: index=0, title="Introduction" â†’ "module-01-introduction"
 */
function deriveModuleSlug(
  index: number,
  titleArr: MultilingualString[],
): string {
  const enTitle =
    titleArr.find((x) => x.language === "en")?.content ??
    titleArr[0]?.content ??
    `module-${index + 1}`
  const num = String(index + 1).padStart(2, "0")
  const slug = enTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  return `module-${num}-${slug}`
}

/** TÃ©lÃ©charger un blob JSON */
async function downloadJson<T>(
  containerClient: ContainerClient,
  blobPath: string,
): Promise<T> {
  const blobClient = containerClient.getBlobClient(blobPath)
  const downloadResponse = await blobClient.download(0)
  const chunks: Buffer[] = []
  for await (const chunk of downloadResponse.readableStreamBody as NodeJS.ReadableStream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as string))
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf-8")) as T
}

/** Extrait le contenu FR d'un tableau multilingue de contenu riche */
function extractFrContent(
  arr: MultilingualContent[],
  fallbackLang = "en",
): { elements: unknown[]; heading: string } | null {
  const fr = arr.find((x) => x.language === "fr")
  if (fr) return fr.content
  const fallback = arr.find((x) => x.language === fallbackLang)
  if (fallback) return fallback.content
  return arr[0]?.content ?? null
}

/** Extrait le contenu FR d'un tableau multilingue de strings */
function extractFrString(
  arr: MultilingualString[],
  fallbackLang = "en",
): string {
  const fr = arr.find((x) => x.language === "fr")
  if (fr) return fr.content
  const fallback = arr.find((x) => x.language === fallbackLang)
  if (fallback) return fallback.content
  return arr[0]?.content ?? ""
}

function generateCoursesTs(
  courseTitle: string,
  courseId: string,
  coverURL: string,
  descriptionURL: string,
  modules: SeedModule[],
): string {
  const totalLessons = modules.reduce((s, m) => s + m.lessons.length, 0)

  const lines: string[] = [
    `/**`,
    ` * courses.ts â€” AUTO-GÃ‰NÃ‰RÃ‰ par blob-seed-generator.ts`,
    ` * Ne pas modifier manuellement.`,
    ` * Pour rÃ©gÃ©nÃ©rer: pnpm seed:from-blob`,
    ` */`,
    `import { Types } from "mongoose"`,
    ``,
    `import { CourseModel } from "../models/course"`,
    `import { LessonModel } from "../models/lesson"`,
    `import { ModuleModel } from "../models/module"`,
    `import { QuizQuestionModel } from "../models/quiz-question"`,
    `import { CATEGORY_IDS } from "./categories"`,
    ``,
    `// â”€â”€ IDs stables â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€`,
    `export const COURSE_IDS = { main: "${courseId}", webDev: "${courseId}", dataScience: "${courseId}", nodeBackend: "${courseId}" }`,
    `export const QUIZ_IDS: Record<string, string> = {}`,
    ``,
    `export const MODULE_IDS: Record<string, string> = {`,
    ...modules.map((m, i) => `  module_${i}: "${m.id}",`),
    `}`,
    ``,
    `export const LESSON_IDS: Record<string, string> = {`,
    ...modules.flatMap((m, mi) =>
      m.lessons.map((l, li) => `  lesson_${mi}_${li}: "${l.id}",`),
    ),
    `}`,
    ``,
    `export async function seedCourses() {`,
    `  await CourseModel.deleteMany({})`,
    `  await ModuleModel.deleteMany({})`,
    `  await LessonModel.deleteMany({})`,
    `  await QuizQuestionModel.deleteMany({})`,
    ``,
    `  // â”€â”€ Course â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€`,
    `  await CourseModel.create([{`,
    `    _id: new Types.ObjectId("${courseId}"),`,
    `    category: new Types.ObjectId(CATEGORY_IDS.dataScience),`,
    `    coverURL: ${JSON.stringify(coverURL)},`,
    `    descriptionURL: ${JSON.stringify(descriptionURL)},`,
    `    enrollmentsCount: 0,`,
    `    lessonsCount: ${totalLessons},`,
    `    modulesCount: ${modules.length},`,
    `    price: 120,`,
    `    rate: 4.7,`,
    `    title: ${JSON.stringify(courseTitle)},`,
    `  }])`,
    ``,
    `  // â”€â”€ Modules â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€`,
    `  await ModuleModel.create([`,
    ...modules.map((m, mi) => {
      const prevId = mi > 0 ? modules[mi - 1].id : null
      const nextId = mi < modules.length - 1 ? modules[mi + 1].id : null
      return [
        `    {`,
        `      _id: new Types.ObjectId("${m.id}"),`,
        `      course: new Types.ObjectId("${courseId}"),`,
        `      lessonsCount: ${m.lessons.length},`,
        prevId
          ? `      previousModule: new Types.ObjectId("${prevId}"),`
          : null,
        nextId ? `      nextModule: new Types.ObjectId("${nextId}"),` : null,
        `      title: ${JSON.stringify(m.title)},`,
        `    },`,
      ]
        .filter(Boolean)
        .join("\n")
    }),
    `  ])`,
    ``,
    `  // â”€â”€ Lessons â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€`,
    `  await LessonModel.create([`,
    ...modules.flatMap((m, mi) =>
      m.lessons.map((l, li) => {
        const prevId = li > 0 ? m.lessons[li - 1].id : null
        const nextId = li < m.lessons.length - 1 ? m.lessons[li + 1].id : null
        return [
          `    {`,
          `      _id: new Types.ObjectId("${l.id}"),`,
          `      contentURL: ${JSON.stringify(l.blobUrl)},`,
          `      module: new Types.ObjectId("${m.id}"),`,
          prevId
            ? `      previousLesson: new Types.ObjectId("${prevId}"),`
            : null,
          nextId ? `      nextLesson: new Types.ObjectId("${nextId}"),` : null,
          `      questionsCount: ${l.questions.length},`,
          `      quizScore: 0,`,
          `      title: ${JSON.stringify(l.title)},`,
          `    },`,
        ]
          .filter(Boolean)
          .join("\n")
      }),
    ),
    `  ])`,
    ``,
    `  // â”€â”€â”€ Quiz Questions â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€`,
    `  const quizDocs: Array<Record<string, unknown>> = [`,
    ...modules.flatMap((m) =>
      m.lessons.flatMap((l) =>
        l.questions.map(
          (q) =>
            `    { _id: new Types.ObjectId("${q.id}"), lesson: new Types.ObjectId("${l.id}"), type: "choice", question: ${JSON.stringify(q.question)}, score: ${q.score}, options: ${JSON.stringify(q.options)}, idealOptions: ${JSON.stringify(q.idealOptions)} },`,
        ),
      ),
    ),
    `  ]`,
    `  if (quizDocs.length > 0) { await QuizQuestionModel.create(quizDocs) }`,
    ``,
    `  console.log("âœ… Cours seedÃ©: ${courseTitle}")`,
    `}`,
  ]

  return lines.join("\n") + "\n"
}

// â”€â”€ GÃ©nÃ©ration du fichier seed TypeScript â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function getBlobServiceClient(): BlobServiceClient {
  const connStr = process.env.AZURE_STORAGE_CONNECTION_STRING
  if (!connStr)
    throw new Error("AZURE_STORAGE_CONNECTION_STRING manquant dans .env")
  return BlobServiceClient.fromConnectionString(connStr)
}

function getContainerName(): string {
  const name = process.env.AZURE_STORAGE_CONTAINER_NAME
  if (!name) throw new Error("AZURE_STORAGE_CONTAINER_NAME manquant dans .env")
  return name
}

/** Lister tous les blobs avec un prÃ©fixe donnÃ© et retourner leurs noms */
async function listBlobNames(
  containerClient: ContainerClient,
  prefix: string,
): Promise<string[]> {
  const names: string[] = []
  for await (const blob of containerClient.listBlobsFlat({ prefix })) {
    names.push(blob.name)
  }
  return names
}

async function main() {
  // Chemin du fichier metadata dans le container
  const metaBlobPath = process.argv[2] ?? process.env.COURSE_METADATA_BLOB

  if (!metaBlobPath) {
    console.error(
      "âŒ Fournir le chemin blob dans le container ou dÃ©finir COURSE_METADATA_BLOB dans .env\n" +
        "   Ex: pnpm seed:from-blob python/python-course-metadata.json",
    )
    process.exit(1)
  }

  console.log("\nðŸš€ DÃ©marrage blob-seed-generator\n")

  const blobSvc = getBlobServiceClient()
  const containerClient = blobSvc.getContainerClient(getContainerName())
  await containerClient.createIfNotExists({ access: "blob" })

  // â”€â”€ 1. TÃ©lÃ©charger le metadata du cours â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  console.log(`ðŸ“¥ TÃ©lÃ©chargement metadata: ${metaBlobPath}`)
  const raw = await downloadJson<CourseMetadataFile>(
    containerClient,
    metaBlobPath,
  )

  const courseSlug = raw.metadata.slug
  const courseTitle = extractFrString(raw.metadata.title)

  // PrÃ©fixe de base pour tous les blobs de ce cours (ex: "python/")
  const coursePrefix = metaBlobPath.substring(
    0,
    metaBlobPath.lastIndexOf("/") + 1,
  )

  console.log(`   Titre FR: "${courseTitle}"`)
  console.log(`   Slug: ${courseSlug}`)
  console.log(`   Modules: ${raw.modules.length}`)

  // â”€â”€ 2. Uploader la description FR comme blob JSON â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const frDescription = extractFrContent(raw.metadata.description)
  const descBlobPath = `${coursePrefix}descriptions/${courseSlug}-description-fr.json`
  if (frDescription) {
    await uploadJson(containerClient, descBlobPath, frDescription)
    console.log(`   âœ… Description FR uploadÃ©e: ${descBlobPath}`)
  }
  const descriptionURL = blobPublicUrl(descBlobPath)

  // â”€â”€ 3. Cover URL â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // La cover est stockÃ©e sous python/covers/<code> (l'extension dÃ©pend du fichier existant)
  // Try png then jpg; otherwise keep a fallback URL to adjust manually.
  const coverBlobPathBase = `${coursePrefix}covers/${raw.metadata.cover.code}`
  const coverBlobsFound = await listBlobNames(
    containerClient,
    coverBlobPathBase,
  )
  const coverBlobPath =
    coverBlobsFound[0] ?? // premier fichier trouvÃ© avec ce prÃ©fixe
    `${coverBlobPathBase}.jpg` // fallback
  const coverURL = blobPublicUrl(coverBlobPath)
  if (!coverBlobsFound.length) {
    console.warn(
      `   Cover not found at: ${coverBlobPathBase}.*; generated URL uses .jpg by default`,
    )
  } else {
    console.log(`   âœ… Cover: ${coverBlobPath}`)
  }

  // â”€â”€ 4. GÃ©nÃ©rer les IDs du cours â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const courseId = generateId()
  const seedModules: SeedModule[] = []

  // â”€â”€ 5. Traiter chaque module â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  console.log("\nðŸ§¹ Traitement des modules et leÃ§ons...\n")

  for (let mi = 0; mi < raw.modules.length; mi++) {
    const moduleMeta = raw.modules[mi]
    const moduleId = generateId()
    const moduleFrTitle = extractFrString(moduleMeta.title)
    const moduleSlug = deriveModuleSlug(mi, moduleMeta.title)
    const modulePrefix = `${coursePrefix}modules/${moduleSlug}/`

    console.log(
      `  Module ${mi + 1}: "${moduleFrTitle}" (dossier: ${moduleSlug})`,
    )
    // Lister tous les blobs JSON dans ce dossier
    const allBlobsInModule = await listBlobNames(containerClient, modulePrefix)

    // Structure reelle: <module>/<lesson-slug>/fr.json (+ ar.json, en.json)
    // Extraire les sous-dossiers uniques (lesson-slugs), puis ne garder que fr.json
    const lessonSubfolders = [
      ...new Set(
        allBlobsInModule
          .filter((p) => p.endsWith(".json"))
          .map((p) => {
            const rel = p.slice(modulePrefix.length) // "lesson-01-.../fr.json"
            const parts = rel.split("/")
            return parts.length >= 2 ? parts[0] : null
          })
          .filter((s): s is string => s !== null),
      ),
    ].sort() // tri alphabetique = ordre naturel des lecons

    if (lessonSubfolders.length === 0) {
      console.warn(
        `    Warning: Aucun fichier JSON trouve dans ${modulePrefix}`,
      )
    }

    const seedLessons: SeedLesson[] = []

    for (let li = 0; li < lessonSubfolders.length; li++) {
      const lessonSlug = lessonSubfolders[li]
      // Ne garder que le fichier fr.json de ce sous-dossier
      const blobPath = `${modulePrefix}${lessonSlug}/fr.json`
      const lessonId = generateId()

      // Titre de la lecon depuis le metadata du cours (par index)
      const lessonMetaEntry = moduleMeta.lessons[li]
      const lessonFrTitle = lessonMetaEntry
        ? extractFrString(lessonMetaEntry.title)
        : lessonSlug

      console.log(`    LeÃ§on ${li + 1}: "${lessonFrTitle}"`)
      console.log(`      Blob: ${blobPath}`)

      // TÃ©lÃ©charger la leÃ§on
      let lessonRaw: RawLessonFile
      try {
        lessonRaw = await downloadJson<RawLessonFile>(containerClient, blobPath)
      } catch (err) {
        console.warn(`      Download failed: ${String(err)}`)
        seedLessons.push({
          blobUrl: blobPublicUrl(blobPath),
          difficulty: lessonMetaEntry?.difficulty ?? 1,
          id: lessonId,
          questions: [],
          title: lessonFrTitle,
        })
        continue
      }

      // Extraire les questions AVANT suppression (pour seeder en MongoDB)
      const rawQ = Array.isArray(lessonRaw.questions)
        ? (lessonRaw.questions as Record<string, unknown>[])
        : []
      const seedQuestions: SeedQuizQuestion[] = rawQ
        .filter(
          (q) => q["kind"] === "choice-question" && q["choiceQuestion"] != null,
        )
        .map((q): SeedQuizQuestion => {
          const cq = q["choiceQuestion"] as Record<string, unknown>
          return {
            id: generateId(),
            idealOptions: Array.isArray(cq["idealOptions"])
              ? (cq["idealOptions"] as unknown[]).map(Number)
              : [],
            options: Array.isArray(cq["choices"])
              ? (cq["choices"] as unknown[]).map(String)
              : [],
            question: String(cq["headline"] ?? ""),
            score:
              typeof cq["score"] === "number" ? (cq["score"] as number) : 1,
          }
        })

      // Supprimer les questions du fichier blob (affichage uniquement)
      const { questions: _questions, ...cleanLesson } = lessonRaw
      if (cleanLesson.metadata) {
        cleanLesson.metadata.language = "fr"
      }

      await uploadJson(containerClient, blobPath, cleanLesson)
      console.log(
        `      OK: nettoye, ${seedQuestions.length} questions sauvegardees`,
      )

      seedLessons.push({
        blobUrl: blobPublicUrl(blobPath),
        difficulty:
          lessonMetaEntry?.difficulty ?? cleanLesson.metadata?.difficulty ?? 1,
        id: lessonId,
        questions: seedQuestions,
        title: lessonFrTitle,
      })
    }

    seedModules.push({
      id: moduleId,
      lessons: seedLessons,
      title: moduleFrTitle,
    })
  }

  // â”€â”€ 6. GÃ©nÃ©rer le fichier courses.ts â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const newCoursesTs = generateCoursesTs(
    courseTitle,
    courseId,
    coverURL,
    descriptionURL,
    seedModules,
  )

  const outPath = path.join(__dirname, "courses.ts")
  fs.writeFileSync(outPath, newCoursesTs, "utf-8")

  // â”€â”€ 7. RÃ©sumÃ© â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const totalLessons = seedModules.reduce((s, m) => s + m.lessons.length, 0)
  console.log(`\nâœ… TerminÃ© !`)
  console.log(`   Cours  : "${courseTitle}"`)
  console.log(`   Modules: ${seedModules.length}`)
  console.log(`   LeÃ§ons : ${totalLessons}`)
  console.log(`   Seed   : ${outPath}`)
  console.log(`\nðŸ’¡ Pour seeder MongoDB maintenant:`)
  console.log(`     pnpm mongoose:seed:run\n`)
}

// â”€â”€ Main â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

/** Uploader un objet JSON vers Azure Blob (Ã©crase si existe) */
async function uploadJson(
  containerClient: ContainerClient,
  blobPath: string,
  data: unknown,
): Promise<void> {
  const blockBlobClient = containerClient.getBlockBlobClient(blobPath)
  const content = JSON.stringify(data, null, 2)
  await blockBlobClient.upload(content, Buffer.byteLength(content), {
    blobHTTPHeaders: { blobContentType: "application/json" },
    overwrite: true,
  } as Parameters<typeof blockBlobClient.upload>[2])
}

main().catch((err: unknown) => {
  console.error("âŒ Erreur:", err instanceof Error ? err.message : err)
  process.exit(1)
})
