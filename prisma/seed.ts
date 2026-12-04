import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";

config({ path: ".env.local" });

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const owner = await prisma.user.upsert({
    where: { email: "gambino@growlinkz.com" },
    create: {
      clerkId: "clerk_seed_owner",
      email: "gambino@growlinkz.com",
      name: "Gambino",
      agencyRole: "OWNER",
    },
    update: {
      name: "Gambino",
      agencyRole: "OWNER",
    },
  });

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

  await prisma.user.update({
    where: { id: owner.id },
    data: {},
  });
}

main()
  .catch((error: unknown) => {
    process.stderr.write(
      `${error instanceof Error ? error.message : "Seed failed"}\n`,
    );
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
