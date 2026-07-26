import { GetAllUsersHandler } from "./get-all-users.handler"
import { GetAllUsersQuery } from "./get-all-users.query"

describe("GetAllUsersHandler", () => {
  let handler: GetAllUsersHandler
  let userModel: any

  const mockUsers = [
    {
      email: "alice@test.com",
      fullName: "Alice Admin",
      id: "user1",
      role: "admin",
      status: "active",
    },
    {
      email: "bob@test.com",
      fullName: "Bob Student",
      id: "user2",
      role: "student",
      status: "active",
    },
    {
      email: "carol@test.com",
      fullName: "Carol Instructor",
      id: "user3",
      role: "instructor",
      status: "suspended",
    },
  ]

  beforeEach(() => {
    userModel = {
      aggregate: jest.fn(),
    }

    handler = new GetAllUsersHandler(userModel)
  })

  it("should return paginated users with default params", async () => {
    userModel.aggregate
      .mockResolvedValueOnce([{ total: 3 }])
      .mockResolvedValueOnce(mockUsers)

    const query = new GetAllUsersQuery(1, 20)
    const result = await handler.execute(query)

    expect(result).toEqual({
      items: mockUsers,
      page: 1,
      pageSize: 20,
      total: 3,
    })
    expect(userModel.aggregate).toHaveBeenCalledTimes(2)
  })

  it("should return empty result when no users exist", async () => {
    userModel.aggregate.mockResolvedValueOnce([]).mockResolvedValueOnce([])

    const query = new GetAllUsersQuery(1, 20)
    const result = await handler.execute(query)

    expect(result).toEqual({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    })
  })

  it("should apply role filter in match stage", async () => {
    userModel.aggregate
      .mockResolvedValueOnce([{ total: 1 }])
      .mockResolvedValueOnce([mockUsers[0]])

    const query = new GetAllUsersQuery(1, 20, "admin")
    const result = await handler.execute(query)

    expect(result.items).toHaveLength(1)
    expect(result.total).toBe(1)

    const countPipeline = userModel.aggregate.mock.calls[0][0]
    expect(countPipeline[0].$match).toMatchObject({ role: "admin" })
  })

  it("should apply status filter in match stage", async () => {
    userModel.aggregate
      .mockResolvedValueOnce([{ total: 1 }])
      .mockResolvedValueOnce([mockUsers[2]])

    const query = new GetAllUsersQuery(1, 20, undefined, "suspended")
    const result = await handler.execute(query)

    expect(result.items).toHaveLength(1)
    expect(result.total).toBe(1)

    const countPipeline = userModel.aggregate.mock.calls[0][0]
    expect(countPipeline[0].$match).toMatchObject({ status: "suspended" })
  })

  it("should apply search filter with regex on fullName and email", async () => {
    userModel.aggregate
      .mockResolvedValueOnce([{ total: 1 }])
      .mockResolvedValueOnce([mockUsers[0]])

    const query = new GetAllUsersQuery(1, 20, undefined, undefined, "alice")
    await handler.execute(query)

    const countPipeline = userModel.aggregate.mock.calls[0][0]
    expect(countPipeline[0].$match.$or).toEqual([
      { fullName: { $options: "i", $regex: "alice" } },
      { email: { $options: "i", $regex: "alice" } },
    ])
  })

  it("should combine role, status, and search filters", async () => {
    userModel.aggregate
      .mockResolvedValueOnce([{ total: 1 }])
      .mockResolvedValueOnce([mockUsers[0]])

    const query = new GetAllUsersQuery(1, 20, "admin", "active", "alice")
    await handler.execute(query)

    const countPipeline = userModel.aggregate.mock.calls[0][0]
    expect(countPipeline[0].$match).toMatchObject({
      $or: [
        { fullName: { $options: "i", $regex: "alice" } },
        { email: { $options: "i", $regex: "alice" } },
      ],
      deletedAt: { $exists: false },
      role: "admin",
      status: "active",
    })
  })

  it("should always exclude soft-deleted users", async () => {
    userModel.aggregate
      .mockResolvedValueOnce([{ total: 0 }])
      .mockResolvedValueOnce([])

    const query = new GetAllUsersQuery(1, 20)
    await handler.execute(query)

    const countPipeline = userModel.aggregate.mock.calls[0][0]
    expect(countPipeline[0].$match.deletedAt).toEqual({ $exists: false })
  })

  it("should calculate correct skip for page 2", async () => {
    userModel.aggregate
      .mockResolvedValueOnce([{ total: 25 }])
      .mockResolvedValueOnce(mockUsers)

    const query = new GetAllUsersQuery(2, 10)
    await handler.execute(query)

    const dataPipeline = userModel.aggregate.mock.calls[1][0]
    const skipStage = dataPipeline.find((s: any) => s.$skip !== undefined)
    const limitStage = dataPipeline.find((s: any) => s.$limit !== undefined)

    expect(skipStage.$skip).toBe(10)
    expect(limitStage.$limit).toBe(10)
  })

  it("should sort by createdAt descending", async () => {
    userModel.aggregate
      .mockResolvedValueOnce([{ total: 3 }])
      .mockResolvedValueOnce(mockUsers)

    const query = new GetAllUsersQuery(1, 20)
    await handler.execute(query)

    const dataPipeline = userModel.aggregate.mock.calls[1][0]
    const sortStage = dataPipeline.find((s: any) => s.$sort !== undefined)

    expect(sortStage.$sort).toEqual({ createdAt: -1 })
  })
})
