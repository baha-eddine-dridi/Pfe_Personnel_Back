import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from "@nestjs/common"
import { ConfirmedGuard } from "src/guards/confirmed.guard"
import { RoleGuard } from "src/guards/role.guard"

import { UploadService } from "./upload.service"

type PresignBody = {
  filename: string
  mimeType: string
}

type LessonContentPresignBody = {
  filename: string
}

type ContentCreatorMediaPresignBody = {
  filename: string
  mimeType: string
}

type CourseCoverPresignBody = {
  filename: string
  mimeType: string
}

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]

const MAX_FILENAME_LENGTH = 255

@Controller("upload")
@UseGuards(new ConfirmedGuard())
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @HttpCode(HttpStatus.OK)
  @Post("presign")
  async presign(@Body() body: PresignBody) {
    if (
      !body.filename ||
      typeof body.filename !== "string" ||
      !body.mimeType ||
      typeof body.mimeType !== "string"
    ) {
      throw new BadRequestException("filename and mimeType are required")
    }

    if (body.filename.length > MAX_FILENAME_LENGTH) {
      throw new BadRequestException("filename is too long")
    }

    if (!ALLOWED_MIME_TYPES.includes(body.mimeType)) {
      throw new BadRequestException(
        `Unsupported file type. Allowed: ${ALLOWED_MIME_TYPES.join(", ")}`,
      )
    }

    return this.uploadService.generatePresignedUrl(body.filename, body.mimeType)
  }

  @HttpCode(HttpStatus.OK)
  @Post("lesson-content/presign")
  @UseGuards(RoleGuard("admin"))
  async presignLessonContent(@Body() body: LessonContentPresignBody) {
    if (!body.filename || typeof body.filename !== "string") {
      throw new BadRequestException("filename is required")
    }

    if (body.filename.length > MAX_FILENAME_LENGTH) {
      throw new BadRequestException("filename is too long")
    }

    return this.uploadService.generateLessonContentPresignedUrl(body.filename)
  }

  @HttpCode(HttpStatus.OK)
  @Post("course-cover/presign")
  @UseGuards(RoleGuard("admin"))
  async presignCourseCover(@Body() body: CourseCoverPresignBody) {
    if (
      !body.filename ||
      typeof body.filename !== "string" ||
      !body.mimeType ||
      typeof body.mimeType !== "string"
    ) {
      throw new BadRequestException("filename and mimeType are required")
    }

    if (body.filename.length > MAX_FILENAME_LENGTH) {
      throw new BadRequestException("filename is too long")
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(body.mimeType)) {
      throw new BadRequestException("Unsupported cover image type")
    }

    return this.uploadService.generateCourseCoverPresignedUrl(
      body.filename,
      body.mimeType,
    )
  }

  @HttpCode(HttpStatus.OK)
  @Post("content-creator/media/presign")
  @UseGuards(RoleGuard("admin"))
  async presignContentCreatorMedia(
    @Body() body: ContentCreatorMediaPresignBody,
  ) {
    if (
      !body.filename ||
      typeof body.filename !== "string" ||
      !body.mimeType ||
      typeof body.mimeType !== "string"
    ) {
      throw new BadRequestException("filename and mimeType are required")
    }

    if (body.filename.length > MAX_FILENAME_LENGTH) {
      throw new BadRequestException("filename is too long")
    }

    if (!ALLOWED_MIME_TYPES.includes(body.mimeType)) {
      throw new BadRequestException(
        `Unsupported file type. Allowed: ${ALLOWED_MIME_TYPES.join(", ")}`,
      )
    }

    return this.uploadService.generateContentCreatorMediaPresignedUrl(
      body.filename,
      body.mimeType,
    )
  }
}
