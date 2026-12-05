import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { parseOwnerEmails } from "../src/server/services/user-sync";
import { SCUML_CATEGORY_PLACEHOLDERS } from "./scuml-categories";

// test/db-command.ts sets ENV_FILE=.env.test; otherwise this is the dev DB.
config({ path: process.env.ENV_FILE ?? ".env.local" });

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  // Owners are not seeded with a fake clerkId: anyone whose email is in
  // OWNER_EMAILS becomes OWNER on first sign-in (see syncUser). Promote any
  // matching rows that already exist.
  const ownerEmails = [...parseOwnerEmails(process.env.OWNER_EMAILS)];
  if (ownerEmails.length > 0) {
    await prisma.user.updateMany({
      where: { email: { in: ownerEmails } },
      data: { agencyRole: "OWNER" },
    });
  }

  const manager = await prisma.user.upsert({
    where: { email: "manager@growlinkz.com" },
    create: {
      clerkId: "clerk_seed_manager",
      email: "manager@growlinkz.com",
      name: "Agency Manager",
      agencyRole: "MANAGER",
    },
    update: {
      name: "Agency Manager",
      agencyRole: "MANAGER",
    },
  });

  const creator = await prisma.user.upsert({
    where: { email: "creator@growlinkz.com" },
    create: {
      clerkId: "clerk_seed_creator",
      email: "creator@growlinkz.com",
      name: "Agency Creator",
      agencyRole: "CREATOR",
    },
    update: {
      name: "Agency Creator",
      agencyRole: "CREATOR",
    },
  });

  const verity = await prisma.client.upsert({
    where: { slug: "verity-homes" },
    create: {
      slug: "verity-homes",
      name: "Verity Homes",
      industry: "Real estate",
      plan: "Growth",
      status: "ACTIVE",
      feeKobo: 30000000,
      billingCycle: "MONTHLY",
    },
    update: {
      name: "Verity Homes",
      industry: "Real estate",
      plan: "Growth",
      status: "ACTIVE",
      feeKobo: 30000000,
      billingCycle: "MONTHLY",
    },
  });

  const greaterPlace = await prisma.client.upsert({
    where: { slug: "greater-place" },
    create: {
      slug: "greater-place",
      name: "Greater Place",
      industry: "Nonprofit",
      plan: "Starter",
      status: "ACTIVE",
      feeKobo: 15000000,
      billingCycle: "MONTHLY",
    },
    update: {
      name: "Greater Place",
      industry: "Nonprofit",
      plan: "Starter",
      status: "ACTIVE",
      feeKobo: 15000000,
      billingCycle: "MONTHLY",
    },
  });

  const orthoRoyal = await prisma.client.upsert({
    where: { slug: "orthoroyal" },
    create: {
      slug: "orthoroyal",
      name: "OrthoRoyal",
      industry: "[Industry]",
      plan: "Growth",
      status: "ACTIVE",
      feeKobo: 30000000,
      billingCycle: "MONTHLY",
    },
    update: {
      name: "OrthoRoyal",
      industry: "[Industry]",
      plan: "Growth",
      status: "ACTIVE",
      feeKobo: 30000000,
      billingCycle: "MONTHLY",
    },
  });

  for (const [userId, clientId] of [
    [manager.id, verity.id],
    [manager.id, greaterPlace.id],
    [creator.id, verity.id],
    [creator.id, orthoRoyal.id],
  ]) {
    await prisma.clientAssignment.upsert({
      where: {
        userId_clientId: {
          userId,
          clientId,
        },
      },
      create: {
        userId,
        clientId,
      },
      update: {},
    });
  }
}

async function seedScumlCategories() {
  // Placeholders only: never overwrite a category the lawyer has approved.
  for (const category of SCUML_CATEGORY_PLACEHOLDERS) {
    const existing = await prisma.scumlCategory.findUnique({
      where: { slug: category.slug },
    });
    if (existing?.status === "APPROVED") continue;
    await prisma.scumlCategory.upsert({
      where: { slug: category.slug },
      create: { ...category, status: "PENDING_LAWYER_APPROVAL" },
      update: { ...category, status: "PENDING_LAWYER_APPROVAL" },
    });
  }
}

main()
  .then(seedScumlCategories)
  .catch((error: unknown) => {
    process.stderr.write(
      `${error instanceof Error ? error.message : "Seed failed"}\n`,
    );
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
