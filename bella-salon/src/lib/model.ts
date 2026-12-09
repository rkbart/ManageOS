import { prisma } from "@/lib/db";

export type ModelRow = Record<string, unknown>;
export type ModelWhere = Record<string, unknown>;

export interface ModelDelegate {
  findMany(args?: {
    where?: ModelWhere;
    orderBy?: Record<string, "asc" | "desc">;
    take?: number;
    include?: Record<string, unknown>;
    select?: Record<string, boolean>;
  }): Promise<ModelRow[]>;
  findFirst(args?: {
    where?: ModelWhere;
    include?: Record<string, unknown>;
    select?: Record<string, boolean>;
  }): Promise<ModelRow | null>;
  findUnique(args: {
    where: { id: string };
    select?: Record<string, boolean>;
  }): Promise<ModelRow | null>;
  count(args?: { where?: ModelWhere }): Promise<number>;
  create(args: { data: ModelRow }): Promise<ModelRow>;
  update(args: { where: { id: string }; data: ModelRow }): Promise<ModelRow>;
  updateMany(args: {
    where: ModelWhere;
    data: ModelRow;
  }): Promise<{ count: number }>;
  delete(args: { where: { id: string } }): Promise<ModelRow>;
}

export function modelDelegate(model: string): ModelDelegate {
  // Model names are selected from the validated, generator-authored industry registry.
  const delegates = prisma as unknown as Record<string, ModelDelegate>;
  const delegate = delegates[`${model[0]!.toLowerCase()}${model.slice(1)}`];
  if (!delegate)
    throw new Error(
      `Database model ${model} is not included in this generated application.`,
    );
  return delegate;
}
