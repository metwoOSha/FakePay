import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class PageQueryDto {
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page: number = 1;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    limit: number = 20;
}

/** Prisma skip/take for a page */
export function pageWindow(query: PageQueryDto) {
    return { skip: (query.page - 1) * query.limit, take: query.limit };
}

/** One page of a list, like Stripe's list objects */
export function toPage<T>(data: T[], total: number, query: PageQueryDto) {
    return { object: 'list' as const, data, page: query.page, limit: query.limit, total, hasMore: query.page * query.limit < total };
}
