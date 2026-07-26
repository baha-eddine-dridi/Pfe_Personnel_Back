export enum ErrorCode {
  ACCOUNT_SUSPENDED = "account_suspended",
  BANK_TRANSFER_ALREADY_REVIEWED = "bank_transfer_already_reviewed",
  BANK_TRANSFER_ALREADY_SUBMITTED = "bank_transfer_already_submitted",
  // Bank Transfer
  BANK_TRANSFER_NOT_FOUND = "bank_transfer_not_found",
  COHORT_ALREADY_FINISHED = "cohort_already_finished",

  COHORT_INSTRUCTOR_NOT_FOUND = "cohort_instructor_not_found",
  COHORT_NOT_AFFECTED = "cohort_not_affected",
  COHORT_NOT_FOUND = "cohort_not_found",

  COMPLETION_NOT_READY_FOR_REVIEW = "completion_not_ready_for_review",
  COMPLETION_REVIEW_ALREADY_DECIDED = "completion_review_already_decided",
  // Completion & Review
  COMPLETION_REVIEW_NOT_FOUND = "completion_review_not_found",
  COURSE_ACCESS_REQUIRED = "course_access_required",

  // Course / Module / Lesson
  COURSE_NOT_FOUND = "course_not_found",
  ENROLLMENT_COURSE_MISMATCH = "enrollment_course_mismatch",
  ENROLLMENT_NOT_ACTIVE = "enrollment_not_active",
  ENROLLMENT_NOT_FOUND = "enrollment_not_found",
  FOLLOW_UP_ACCESS_BLOCKED_BY_MODULE_PREREQUISITE = "follow_up_access_blocked_by_module_prerequisite",
  FOLLOW_UP_SESSION_ALREADY_CANCELLED = "follow_up_session_already_cancelled",

  // Follow-up Sessions
  FOLLOW_UP_SESSION_NOT_FOUND = "follow_up_session_not_found",
  // Auth
  GOOGLE_AUTH_FAILED = "google_auth_failed",
  HAS_NO_ENROLLMENT = "has_no_enrollment",

  INSTRUCTOR_ALREADY_ASSIGNED = "instructor_already_assigned",
  // Generic
  INTERNAL_SERVER_ERROR = "internal_server_error",
  INVALID_CONFIRMATION_TOKEN = "invalid_confirmation_token",
  INVALID_INPUT = "invalid_input",
  INVALID_TOKEN = "invalid_token",

  LESSON_ALREADY_COMPLETED = "lesson_already_completed",
  LESSON_NOT_FOUND = "lesson_not_found",
  LESSON_NOT_PART_OF_COURSE = "lesson_not_part_of_course",
  // Progress & Learning
  LESSON_NOT_STARTED = "lesson_not_started",
  LINKED_LESSON_NOT_FOUND = "linked_lesson_not_found",
  LINKED_MODULE_NOT_FOUND = "linked_module_not_found",
  MODULE_NOT_FOUND = "module_not_found",
  PREVIOUS_LESSON_NOT_COMPLETED = "previous_lesson_not_completed",
  QUESTION_NOT_PART_OF_COURSE = "question_not_part_of_course",
  QUIZ_NOT_COMPLETED = "quiz_not_completed",

  QUIZ_QUESTION_NOT_FOUND = "quiz_question_not_found",
  RESOURCE_ACCESS_FORBIDDEN = "resource_access_forbidden",
  RESOURCE_NOT_FOUND = "resource_not_found",

  // Enrollment & Cohort
  STUDENT_ALREADY_ENROLLED = "student_already_enrolled",
  STUDENT_ALREADY_IN_COHORT = "student_already_in_cohort",
  USER_INVITATION_ALREADY_EXISTS = "user_invitation_already_exists",
  USER_INVITATION_EXPIRED = "user_invitation_expired",
  USER_INVITATION_NOT_FOUND = "user_invitation_not_found",
  // User
  USER_NOT_FOUND = "user_not_found",
  VOUCHER_INVALID = "voucher_invalid",
  // Voucher
  VOUCHER_NOT_FOUND = "voucher_not_found",

  VOUCHER_REQUEST_ALREADY_EXISTS = "voucher_request_already_exists",
  VOUCHER_REQUEST_ALREADY_HANDLED = "voucher_request_already_handled",
  VOUCHER_REQUEST_NOT_FOUND = "voucher_request_not_found",

  WAITLIST_ENTRY_ALREADY_EXISTS = "waitlist_entry_already_exists",
  // Waitlist
  WAITLIST_ENTRY_NOT_FOUND = "waitlist_entry_not_found",
}

export enum Repositories {
  ATTENDANCE_RECORD = "ATTENDANCE_RECORD_REPOSITORY",
  BANK_TRANSFER = "BANK_TRANSFER_REPOSITORY",
  COHORT = "COHORT_REPOSITORY",
  COHORT_INSTRUCTOR = "COHORT_INSTRUCTOR_REPOSITORY",
  COURSE = "COURSE_REPOSITORY",
  ENROLLMENT = "ENROLLMENT_REPOSITORY",
  FOLLOW_UP_SESSION = "FOLLOW_UP_SESSION_REPOSITORY",
  INVITATION = "INVITATION_REPOSITORY",
  PROGRESS = "PROGRESS_REPOSITORY",
  QUIZ = "QUIZ_REPOSITORY",
  USER = "USER_REPOSITORY",
  VOUCHER = "VOUCHER_REPOSITORY",
  VOUCHER_REQUEST = "VOUCHER_REQUEST_REPOSITORY",
  WAITLIST = "WAITLIST_REPOSITORY",
}

export enum Services {
  ACCESS = "ACCESS_SERVICE",
  ACCESS_TOKEN = "ACCESS_TOKEN",
  EMAIL_JOB_PRODUCER = "EMAIL_JOB_PRODUCER",
  REFRESH_TOKEN = "REFRESH_TOKEN",
  REFRESH_TOKEN_CACHE = "REFRESH_TOKEN_CACHE",
  WHITE_LIST_CACHE = "WHITE_LIST_CACHE",
}

export enum UseCases {
  ACCEPT_INVITATION = "ACCEPT_INVITATION",
  ACTIVATE_USER = "ACTIVATE_USER",
  ADD_COHORT_INSTRUCTOR = "ADD_COHORT_INSTRUCTOR",
  ADD_LESSON = "ADD_LESSON",
  ADD_MODULE = "ADD_MODULE",
  // Waitlist
  ADD_TO_WAITLIST = "ADD_TO_WAITLIST",
  APPROVE_VOUCHER_REQUEST = "APPROVE_VOUCHER_REQUEST",
  CANCEL_FOLLOW_UP = "CANCEL_FOLLOW_UP",
  CHANGE_USER_ROLE = "CHANGE_USER_ROLE",
  COMPLETE_LESSON = "COMPLETE_LESSON",
  // BankTransfer
  CREATE_BANK_TRANSFER = "CREATE_BANK_TRANSFER",
  // Cohort
  CREATE_COHORT = "CREATE_COHORT",
  // Course
  CREATE_COURSE = "CREATE_COURSE",
  DELETE_COHORT = "DELETE_COHORT",
  DELETE_COURSE = "DELETE_COURSE",
  DELETE_USER = "DELETE_USER",
  DELETE_VOUCHER = "DELETE_VOUCHER",
  END_COHORT = "END_COHORT",
  ENROLL_STUDENT = "ENROLL_STUDENT",
  EXPEL_STUDENT = "EXPEL_STUDENT",
  GENERATE_VOUCHER = "GENERATE_VOUCHER",
  GET_SELF_PROFILE = "GET_SELF_PROFILE",
  GET_WAITLIST = "GET_WAITLIST",
  INVITE_USER = "INVITE_USER",
  JOIN_FOLLOW_UP = "JOIN_FOLLOW_UP",
  LOGIN = "LOGIN",
  LOGOUT = "LOGOUT",
  MAKE_REPLAY_AVAILABLE = "MAKE_REPLAY_AVAILABLE",
  MARK_FOLLOW_UP_ATTENDANCE = "MARK_FOLLOW_UP_ATTENDANCE",
  // Voucher
  REDEEM_VOUCHER = "REDEEM_VOUCHER",
  REFRESH_TOKEN_AUTH = "REFRESH_TOKEN_AUTH",
  REJECT_VOUCHER_REQUEST = "REJECT_VOUCHER_REQUEST",
  REMOVE_COHORT_INSTRUCTOR = "REMOVE_COHORT_INSTRUCTOR",
  REMOVE_FROM_WAITLIST = "REMOVE_FROM_WAITLIST",
  REQUEST_VOUCHER = "REQUEST_VOUCHER",
  RESCHEDULE_FOLLOW_UP = "RESCHEDULE_FOLLOW_UP",
  REVIEW_BANK_TRANSFER = "REVIEW_BANK_TRANSFER",
  // Follow-up Sessions
  SCHEDULE_FOLLOW_UP = "SCHEDULE_FOLLOW_UP",
  // Progress
  START_LESSON = "START_LESSON",
  SUBMIT_QUIZ_ANSWER = "SUBMIT_QUIZ_ANSWER",
  // User
  SUSPEND_USER = "SUSPEND_USER",
  UPDATE_COHORT = "UPDATE_COHORT",
  UPDATE_COURSE = "UPDATE_COURSE",
  UPDATE_FOLLOW_UP = "UPDATE_FOLLOW_UP",
  UPDATE_SELF_PROFILE = "UPDATE_SELF_PROFILE",
  UPDATE_USER = "UPDATE_USER",
}

export type Role = "admin" | "instructor" | "student"
