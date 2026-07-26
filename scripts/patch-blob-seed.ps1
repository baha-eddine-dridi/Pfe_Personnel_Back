$fp = "C:\Users\Lenovo\Desktop\learning-opus-VFedi\learning-platform-server-v1\database\mongodb\seed\blob-seed-generator.ts"
$lines = [System.IO.File]::ReadAllLines($fp)
Write-Output "Original: $($lines.Length) lines"

# ─────────────────────────────────────────────────────────────────────────────
# PATCH 1: Replace SeedLesson interface (lines 228-233) with SeedQuizQuestion
#          interface + extended SeedLesson with questions field
# ─────────────────────────────────────────────────────────────────────────────
$p1new = @(
  'interface SeedQuizQuestion {',
  '  id: string',
  '  question: string',
  '  options: string[]',
  '  idealOptions: number[]',
  '  score: number',
  '}',
  '',
  'interface SeedLesson {',
  '  id: string',
  '  title: string',
  '  blobUrl: string',
  '  difficulty: number',
  '  questions: SeedQuizQuestion[]',
  '}'
)
$lines = $lines[0..227] + $p1new + $lines[234..($lines.Length - 1)]
Write-Output "After P1: $($lines.Length) lines"

# ─────────────────────────────────────────────────────────────────────────────
# PATCH 2: Replace "Supprimer le bloc questions" + clean + push block
#          with: extract questions → clean → push with questions[]
# ─────────────────────────────────────────────────────────────────────────────
$p2start = -1
for ($i = 0; $i -lt $lines.Count; $i++) {
  if ($lines[$i] -match "Supprimer le bloc questions") { $p2start = $i; break }
}
# The block to replace ends at the first "      })" after p2start (closing seedLessons.push)
$p2end = -1
for ($i = $p2start + 1; $i -lt $lines.Count; $i++) {
  if ($lines[$i] -match "^\s{6}\}\)$") { $p2end = $i; break }
}
Write-Output "P2 block: lines $p2start to $p2end"
Write-Output "  start: $($lines[$p2start])"
Write-Output "  end  : $($lines[$p2end])"

$p2new = @(
  '      // Extraire les questions AVANT suppression (pour seeder en MongoDB)',
  '      const rawQ = Array.isArray(lessonRaw.questions) ? (lessonRaw.questions as Record<string, unknown>[]) : []',
  '      const seedQuestions: SeedQuizQuestion[] = rawQ.map((q) => ({',
  '        id: generateId(),',
  '        question: String(q["question"] ?? ""),',
  '        options: Array.isArray(q["options"]) ? (q["options"] as unknown[]).map(String) : [],',
  '        idealOptions: Array.isArray(q["idealOptions"])',
  '          ? (q["idealOptions"] as unknown[]).map(Number)',
  '          : Array.isArray(q["correctOptions"])',
  '            ? (q["correctOptions"] as unknown[]).map(Number)',
  '            : [],',
  '        score: typeof q["score"] === "number" ? (q["score"] as number) : 1,',
  '      }))',
  '',
  '      // Supprimer les questions du fichier blob (affichage uniquement)',
  '      const { questions: _questions, ...cleanLesson } = lessonRaw',
  '      if (cleanLesson.metadata) { cleanLesson.metadata.language = "fr" }',
  '',
  '      await uploadJson(containerClient, blobPath, cleanLesson)',
  '      console.log(`      OK: nettoye, ${seedQuestions.length} questions sauvegardees`)',
  '',
  '      seedLessons.push({',
  '        id: lessonId,',
  '        title: lessonFrTitle,',
  '        blobUrl: blobPublicUrl(blobPath),',
  '        difficulty: lessonMetaEntry?.difficulty ?? (cleanLesson.metadata?.difficulty ?? 1),',
  '        questions: seedQuestions,',
  '      })'
)
$lines = $lines[0..($p2start - 1)] + $p2new + $lines[($p2end + 1)..($lines.Length - 1)]
Write-Output "After P2: $($lines.Length) lines"

# ─────────────────────────────────────────────────────────────────────────────
# PATCH 3: In the fallback seedLessons.push (inside the catch block), add questions: []
# ─────────────────────────────────────────────────────────────────────────────
for ($i = 0; $i -lt $lines.Count; $i++) {
  if ($lines[$i] -match "difficulty: lessonMetaEntry\?\.(difficulty)" -and $lines[$i] -match "\}\)") {
    $lines[$i] = $lines[$i] -replace "difficulty: lessonMetaEntry\?\.(difficulty.*)\}\)", "difficulty: lessonMetaEntry?.`$1, questions: [] })"
    Write-Output "P3 patched line $i"
    break
  }
}

# ─────────────────────────────────────────────────────────────────────────────
# PATCH 4: Update generateCoursesTs to include QuizQuestion seed
# Find the "await LessonModel.create" section and add quiz question seeding after it
# ─────────────────────────────────────────────────────────────────────────────
$p4insert = -1
for ($i = 0; $i -lt $lines.Count; $i++) {
  if ($lines[$i] -match "console\.log.*Cours seed") { $p4insert = $i; break }
}
Write-Output "P4 insert before line: $p4insert"

$p4new = @(
  '  // -- Quiz Questions ---------------------------------------------------',
  '  const quizDocs = modules.flatMap((m) =>',
  '    m.lessons.flatMap((l) =>',
  '      l.questions.map((q) => ({',
  '        _id: new Types.ObjectId(q.id),',
  '        lesson: new Types.ObjectId(l.id),',
  '        question: JSON.stringify(q.question),',
  '        options: JSON.stringify(q.options),',
  '        idealOptions: JSON.stringify(q.idealOptions),',
  '        score: q.score,',
  '      }))',
  '    )',
  '  )',
  '  if (quizDocs.length > 0) {',
  '    await QuizQuestionModel.create(quizDocs)',
  '  }`,',
  ''
)

# Actually patch 4 is for the generated courses.ts string content.
# We need to find the line in generateCoursesTs that generates the console.log
# and insert quiz question seeding before it.
# The generated content lines look like: `  console.log("✅ Cours seedé: ${courseTitle}")`
$p4target = -1
for ($i = 0; $i -lt $lines.Count; $i++) {
  if ($lines[$i] -match '`  console\.log\(.*Cours seed') { $p4target = $i; break }
}
Write-Output "P4 target (in generated string): $p4target"

if ($p4target -gt 0) {
  $qzLines = @(
    '  `  // ─── Quiz Questions ─────────────────────────────────────────────────────`,',
    '  `  const quizDocs: Array<{ _id: Types.ObjectId; lesson: Types.ObjectId; question: string; options: string[]; idealOptions: number[]; score: number }> = [`,',
    "  ...modules.flatMap((m, _mi) => m.lessons.flatMap((l) => l.questions.map((q) => (" + '`    { _id: new Types.ObjectId("${q.id}"), lesson: new Types.ObjectId("${l.id}"), question: ${JSON.stringify(q.question)}, options: ${JSON.stringify(q.options)}, idealOptions: ${JSON.stringify(q.idealOptions)}, score: ${q.score} },`' + ")))),",
    '  `  ]`,',
    '  `  if (quizDocs.length > 0) { await QuizQuestionModel.create(quizDocs) }`,',
    '  ``,'
  )
  $lines = $lines[0..($p4target - 1)] + $qzLines + $lines[$p4target..($lines.Length - 1)]
  Write-Output "After P4: $($lines.Length) lines"
}

# ─────────────────────────────────────────────────────────────────────────────
# Save
# ─────────────────────────────────────────────────────────────────────────────
[System.IO.File]::WriteAllLines($fp, $lines, [System.Text.UTF8Encoding]::new($false))
Write-Output "SAVED: $($lines.Length) lines"
