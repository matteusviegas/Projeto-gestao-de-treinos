import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { betterAuth } from "better-auth";
import {openAPI} from "better-auth/plugins"
import { prismaAdapter } from "better-auth/adapters/prisma";

const prisma = new PrismaClient({
    adapter: new  PrismaPg({connectionString: process.env.DATABASE_URL! })

});

export const auth = betterAuth({
    trustedOrigins: ["http://localhost:3000"],
    emailAndPassword :{
        enabled:true,
    }, 
database: prismaAdapter(prisma, {
    provider :"postgresql"
}),
plugins: [openAPI()], 

});