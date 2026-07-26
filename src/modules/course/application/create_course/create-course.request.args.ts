import { Type } from "class-transformer"
import {
  IsIn,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from "class-validator"

export class CreateCourseRequestArgs {
  @IsMongoId()
  @IsOptional()
  categoryId?: string

  @IsOptional()
  @IsString()
  coverUrl?: string

  @IsNotEmpty()
  @IsString()
  description: string

  @IsNumber()
  @IsOptional()
  @Min(0)
  @Type(() => Number)
  price?: number

  @IsNumber()
  @IsOptional()
  @Max(5)
  @Min(0)
  @Type(() => Number)
  rate?: number

  @IsIn(["draft", "published"])
  @IsOptional()
  status?: "draft" | "published"

  @IsNotEmpty()
  @IsString()
  title: string
}
