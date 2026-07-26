import { GetAllInvitationsHandler } from "./get-all-invitations.handler"

describe("GetAllInvitationsHandler", () => {
  let handler: GetAllInvitationsHandler
  let invitationModel: any

  beforeEach(() => {
    invitationModel = {
      aggregate: jest.fn(),
    }

    handler = new GetAllInvitationsHandler(invitationModel as any)
  })

  it("should return all invitations sorted by createdAt descending", async () => {
    const mockInvitations = [
      {
        createdAt: new Date("2026-05-06"),
        email: "user1@example.com",
        invitationId: "inv-1",
        invitedBy: "admin-1",
        role: "student",
        status: "pending",
        updatedAt: new Date("2026-05-06"),
      },
      {
        createdAt: new Date("2026-05-05"),
        email: "user2@example.com",
        invitationId: "inv-2",
        invitedBy: "admin-1",
        role: "instructor",
        status: "accepted",
        updatedAt: new Date("2026-05-06"),
      },
    ]

    invitationModel.aggregate.mockResolvedValue(mockInvitations)

    const result = await handler.execute({} as any)

    expect(result).toEqual(mockInvitations)
    expect(result).toHaveLength(2)
    expect(invitationModel.aggregate).toHaveBeenCalledWith(expect.any(Array))
  })

  it("should return empty array when no invitations exist", async () => {
    invitationModel.aggregate.mockResolvedValue([])

    const result = await handler.execute({} as any)

    expect(result).toEqual([])
  })

  it("should project correct fields without _id", async () => {
    invitationModel.aggregate.mockResolvedValue([])

    await handler.execute({} as any)

    const pipeline = invitationModel.aggregate.mock.calls[0][0]
    const projectStage = pipeline.find((s: any) => s.$project)

    expect(projectStage.$project._id).toBe(0)
    expect(projectStage.$project.invitationId).toBeDefined()
    expect(projectStage.$project.email).toBe(1)
    expect(projectStage.$project.role).toBe(1)
    expect(projectStage.$project.status).toBe(1)
    expect(projectStage.$project.invitedBy).toBe(1)
    expect(projectStage.$project.createdAt).toBe(1)
    expect(projectStage.$project.updatedAt).toBe(1)
  })
})
