import { prisma } from "./prisma";
import { slugify } from "./utils";

export async function availableSlug(name: string) {
  const base = slugify(name);
  let slug = base;
  for (let i = 1; await prisma.workspace.findUnique({ where: { slug } }); i++) {
    slug = `${base}-${i}`;
  }
  return slug;
}
