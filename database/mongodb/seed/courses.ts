/**
 * courses.ts â€” AUTO-GÃ‰NÃ‰RÃ‰ par blob-seed-generator.ts
 * Ne pas modifier manuellement.
 * Pour rÃ©gÃ©nÃ©rer: pnpm seed:from-blob
 */
import { Types } from "mongoose"

import { CourseModel } from "../models/course"
import { LessonModel } from "../models/lesson"
import { ModuleModel } from "../models/module"
import { QuizQuestionModel } from "../models/quiz-question"
import { CATEGORY_IDS } from "./categories"

// â”€â”€ IDs stables â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const COURSE_IDS = {
  dataScience: "19ecc7b684d14652cad00000",
  main: "19ecc7b684d14652cad00000",
  nodeBackend: "19ecc7b684d14652cad00000",
  webDev: "19ecc7b684d14652cad00000",
}
export const QUIZ_IDS: Record<string, string> = {}

export const MODULE_IDS: Record<string, string> = {
  module_0: "19ecc7b684d3b4daf0b00000",
  module_1: "19ecc7b6e383467f9eb00000",
  module_2: "19ecc7b74b97e00eaa000000",
  module_3: "19ecc7b750255ff45b000000",
  module_4: "19ecc7b754867fe9e1000000",
  module_5: "19ecc7b758f15355bbf00000",
  module_6: "19ecc7b75d236198af300000",
  module_7: "19ecc7b76302e65576100000",
  module_8: "19ecc7b770f2e9da3ce00000",
  module_9: "19ecc7b77669713451000000",
}

export const LESSON_IDS: Record<string, string> = {
  lesson_0_0: "19ecc7b695078ee325000000",
  lesson_0_1: "19ecc7b6a10313fc72600000",
  lesson_0_2: "19ecc7b6ad224597ed500000",
  lesson_0_3: "19ecc7b6bf038cba48700000",
  lesson_0_4: "19ecc7b6cad2dfbac2f00000",
  lesson_0_5: "19ecc7b6d8626d7521d00000",
  lesson_1_0: "19ecc7b6f4f2865422c00000",
  lesson_1_1: "19ecc7b70ad2a21529500000",
  lesson_1_2: "19ecc7b7173252a5ac000000",
  lesson_1_3: "19ecc7b72372289ac7e00000",
  lesson_1_4: "19ecc7b7302515126f000000",
  lesson_1_5: "19ecc7b73f233ced8c100000",
}

export async function seedCourses() {
  await CourseModel.deleteMany({})
  await ModuleModel.deleteMany({})
  await LessonModel.deleteMany({})
  await QuizQuestionModel.deleteMany({})

  // â”€â”€ Course â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  await CourseModel.create([
    {
      _id: new Types.ObjectId("19ecc7b684d14652cad00000"),
      category: new Types.ObjectId(CATEGORY_IDS.dataScience),
      coverURL:
        "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 630'><rect width='1200' height='630' fill='rgb(10,15,38)'/><rect x='40' y='40' width='1120' height='550' rx='28' fill='rgb(15,23,42)' stroke='rgb(30,41,59)' stroke-width='2'/><circle cx='980' cy='150' r='95' fill='rgb(59,130,246)' opacity='0.25'/><circle cx='1020' cy='190' r='140' fill='rgb(34,197,94)' opacity='0.2'/><rect x='110' y='140' width='170' height='170' rx='24' fill='rgb(59,130,246)'/><rect x='220' y='220' width='170' height='170' rx='24' fill='rgb(34,197,94)'/><circle cx='280' cy='260' r='18' fill='white'/><circle cx='220' cy='320' r='18' fill='white'/><text x='110' y='445' fill='white' font-size='64' font-family='Arial, sans-serif' font-weight='700'>Python pour Adolescents</text><text x='110' y='500' fill='rgb(148,163,184)' font-size='30' font-family='Arial, sans-serif'>Cours interactif • Quiz • Projets pratiques</text><rect x='110' y='530' width='340' height='12' rx='6' fill='rgb(59,130,246)'/><rect x='460' y='530' width='220' height='12' rx='6' fill='rgb(34,197,94)'/></svg>",
      descriptionURL:
        "https://opuslabstorages.blob.core.windows.net/learning-content/python/descriptions/teen-python-curriculum-description-fr.json",
      enrollmentsCount: 0,
      lessonsCount: 12,
      modulesCount: 10,
      price: 120,
      rate: 4.7,
      title: "Introduction à Python pour les adolescents",
    },
  ])

  // â”€â”€ Modules â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  await ModuleModel.create([
    {
      _id: new Types.ObjectId("19ecc7b684d3b4daf0b00000"),
      course: new Types.ObjectId("19ecc7b684d14652cad00000"),
      lessonsCount: 6,
      nextModule: new Types.ObjectId("19ecc7b6e383467f9eb00000"),
      title: "Introduction",
    },
    {
      _id: new Types.ObjectId("19ecc7b6e383467f9eb00000"),
      course: new Types.ObjectId("19ecc7b684d14652cad00000"),
      lessonsCount: 6,
      nextModule: new Types.ObjectId("19ecc7b74b97e00eaa000000"),
      previousModule: new Types.ObjectId("19ecc7b684d3b4daf0b00000"),
      title: "Variables, types et base de Python",
    },
    {
      _id: new Types.ObjectId("19ecc7b74b97e00eaa000000"),
      course: new Types.ObjectId("19ecc7b684d14652cad00000"),
      lessonsCount: 0,
      nextModule: new Types.ObjectId("19ecc7b750255ff45b000000"),
      previousModule: new Types.ObjectId("19ecc7b6e383467f9eb00000"),
      title: "Instructions conditionnelles et opérateurs logiques",
    },
    {
      _id: new Types.ObjectId("19ecc7b750255ff45b000000"),
      course: new Types.ObjectId("19ecc7b684d14652cad00000"),
      lessonsCount: 0,
      nextModule: new Types.ObjectId("19ecc7b754867fe9e1000000"),
      previousModule: new Types.ObjectId("19ecc7b74b97e00eaa000000"),
      title: "Listes et chaînes",
    },
    {
      _id: new Types.ObjectId("19ecc7b754867fe9e1000000"),
      course: new Types.ObjectId("19ecc7b684d14652cad00000"),
      lessonsCount: 0,
      nextModule: new Types.ObjectId("19ecc7b758f15355bbf00000"),
      previousModule: new Types.ObjectId("19ecc7b750255ff45b000000"),
      title: "Boucles: for et while",
    },
    {
      _id: new Types.ObjectId("19ecc7b758f15355bbf00000"),
      course: new Types.ObjectId("19ecc7b684d14652cad00000"),
      lessonsCount: 0,
      nextModule: new Types.ObjectId("19ecc7b75d236198af300000"),
      previousModule: new Types.ObjectId("19ecc7b754867fe9e1000000"),
      title: "Dictionnaires, tuples et ensembles",
    },
    {
      _id: new Types.ObjectId("19ecc7b75d236198af300000"),
      course: new Types.ObjectId("19ecc7b684d14652cad00000"),
      lessonsCount: 0,
      nextModule: new Types.ObjectId("19ecc7b76302e65576100000"),
      previousModule: new Types.ObjectId("19ecc7b758f15355bbf00000"),
      title: "Les fonctions",
    },
    {
      _id: new Types.ObjectId("19ecc7b76302e65576100000"),
      course: new Types.ObjectId("19ecc7b684d14652cad00000"),
      lessonsCount: 0,
      nextModule: new Types.ObjectId("19ecc7b770f2e9da3ce00000"),
      previousModule: new Types.ObjectId("19ecc7b75d236198af300000"),
      title: "Fichiers",
    },
    {
      _id: new Types.ObjectId("19ecc7b770f2e9da3ce00000"),
      course: new Types.ObjectId("19ecc7b684d14652cad00000"),
      lessonsCount: 0,
      nextModule: new Types.ObjectId("19ecc7b77669713451000000"),
      previousModule: new Types.ObjectId("19ecc7b76302e65576100000"),
      title: "Algorithmes de recherche et de tri",
    },
    {
      _id: new Types.ObjectId("19ecc7b77669713451000000"),
      course: new Types.ObjectId("19ecc7b684d14652cad00000"),
      lessonsCount: 0,
      previousModule: new Types.ObjectId("19ecc7b770f2e9da3ce00000"),
      title: "Projet pratique",
    },
  ])

  // â”€â”€ Lessons â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  await LessonModel.create([
    {
      _id: new Types.ObjectId("19ecc7b695078ee325000000"),
      contentURL:
        "https://opuslabstorages.blob.core.windows.net/learning-content/python/modules/module-01-introduction/lesson-01-welcome-to-python-course-kickoff/fr.json",
      module: new Types.ObjectId("19ecc7b684d3b4daf0b00000"),
      nextLesson: new Types.ObjectId("19ecc7b6a10313fc72600000"),
      questionsCount: 1,
      quizScore: 0,
      title: "Bienvenue dans Python: Lancement du cours",
    },
    {
      _id: new Types.ObjectId("19ecc7b6a10313fc72600000"),
      contentURL:
        "https://opuslabstorages.blob.core.windows.net/learning-content/python/modules/module-01-introduction/lesson-02-what-is-python/fr.json",
      module: new Types.ObjectId("19ecc7b684d3b4daf0b00000"),
      nextLesson: new Types.ObjectId("19ecc7b6ad224597ed500000"),
      previousLesson: new Types.ObjectId("19ecc7b695078ee325000000"),
      questionsCount: 1,
      quizScore: 0,
      title: "Qu'est-ce que Python ?",
    },
    {
      _id: new Types.ObjectId("19ecc7b6ad224597ed500000"),
      contentURL:
        "https://opuslabstorages.blob.core.windows.net/learning-content/python/modules/module-01-introduction/lesson-03-setting-up-python-and-your-first-ide/fr.json",
      module: new Types.ObjectId("19ecc7b684d3b4daf0b00000"),
      nextLesson: new Types.ObjectId("19ecc7b6bf038cba48700000"),
      previousLesson: new Types.ObjectId("19ecc7b6a10313fc72600000"),
      questionsCount: 0,
      quizScore: 0,
      title: "Installation de Python et de votre IDE",
    },
    {
      _id: new Types.ObjectId("19ecc7b6bf038cba48700000"),
      contentURL:
        "https://opuslabstorages.blob.core.windows.net/learning-content/python/modules/module-01-introduction/lesson-04-your-first-python-script-hello-world/fr.json",
      module: new Types.ObjectId("19ecc7b684d3b4daf0b00000"),
      nextLesson: new Types.ObjectId("19ecc7b6cad2dfbac2f00000"),
      previousLesson: new Types.ObjectId("19ecc7b6ad224597ed500000"),
      questionsCount: 1,
      quizScore: 0,
      title: "Votre premier script Python : Hello, World!",
    },
    {
      _id: new Types.ObjectId("19ecc7b6cad2dfbac2f00000"),
      contentURL:
        "https://opuslabstorages.blob.core.windows.net/learning-content/python/modules/module-01-introduction/lesson-05-python-syntax-and-indentation/fr.json",
      module: new Types.ObjectId("19ecc7b684d3b4daf0b00000"),
      nextLesson: new Types.ObjectId("19ecc7b6d8626d7521d00000"),
      previousLesson: new Types.ObjectId("19ecc7b6bf038cba48700000"),
      questionsCount: 1,
      quizScore: 0,
      title: "Syntaxe et indentation en Python",
    },
    {
      _id: new Types.ObjectId("19ecc7b6d8626d7521d00000"),
      contentURL:
        "https://opuslabstorages.blob.core.windows.net/learning-content/python/modules/module-01-introduction/lesson-06-writing-and-running-scripts-vs-interactive-mode/fr.json",
      module: new Types.ObjectId("19ecc7b684d3b4daf0b00000"),
      previousLesson: new Types.ObjectId("19ecc7b6cad2dfbac2f00000"),
      questionsCount: 1,
      quizScore: 0,
      title: "Écriture de scripts vs mode interactif",
    },
    {
      _id: new Types.ObjectId("19ecc7b6f4f2865422c00000"),
      contentURL:
        "https://opuslabstorages.blob.core.windows.net/learning-content/python/modules/module-02-variables-data-types-and-python-basics/lesson-01-variables-and-assignment/fr.json",
      module: new Types.ObjectId("19ecc7b6e383467f9eb00000"),
      nextLesson: new Types.ObjectId("19ecc7b70ad2a21529500000"),
      questionsCount: 1,
      quizScore: 0,
      title: "Variables et affectation",
    },
    {
      _id: new Types.ObjectId("19ecc7b70ad2a21529500000"),
      contentURL:
        "https://opuslabstorages.blob.core.windows.net/learning-content/python/modules/module-02-variables-data-types-and-python-basics/lesson-02-numbers-strings-booleans/fr.json",
      module: new Types.ObjectId("19ecc7b6e383467f9eb00000"),
      nextLesson: new Types.ObjectId("19ecc7b7173252a5ac000000"),
      previousLesson: new Types.ObjectId("19ecc7b6f4f2865422c00000"),
      questionsCount: 1,
      quizScore: 0,
      title: "Nombres, chaînes, booléens",
    },
    {
      _id: new Types.ObjectId("19ecc7b7173252a5ac000000"),
      contentURL:
        "https://opuslabstorages.blob.core.windows.net/learning-content/python/modules/module-02-variables-data-types-and-python-basics/lesson-03-type-conversion-basics/fr.json",
      module: new Types.ObjectId("19ecc7b6e383467f9eb00000"),
      nextLesson: new Types.ObjectId("19ecc7b72372289ac7e00000"),
      previousLesson: new Types.ObjectId("19ecc7b70ad2a21529500000"),
      questionsCount: 0,
      quizScore: 0,
      title: "Les bases de la conversion de type",
    },
    {
      _id: new Types.ObjectId("19ecc7b72372289ac7e00000"),
      contentURL:
        "https://opuslabstorages.blob.core.windows.net/learning-content/python/modules/module-02-variables-data-types-and-python-basics/lesson-04-basic-operators-and-expressions/fr.json",
      module: new Types.ObjectId("19ecc7b6e383467f9eb00000"),
      nextLesson: new Types.ObjectId("19ecc7b7302515126f000000"),
      previousLesson: new Types.ObjectId("19ecc7b7173252a5ac000000"),
      questionsCount: 1,
      quizScore: 0,
      title: "Opérateurs et expressions de base",
    },
    {
      _id: new Types.ObjectId("19ecc7b7302515126f000000"),
      contentURL:
        "https://opuslabstorages.blob.core.windows.net/learning-content/python/modules/module-02-variables-data-types-and-python-basics/lesson-05-input-and-output-basics/fr.json",
      module: new Types.ObjectId("19ecc7b6e383467f9eb00000"),
      nextLesson: new Types.ObjectId("19ecc7b73f233ced8c100000"),
      previousLesson: new Types.ObjectId("19ecc7b72372289ac7e00000"),
      questionsCount: 1,
      quizScore: 0,
      title: "Entrée et sortie basiques",
    },
    {
      _id: new Types.ObjectId("19ecc7b73f233ced8c100000"),
      contentURL:
        "https://opuslabstorages.blob.core.windows.net/learning-content/python/modules/module-02-variables-data-types-and-python-basics/lesson-06-strings-and-basic-string-methods/fr.json",
      module: new Types.ObjectId("19ecc7b6e383467f9eb00000"),
      previousLesson: new Types.ObjectId("19ecc7b7302515126f000000"),
      questionsCount: 1,
      quizScore: 0,
      title: "Chaînes et méthodes de base des chaînes",
    },
  ])

  // â”€â”€â”€ Quiz Questions â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const quizDocs: Array<Record<string, unknown>> = [
    {
      _id: new Types.ObjectId("19ecc7b69a22ddcf82000000"),
      idealOptions: [1],
      lesson: new Types.ObjectId("19ecc7b695078ee325000000"),
      options: [
        "Apprendre un langage inconnu",
        "Découvrir les objectifs et la structure du cours",
        "Construire une application avancée",
        "Maîtriser les frameworks Python",
      ],
      question: "Quel est l'objectif principal du premier chapitre du cours ?",
      score: 5,
      type: "choice",
    },
    {
      _id: new Types.ObjectId("19ecc7b6a631b999f0c00000"),
      idealOptions: [1],
      lesson: new Types.ObjectId("19ecc7b6a10313fc72600000"),
      options: [
        "C'est un langage compilé",
        "C'est un langage interprété",
        "Python doit être converti en machine code avant exécution",
        "C'est un langage de bas niveau",
      ],
      question: "Vrai ou faux : Python est un langage interprété.",
      score: 1,
      type: "choice",
    },
    {
      _id: new Types.ObjectId("19ecc7b6c3a10303fd400000"),
      idealOptions: [0],
      lesson: new Types.ObjectId("19ecc7b6bf038cba48700000"),
      options: [
        "Afficher du texte à l'écran",
        "Calculer une valeur numérique",
        "Lire un fichier",
        "Ajouter une couleur de fond",
      ],
      question: "Quel est le rôle de la fonction print en Python ?",
      score: 1,
      type: "choice",
    },
    {
      _id: new Types.ObjectId("19ecc7b6d0c1637482000000"),
      idealOptions: [0],
      lesson: new Types.ObjectId("19ecc7b6cad2dfbac2f00000"),
      options: [
        "Les lignes imbriquées ne respectent pas le même niveau d'indentation",
        "Le code est correctement indenté",
        "Les espaces et tabs sont mélangés dans le même bloc",
        "Il faut écrire tout le code sur une seule ligne",
      ],
      question:
        "Parmi les propositions suivantes, quelle est l'erreur d'indentation courante en Python?",
      score: 1,
      type: "choice",
    },
    {
      _id: new Types.ObjectId("19ecc7b6dcb2a8c8d7200000"),
      idealOptions: [0],
      lesson: new Types.ObjectId("19ecc7b6d8626d7521d00000"),
      options: [
        "Permet d'enregistrer et de réutiliser le code plus tard",
        "Permet d'essayer rapidement une ligne de code",
        "Permet de tester des commandes système uniquement",
        "Permet de modifier l'interpréteur en temps réel",
      ],
      question:
        "Quel est le principal avantage d'écrire un script plutôt que d'utiliser l'interpréteur interactif ?",
      score: 1,
      type: "choice",
    },
    {
      _id: new Types.ObjectId("19ecc7b6fa731caf38a00000"),
      idealOptions: [1],
      lesson: new Types.ObjectId("19ecc7b6f4f2865422c00000"),
      options: [
        "La valeur d'une variable est fixe après l'initialisation.",
        "Une variable peut changer de type au fil du temps.",
        "Les variables doivent être déclarées avec un type explicite.",
        "Les noms de variables doivent être des mots-clés Python.",
      ],
      question:
        "Quelle affirmation décrit correctement la nature des variables en Python ?",
      score: 1,
      type: "choice",
    },
    {
      _id: new Types.ObjectId("19ecc7b70fe250b004800000"),
      idealOptions: [0],
      lesson: new Types.ObjectId("19ecc7b70ad2a21529500000"),
      options: ["int", "float", "str", "bool"],
      question: "Quel type correspond à la valeur 7 ?",
      score: 1,
      type: "choice",
    },
    {
      _id: new Types.ObjectId("19ecc7b7280180bf6fb00000"),
      idealOptions: [1],
      lesson: new Types.ObjectId("19ecc7b72372289ac7e00000"),
      options: ["20", "13", "16", "10"],
      question: "Quel est le résultat de l'expression 7 + 3 * 2 ?",
      score: 5,
      type: "choice",
    },
    {
      _id: new Types.ObjectId("19ecc7b73473375406c00000"),
      idealOptions: [1],
      lesson: new Types.ObjectId("19ecc7b7302515126f000000"),
      options: [
        "print('Bonjour')",
        "input('Votre nom ? ')",
        "readline()",
        "scanf()",
      ],
      question:
        "Quelle instruction Python permet de demander une entrée à l'utilisateur et de récupérer la réponse ?",
      score: 5,
      type: "choice",
    },
    {
      _id: new Types.ObjectId("19ecc7b74402eed8f0c00000"),
      idealOptions: [0],
      lesson: new Types.ObjectId("19ecc7b73f233ced8c100000"),
      options: ["lower()", "upper()", "strip()", "replace()"],
      question:
        "Quelle méthode Python permet de convertir une chaîne en minuscules ?",
      score: 5,
      type: "choice",
    },
  ]
  if (quizDocs.length > 0) {
    await QuizQuestionModel.create(quizDocs)
  }

  console.log("âœ… Cours seedÃ©: Introduction à Python pour les adolescents")
}
