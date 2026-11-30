import { FilterQuery, Query } from "mongoose";
import { excludeField } from "./constant";

export class QueryBuilder<T> {
  public modelQuery: Query<T[], T>;
  public readonly query: Record<string, string>;
  private baseQuery: Query<any[], any>;
  private filterQuery: FilterQuery<T> = {};

  constructor(modelQuery: Query<any[], any>, query: Record<string, any>) {
    this.baseQuery = modelQuery;
    this.modelQuery = modelQuery.lean<T[]>();
    this.query = Object.entries(query || {}).reduce<Record<string, string>>(
      (acc, [key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          acc[key] = String(value);
        }
        return acc;
      },
      {}
    );
  }

  filter(): this {
    const filter: Record<string, any> = { ...this.query };

    for (const field of excludeField) {
      delete filter[field];
    }

    this.filterQuery = { ...this.filterQuery, ...filter };
    this.modelQuery = this.modelQuery.find(this.filterQuery);
    return this;
  }

  search(searchableFields: string[]): this {
    const rawSearch = this.query.searchTerm || this.query.search || "";
    const searchTerm = rawSearch.trim();

    if (!searchTerm || searchableFields.length === 0) return this;

    this.filterQuery = {
      ...this.filterQuery,
      $or: searchableFields.map((field) => ({
        [field]: { $regex: searchTerm, $options: "i" },
      })),
    };

    this.modelQuery = this.modelQuery.find(this.filterQuery);
    return this;
  }

  sort(): this {
    const sort = this.query.sort || "-createdAt";
    this.modelQuery = this.modelQuery.sort(sort);
    return this;
  }

  fields(): this {
    const fields = this.query.fields?.split(",").join(" ") || "";
    if (fields) {
      this.modelQuery = this.modelQuery.select(fields).lean<T[]>();
    }
    return this;
  }

  paginate(): this {
    const page = Math.max(1, Number(this.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(this.query.limit) || 10));
    const skip = (page - 1) * limit;

    this.modelQuery = this.modelQuery.skip(skip).limit(limit);
    return this;
  }

  build() {
    return this.modelQuery;
  }

  async getMeta() {
    const total = await this.baseQuery.model.countDocuments(
      this.modelQuery.getFilter()
    );
    const page = Math.max(1, Number(this.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(this.query.limit) || 10));

    return {
      page,
      limit,
      total,
      totalPage: Math.ceil(total / limit),
    };
  }
}
