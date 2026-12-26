import { PrismaClient } from "@prisma/client";

// One shared connection to the database for the whole app
export const prisma = new PrismaClient();