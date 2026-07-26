export type DbError = {
  readonly _tag: "DbError"
  readonly cause: unknown
}

export const makeDbError = (cause: unknown): DbError => ({
  _tag: "DbError",
  cause,
})
