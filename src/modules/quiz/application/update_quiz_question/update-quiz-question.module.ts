import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Course, CourseSchema } from "database/mongodb/models/course"
import { Lesson, LessonSchema } from "database/mongodb/models/lesson"
import {
  Module as CourseModuleDoc,
  ModuleSchema,
} from "database/mongodb/models/module"
import {
  QuizAnswer,
  QuizAnswerSchema,
} from "database/mongodb/models/quiz-answer"
import {
  QuizQuestion,
  QuizQuestionSchema,
} from "database/mongodb/models/quiz-question"
import { Repositories } from "src/utils/constants"

import { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { QuizRepository } from "../../../../infrastructure/quiz/quiz.repository"
import { UpdateQuizQuestionController } from "./update-quiz-question.controller"
import { UpdateQuizQuestionHandler } from "./update-quiz-question.handler"

@Module({
  controllers: [UpdateQuizQuestionController],
  imports: [
    MongooseModule.forFeature([
      { name: Course.name, schema: CourseSchema },
      { name: CourseModuleDoc.name, schema: ModuleSchema },
      { name: Lesson.name, schema: LessonSchema },
      { name: QuizQuestion.name, schema: QuizQuestionSchema },
      { name: QuizAnswer.name, schema: QuizAnswerSchema },
    ]),
  ],
  providers: [
    CourseRepository,
    { provide: Repositories.COURSE, useExisting: CourseRepository },
    QuizRepository,
    { provide: Repositories.QUIZ, useExisting: QuizRepository },
    UpdateQuizQuestionHandler,
  ],
})
export class UpdateQuizQuestionModule {}
