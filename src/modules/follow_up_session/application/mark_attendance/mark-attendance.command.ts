import type { AttendanceStatus } from "../../../../domain/follow_up_session/attendance-record"

export class MarkAttendanceCommand {
  constructor(
    public readonly sessionId: string,
    public readonly studentId: string,
    public readonly status: AttendanceStatus,
  ) {}
}
