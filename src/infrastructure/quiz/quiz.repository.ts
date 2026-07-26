import { Injectable } from "@nestjs/common"
import { EventBus } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Effect } from "effect"
import { Model, Types } from "mongoose"

import { QuizAnswer as QuizAnswerDocument } from "../../../database/mongodb/models/quiz-answer"
import { QuizQuestion as QuizQuestionDocument } from "../../../database/mongodb/models/quiz-question"
import { QuizQuestionDetailsValidationError } from "../../domain/quiz/errors/quiz-question-details-validation"
import {
  QuizQuestion,
  QuizQuestionFactoryResult,
} from "../../domain/quiz/quiz-question"
import { QuizAnswerDetailsValidationError } from "../../domain/quiz_answer/errors/quiz-answer-details-validation"
import {
  QuizAnswer,
  QuizAnswerFactoryResult,
} from "../../domain/quiz_answer/quiz-answer"
import { formatPersistence } from "../../utils/format-persistence"
import { DbError, makeDbError } from "../../utils/types"

type QuizAnswerModelType = Model<QuizAnswerDocument>
type QuizQuestionModelType = Model<QuizQuestionDocument>

@Injectable()
export class QuizRepository {
  constructor(
    @InjectModel(QuizQuestionDocument.name)
    private readonly questionModel: QuizQuestionModelType,
    @InjectModel(QuizAnswerDocument.name)
    private readonly answerModel: QuizAnswerModelType,
    private readonly eventBus: EventBus,
  ) {}

  deleteQuestion(questionId: string): Effect.Effect<void, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.questionModel
              .findOneAndUpdate(
                { _id: new Types.ObjectId(questionId) } as any,
                { deletedAt: new Date() },
              )
              .exec(),
        }),
      )
    })
  }

  findQuestionById(
    questionId: string,
  ): Effect.Effect<
    null | QuizQuestion,
    DbError | QuizQuestionDetailsValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.questionModel
              .findOne({
                _id: new Types.ObjectId(questionId),
                deletedAt: { $exists: false },
              } as any)
              .exec(),
        }),
      )
      if (!doc) return null
      return yield* _(self.questionToDomain(doc))
    })
  }

  getAnswerByStudentAndQuestion(
    studentId: string,
    questionId: string,
  ): Effect.Effect<
    null | QuizAnswer,
    DbError | QuizAnswerDetailsValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const filter = {
        question: new Types.ObjectId(questionId),
        student: new Types.ObjectId(studentId),
      }
      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () => self.answerModel.findOne(filter as any).exec(),
        }),
      )
      if (!doc) return null
      return yield* _(self.answerToDomain(doc))
    })
  }

  getAnswersByStudentAndLesson(
    studentId: string,
    lessonId: string,
  ): Effect.Effect<
    QuizAnswer[],
    DbError | QuizAnswerDetailsValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const filter = {
        lesson: new Types.ObjectId(lessonId),
        student: new Types.ObjectId(studentId),
      }
      const docs = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () => self.answerModel.find(filter as any).exec(),
        }),
      )
      return yield* _(Effect.all(docs.map((d) => self.answerToDomain(d))))
    })
  }

  getAnswersByStudentForLesson(
    studentId: string,
    questionIds: string[],
  ): Effect.Effect<
    QuizAnswer[],
    DbError | QuizAnswerDetailsValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const filter = {
        question: { $in: questionIds.map((id) => new Types.ObjectId(id)) },
        student: new Types.ObjectId(studentId),
      }
      const docs = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () => self.answerModel.find(filter as any).exec(),
        }),
      )
      return yield* _(Effect.all(docs.map((d) => self.answerToDomain(d))))
    })
  }

  getQuestionsByLesson(
    lessonId: string,
  ): Effect.Effect<
    QuizQuestion[],
    DbError | QuizQuestionDetailsValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const filter = {
        deletedAt: { $exists: false },
        lesson: new Types.ObjectId(lessonId),
      }
      const docs = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.questionModel
              .find(filter as any)
              .sort({ position: 1, createdAt: 1, _id: 1 })
              .exec(),
        }),
      )
      return yield* _(Effect.all(docs.map((d) => self.questionToDomain(d))))
    })
  }

  questionExists(questionId: string): Effect.Effect<boolean, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.questionModel
              .exists({
                _id: new Types.ObjectId(questionId),
                deletedAt: { $exists: false },
              } as any)
              .exec(),
        }),
      )
      return doc !== null
    })
  }

  reorderQuestions(
    lessonId: string,
    questionIds: string[],
  ): Effect.Effect<void, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      if (questionIds.length === 0) return

      const operations = questionIds.map((questionId, index) => ({
        updateOne: {
          filter: {
            _id: new Types.ObjectId(questionId),
            deletedAt: { $exists: false },
            lesson: new Types.ObjectId(lessonId),
          },
          update: { $set: { position: index, updatedAt: new Date() } },
        },
      })) as Parameters<QuizQuestionModelType["bulkWrite"]>[0]

      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () => self.questionModel.bulkWrite(operations),
        }),
      )
    })
  }

  saveAnswer(answer: QuizAnswer): Effect.Effect<void, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      const primitives = answer.toPrimitives()
      const filter = {
        question: new Types.ObjectId(primitives.questionId),
        student: new Types.ObjectId(primitives.studentId),
      }
      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.answerModel
              .findOneAndUpdate(
                filter as any,
                formatPersistence(self.answerToPersistence(primitives)),
                { new: true, upsert: true },
              )
              .exec(),
        }),
      )
    })
  }

  saveQuestion(question: QuizQuestion): Effect.Effect<void, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      const primitives = question.toPrimitives()
      const filter = { _id: new Types.ObjectId(primitives.id) }
      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.questionModel
              .findOneAndUpdate(
                filter as any,
                formatPersistence(self.questionToPersistence(primitives)),
                { new: true, upsert: true },
              )
              .exec(),
        }),
      )

      const events = question.pullDomainEvents()
      events.forEach((event) => self.eventBus.publish(event))
    })
  }

  private answerToDomain(doc: QuizAnswerDocument): QuizAnswerFactoryResult {
    return QuizAnswer.create({
      answer: Array.isArray(doc.answer)
        ? String(doc.answer[0])
        : String(doc.answer),
      answeredAt: doc.answeredAt,
      cohortId: doc.cohort.toString(),
      courseId: doc.course.toString(),
      createdAt: doc.createdAt,
      id: (doc as any)._id.toString(),
      isCorrect: doc.status === "correct",
      lessonId: doc.lesson.toString(),
      questionId: doc.question.toString(),
      studentId: doc.student.toString(),
      updatedAt: doc.updatedAt,
    })
  }

  private answerToPersistence(
    primitives: ReturnType<QuizAnswer["toPrimitives"]>,
  ) {
    const idx = parseInt(primitives.answer, 10)
    const answerArr = [isNaN(idx) ? 0 : idx]

    return {
      answer: answerArr,
      answeredAt: primitives.answeredAt,
      cohort: new Types.ObjectId(primitives.cohortId),
      course: new Types.ObjectId(primitives.courseId),
      createdAt: primitives.createdAt,
      lesson: new Types.ObjectId(primitives.lessonId),
      question: new Types.ObjectId(primitives.questionId),
      score: primitives.isCorrect ? 1 : 0,
      status: primitives.isCorrect ? "correct" : "wrong",
      student: new Types.ObjectId(primitives.studentId),
      updatedAt: primitives.updatedAt,
    }
  }

  private questionToDomain(
    doc: QuizQuestionDocument,
  ): QuizQuestionFactoryResult {
    return QuizQuestion.create({
      createdAt: doc.createdAt,
      id: doc._id.toString(),
      idealOptions: doc.idealOptions,
      lessonId: doc.lesson.toString(),
      options: doc.options,
      question: doc.question,
      score: doc.score,
      updatedAt: doc.updatedAt,
    })
  }

  private questionToPersistence(
    primitives: ReturnType<QuizQuestion["toPrimitives"]>,
  ) {
    return {
      createdAt: primitives.createdAt,
      idealOptions: primitives.idealOptions,
      lesson: new Types.ObjectId(primitives.lessonId),
      options: primitives.options,
      question: primitives.question,
      score: primitives.score,
      updatedAt: primitives.updatedAt,
    }
  }
}
