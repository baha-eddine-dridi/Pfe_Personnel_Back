import { HttpException, HttpStatus } from "@nestjs/common"
import { ErrorCode } from "src/utils/constants"

/**
 * Maps a domain error _tag to the API contract error code (snake_case)
 * and appropriate HTTP status.
 *
 * Contract format: { "code": "snake_case_error_code", "status": number, "payload": {} }
 */

type DomainErrorMapping = {
  code: ErrorCode
  status: HttpStatus
}

const DOMAIN_ERROR_MAP: Record<string, DomainErrorMapping> = {
  AccountSuspendedError: {
    code: ErrorCode.ACCOUNT_SUSPENDED,
    status: HttpStatus.FORBIDDEN,
  },
  // Lesson Progress
  AllQuestionsCompleted: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },
  AttendanceRecordDetailsValidationError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },
  // Cohort
  BadCohortTimestampsOrderError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },

  // Course
  BadCourseTimestampsOrderError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },
  // Bank Transfer
  BankTransferAlreadyExists: {
    code: ErrorCode.BANK_TRANSFER_ALREADY_SUBMITTED,
    status: HttpStatus.CONFLICT,
  },
  BankTransferAlreadyReviewedError: {
    code: ErrorCode.BANK_TRANSFER_ALREADY_REVIEWED,
    status: HttpStatus.CONFLICT,
  },
  BankTransferDetailsValidationError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },
  BankTransferNotFoundError: {
    code: ErrorCode.BANK_TRANSFER_NOT_FOUND,
    status: HttpStatus.NOT_FOUND,
  },
  CohortAlreadyFinishedError: {
    code: ErrorCode.COHORT_ALREADY_FINISHED,
    status: HttpStatus.CONFLICT,
  },

  CohortDetailsValidationError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },
  CohortInstructorNotFoundError: {
    code: ErrorCode.COHORT_INSTRUCTOR_NOT_FOUND,
    status: HttpStatus.NOT_FOUND,
  },
  // Cohort (not found)
  CohortNotFoundError: {
    code: ErrorCode.COHORT_NOT_FOUND,
    status: HttpStatus.NOT_FOUND,
  },

  CourseAlreadyDeleted: {
    code: ErrorCode.COURSE_NOT_FOUND,
    status: HttpStatus.NOT_FOUND,
  },
  CourseDetailsValidationError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },

  // Module
  CourseModuleDetailsValidationError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },
  CourseModuleNotFound: {
    code: ErrorCode.MODULE_NOT_FOUND,
    status: HttpStatus.NOT_FOUND,
  },

  // Course (not found)
  CourseNotFoundError: {
    code: ErrorCode.COURSE_NOT_FOUND,
    status: HttpStatus.NOT_FOUND,
  },
  // DB / Infra
  DbError: {
    code: ErrorCode.INTERNAL_SERVER_ERROR,
    status: HttpStatus.INTERNAL_SERVER_ERROR,
  },

  // Enrollment
  EnrollmentDetailsValidationError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },
  FollowUpAccessBlockedByModulePrerequisiteError: {
    code: ErrorCode.FOLLOW_UP_ACCESS_BLOCKED_BY_MODULE_PREREQUISITE,
    status: HttpStatus.FORBIDDEN,
  },
  FollowUpSessionAlreadyCancelledError: {
    code: ErrorCode.FOLLOW_UP_SESSION_ALREADY_CANCELLED,
    status: HttpStatus.CONFLICT,
  },
  FollowUpSessionDetailsValidationError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },
  // Follow-up Sessions
  FollowUpSessionNotFoundError: {
    code: ErrorCode.FOLLOW_UP_SESSION_NOT_FOUND,
    status: HttpStatus.NOT_FOUND,
  },

  GoogleAuthFailedError: {
    code: ErrorCode.GOOGLE_AUTH_FAILED,
    status: HttpStatus.UNAUTHORIZED,
  },

  InstructorAlreadyAssignedError: {
    code: ErrorCode.INSTRUCTOR_ALREADY_ASSIGNED,
    status: HttpStatus.CONFLICT,
  },
  InvalidCohortDateRangeError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },

  InvitationAlreadyAcceptedError: {
    code: ErrorCode.USER_INVITATION_ALREADY_EXISTS,
    status: HttpStatus.CONFLICT,
  },

  InvitationExpiredError: {
    code: ErrorCode.USER_INVITATION_EXPIRED,
    status: HttpStatus.GONE,
  },
  // Invitation (not found)
  InvitationNotFoundError: {
    code: ErrorCode.USER_INVITATION_NOT_FOUND,
    status: HttpStatus.NOT_FOUND,
  },

  LessonAlreadyCompleted: {
    code: ErrorCode.LESSON_ALREADY_COMPLETED,
    status: HttpStatus.CONFLICT,
  },
  LessonAlreadyStartedError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.CONFLICT,
  },
  // Lesson
  LessonDetailsValidationError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },

  LessonNotFoundError: {
    code: ErrorCode.LESSON_NOT_FOUND,
    status: HttpStatus.NOT_FOUND,
  },
  // Lesson Progress
  LessonNotStartedError: {
    code: ErrorCode.LESSON_NOT_STARTED,
    status: HttpStatus.NOT_FOUND,
  },
  LessonProgressDetailsValidationError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },
  // Linked resources
  LinkedLessonNotFoundError: {
    code: ErrorCode.LINKED_LESSON_NOT_FOUND,
    status: HttpStatus.NOT_FOUND,
  },
  LinkedModuleNotFoundError: {
    code: ErrorCode.LINKED_MODULE_NOT_FOUND,
    status: HttpStatus.NOT_FOUND,
  },

  // Module Progress
  ModuleProgressDetailsValidationError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },
  // Enrollment
  NoEnrollmentError: {
    code: ErrorCode.HAS_NO_ENROLLMENT,
    status: HttpStatus.FORBIDDEN,
  },
  PreviousLessonNotCompletedError: {
    code: ErrorCode.PREVIOUS_LESSON_NOT_COMPLETED,
    status: HttpStatus.FORBIDDEN,
  },
  QuestionsNotCompleted: {
    code: ErrorCode.QUIZ_NOT_COMPLETED,
    status: HttpStatus.CONFLICT,
  },
  QuizAnswerDetailsValidationError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },

  // Quiz
  QuizQuestionDetailsValidationError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },
  // Quiz (not found)
  QuizQuestionNotFoundError: {
    code: ErrorCode.QUIZ_QUESTION_NOT_FOUND,
    status: HttpStatus.NOT_FOUND,
  },

  // Shared
  ResourceAccessForbiddenError: {
    code: ErrorCode.RESOURCE_ACCESS_FORBIDDEN,
    status: HttpStatus.FORBIDDEN,
  },

  StudentAlreadyEnrolledError: {
    code: ErrorCode.STUDENT_ALREADY_ENROLLED,
    status: HttpStatus.CONFLICT,
  },

  UserAlreadyExistsError: {
    code: ErrorCode.USER_INVITATION_ALREADY_EXISTS,
    status: HttpStatus.CONFLICT,
  },

  // User
  UserDetailsValidationError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },

  // User (not found / already exists)
  UserNotFoundError: {
    code: ErrorCode.USER_NOT_FOUND,
    status: HttpStatus.NOT_FOUND,
  },

  // Voucher
  VoucherAlreadyRedeemed: {
    code: ErrorCode.VOUCHER_INVALID,
    status: HttpStatus.CONFLICT,
  },
  VoucherDetailsValidationError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },
  // Voucher (not found)
  VoucherNotFoundError: {
    code: ErrorCode.VOUCHER_NOT_FOUND,
    status: HttpStatus.NOT_FOUND,
  },

  // Voucher Request
  VoucherRequestAlreadyExist: {
    code: ErrorCode.VOUCHER_REQUEST_ALREADY_EXISTS,
    status: HttpStatus.CONFLICT,
  },
  VoucherRequestAlreadyHandled: {
    code: ErrorCode.VOUCHER_REQUEST_ALREADY_HANDLED,
    status: HttpStatus.CONFLICT,
  },

  // Voucher Request (not found)
  VoucherRequestNotFoundError: {
    code: ErrorCode.VOUCHER_REQUEST_NOT_FOUND,
    status: HttpStatus.NOT_FOUND,
  },

  VoucherRequestValidationError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },
  WaitlistEntryAlreadyExistsError: {
    code: ErrorCode.WAITLIST_ENTRY_ALREADY_EXISTS,
    status: HttpStatus.CONFLICT,
  },

  // Waitlist
  WaitlistEntryAlreadyFulfilledError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.CONFLICT,
  },
  WaitlistEntryDetailsValidationError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },
  WaitlistEntryNotFoundError: {
    code: ErrorCode.WAITLIST_ENTRY_NOT_FOUND,
    status: HttpStatus.NOT_FOUND,
  },

  WaitlistEntryNotPendingError: {
    code: ErrorCode.INVALID_INPUT,
    status: HttpStatus.BAD_REQUEST,
  },
}

/**
 * Maps an Effect exit cause to a proper HttpException following the API contract.
 *
 * Usage in controllers:
 * ```
 * if (Exit.isFailure(exit)) throw mapDomainError(exit.cause, "createBankTransfer")
 * ```
 */
export function mapDomainError(
  cause: unknown,
  useCaseName?: string,
): HttpException {
  const error = extractError(cause)

  if (error instanceof HttpException) return error

  if (error && typeof error === "object" && "_tag" in error) {
    const tagged = error as Record<string, unknown>
    const tag = tagged._tag as string
    const mapping = DOMAIN_ERROR_MAP[tag]

    if (mapping) {
      const payload = buildPayload(tagged, useCaseName)
      return new HttpException(
        {
          code: mapping.code,
          ...(payload
            ? { payload: payload.payload, useCaseName: payload.useCaseName }
            : {}),
        },
        mapping.status,
      )
    }
  }

  // Fallback: internal server error
  return new HttpException(
    { code: ErrorCode.INTERNAL_SERVER_ERROR },
    HttpStatus.INTERNAL_SERVER_ERROR,
  )
}

/**
 * Builds a payload object from a domain error when it carries validation failures.
 */
function buildPayload(
  error: Record<string, unknown>,
  useCaseName?: string,
): Record<string, unknown> | undefined {
  if ("failures" in error && error.failures) {
    const base: Record<string, unknown> = { payload: error.failures }
    if (useCaseName) base.useCaseName = useCaseName
    return base
  }

  // Include any meaningful domain payload fields (exclude _tag)
  const payloadFields: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(error)) {
    if (key !== "_tag" && key !== "failures" && value !== undefined) {
      payloadFields[key] = value
    }
  }

  if (Object.keys(payloadFields).length > 0) {
    const base: Record<string, unknown> = { payload: payloadFields }
    if (useCaseName) base.useCaseName = useCaseName
    return base
  }

  return useCaseName ? { useCaseName } : undefined
}

/**
 * Extracts the domain error from an Effect Cause structure.
 */
function extractError(cause: unknown): unknown {
  if (cause && typeof cause === "object" && "_tag" in cause) {
    const c = cause as { _tag: string; error?: unknown }
    if (c._tag === "Fail") return c.error
  }
  return cause
}
