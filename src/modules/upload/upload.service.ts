import {
  BlobSASPermissions,
  BlobServiceClient,
  generateBlobSASQueryParameters,
  SASProtocol,
  StorageSharedKeyCredential,
} from "@azure/storage-blob"
import { Injectable, Logger, OnModuleInit } from "@nestjs/common"
import { randomUUID } from "crypto"

@Injectable()
export class UploadService implements OnModuleInit {
  private readonly blobServiceClient: BlobServiceClient
  private readonly containerName: string
  private readonly lessonContentContainerName: string
  private readonly credential: StorageSharedKeyCredential
  private readonly logger = new Logger(UploadService.name)

  constructor() {
    const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING!
    this.containerName = process.env.AZURE_STORAGE_CONTAINER_NAME ?? "uploads"
    this.lessonContentContainerName =
      process.env.AZURE_LESSON_CONTENT_CONTAINER_NAME ??
      process.env.AZURE_COURSE_CONTENT_CONTAINER_NAME ??
      "learning-content"

    this.blobServiceClient =
      BlobServiceClient.fromConnectionString(connectionString)

    const accountName = connectionString.match(/AccountName=([^;]+)/)?.[1] ?? ""
    const accountKey = connectionString.match(/AccountKey=([^;]+)/)?.[1] ?? ""
    this.credential = new StorageSharedKeyCredential(accountName, accountKey)
  }

  async generatePresignedUrl(
    originalFilename: string,
    mimeType: string,
  ): Promise<{ blobUrl: string; uploadUrl: string }> {
    const ext = originalFilename.split(".").pop() ?? "bin"
    const sanitizedExt = ext.replace(/[^a-zA-Z0-9]/g, "").slice(0, 10)
    const blobName = `bank-transfers/${randomUUID()}.${sanitizedExt}`

    const containerClient = this.blobServiceClient.getContainerClient(
      this.containerName,
    )
    await containerClient.createIfNotExists()

    const blobClient = containerClient.getBlobClient(blobName)

    const writeExpiresOn = new Date(Date.now() + 10 * 60 * 1000) // 10 min

    const writeSasToken = generateBlobSASQueryParameters(
      {
        blobName,
        containerName: this.containerName,
        contentType: mimeType,
        expiresOn: writeExpiresOn,
        permissions: BlobSASPermissions.parse("cw"),
        protocol: SASProtocol.Https,
        startsOn: new Date(Date.now() - 60 * 1000),
      },
      this.credential,
    ).toString()

    // Long-lived read SAS (1 year) for admin viewing
    const readExpiresOn = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)

    const readSasToken = generateBlobSASQueryParameters(
      {
        blobName,
        containerName: this.containerName,
        expiresOn: readExpiresOn,
        permissions: BlobSASPermissions.parse("r"),
        protocol: SASProtocol.Https,
        startsOn: new Date(Date.now() - 60 * 1000),
      },
      this.credential,
    ).toString()

    const uploadUrl = `${blobClient.url}?${writeSasToken}`
    const blobUrl = `${blobClient.url}?${readSasToken}`

    return { blobUrl, uploadUrl }
  }

  async generateLessonContentPresignedUrl(
    filename: string,
  ): Promise<{ blobUrl: string; uploadUrl: string }> {
    const safeName = filename
      .replace(/\\/g, "/")
      .split("/")
      .map((part) =>
        part
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9._-]+/g, "-")
          .replace(/^-+|-+$/g, ""),
      )
      .filter(Boolean)
      .join("/")

    const blobName = safeName.endsWith(".json")
      ? `content-creator/${safeName}`
      : `content-creator/${safeName}.json`

    const containerClient = this.blobServiceClient.getContainerClient(
      this.lessonContentContainerName,
    )
    await containerClient.createIfNotExists()

    const blobClient = containerClient.getBlobClient(blobName)
    const writeExpiresOn = new Date(Date.now() + 10 * 60 * 1000)

    const writeSasToken = generateBlobSASQueryParameters(
      {
        blobName,
        containerName: this.lessonContentContainerName,
        contentType: "application/json",
        expiresOn: writeExpiresOn,
        permissions: BlobSASPermissions.parse("cw"),
        protocol: SASProtocol.Https,
        startsOn: new Date(Date.now() - 60 * 1000),
      },
      this.credential,
    ).toString()

    return {
      blobUrl: blobClient.url,
      uploadUrl: `${blobClient.url}?${writeSasToken}`,
    }
  }

  async generateContentCreatorMediaPresignedUrl(
    originalFilename: string,
    mimeType: string,
  ): Promise<{ blobUrl: string; uploadUrl: string }> {
    const safeFilename =
      originalFilename
        .replace(/\\/g, "/")
        .split("/")
        .pop()
        ?.trim()
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 140) || "media"

    const blobName = `content-creator-media/${randomUUID()}-${safeFilename}`
    const containerClient = this.blobServiceClient.getContainerClient(
      this.lessonContentContainerName,
    )
    await containerClient.createIfNotExists()

    const blobClient = containerClient.getBlobClient(blobName)
    const writeExpiresOn = new Date(Date.now() + 10 * 60 * 1000)

    const writeSasToken = generateBlobSASQueryParameters(
      {
        blobName,
        containerName: this.lessonContentContainerName,
        contentType: mimeType,
        expiresOn: writeExpiresOn,
        permissions: BlobSASPermissions.parse("cw"),
        protocol: SASProtocol.Https,
        startsOn: new Date(Date.now() - 60 * 1000),
      },
      this.credential,
    ).toString()

    return {
      blobUrl: blobClient.url,
      uploadUrl: `${blobClient.url}?${writeSasToken}`,
    }
  }

  async generateCourseCoverPresignedUrl(
    originalFilename: string,
    mimeType: string,
  ): Promise<{ blobUrl: string; uploadUrl: string }> {
    const safeFilename =
      originalFilename
        .replace(/\\/g, "/")
        .split("/")
        .pop()
        ?.trim()
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 140) || "cover"

    const blobName = `course-covers/${randomUUID()}-${safeFilename}`
    const containerClient = this.blobServiceClient.getContainerClient(
      this.lessonContentContainerName,
    )
    await containerClient.createIfNotExists()

    const blobClient = containerClient.getBlobClient(blobName)
    const writeExpiresOn = new Date(Date.now() + 10 * 60 * 1000)

    const writeSasToken = generateBlobSASQueryParameters(
      {
        blobName,
        containerName: this.lessonContentContainerName,
        contentType: mimeType,
        expiresOn: writeExpiresOn,
        permissions: BlobSASPermissions.parse("cw"),
        protocol: SASProtocol.Https,
        startsOn: new Date(Date.now() - 60 * 1000),
      },
      this.credential,
    ).toString()

    return {
      blobUrl: blobClient.url,
      uploadUrl: `${blobClient.url}?${writeSasToken}`,
    }
  }

  async onModuleInit() {
    try {
      await this.blobServiceClient.setProperties({
        cors: [
          {
            allowedHeaders: "x-ms-blob-type,Content-Type",
            allowedMethods: "PUT",
            allowedOrigins: "*",
            exposedHeaders: "",
            maxAgeInSeconds: 3600,
          },
        ],
      })
      this.logger.log("Azure Blob Storage CORS rules configured")
    } catch (err) {
      this.logger.warn("Failed to set CORS rules on Azure Blob Storage", err)
    }
  }
}
