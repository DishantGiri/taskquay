import { prisma } from "@/lib/prisma";
import { getAccessibleProjectIds, type SessionUser } from "@/lib/permissions";

/**
 * Whose monthly report this user may open, themselves first. Employees see
 * only their own; managers also see people on their projects; admins everyone.
 */
export async function reportPeople(user: SessionUser) {
  const me = { id: user.id, name: user.name, avatarUrl: user.avatarUrl ?? null };
  if (user.role === "EMPLOYEE") return [me];
  const projectIds = await getAccessibleProjectIds(user);
  const people = await prisma.user.findMany({
    where: {
      id: { not: user.id },
      status: "ACTIVE",
      ...(projectIds
        ? {
            OR: [
              { projectMemberships: { some: { projectId: { in: projectIds } } } },
              { assignedTasks: { some: { projectId: { in: projectIds } } } },
            ],
          }
        : {}),
    },
    select: { id: true, name: true, avatarUrl: true },
    orderBy: { name: "asc" },
  });
  return [me, ...people];
}
