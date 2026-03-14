import "dotenv/config"

import Fastify from "fastify"
import z, { slugify } from "zod"
import fastifyApiReference from "@scalar/fastify-api-reference";
import fastifySwagger from "@fastify/swagger"
import fastifySwaggerUI from "@fastify/swagger-ui"

import {
  ZodTypeProvider,
  validatorCompiler,
  serializerCompiler,
  jsonSchemaTransform
} from "fastify-type-provider-zod"
import { auth } from "./lib/auth"
import fastifyCors from "@fastify/cors"

const app = Fastify({
  logger: true,
})

app.setValidatorCompiler(validatorCompiler)
app.setSerializerCompiler(serializerCompiler)

await app.register(fastifySwagger, {
  openapi: {
    info: {
      title: "BootCamp treinos API ",
      description: "API para o botcamp de treinos  do fsc",
      version: "1.0.0",
    },  
    servers: [
        {
            description: "Localhost",
            url: "http://localhost:8081", 
        },
    ],
  },
  transform: jsonSchemaTransform,
});



await app.register(fastifyCors, {
  origin:["http://localhost:3000"],
  Credential: true,
});

await app.register(fastifyApiReference, {
  routePrefix: "./docs",
  configuration: {
    sources:[
      {
        title: "Coach API",
        slug: "coach-api",
        url: "/swagger.json",
      },
      {
        title: "Bootcamp projeto treino API ",
        slug: "bootcamp-projeto-api",
        url: "/api/auth/open-api/generate-schema",
      },
    ],
  },
});


app.withTypeProvider<ZodTypeProvider>().route({
  method: "GET",
  url: "/",
  schema: {
    description: "Hello world!",
    tags: ["Hello world"],
    response: {
      200: z.object({
        message: z.string(),
      }),
    },
  },
  handler: () => {
    return {
      message: "Hello world",
    }
  },
})


// Register authentication endpoint
app.route({
  method: ["GET", "POST"],
  url: "/api/auth/*",
  async handler(request: { url: string | URL; headers: { [s: string]: unknown } | ArrayLike<unknown>; method: any; body: any }, reply: { status: (arg0: number) => { (): any; new(): any; send: { (arg0: { error: string; code: string }): void; new(): any } }; header: (arg0: string, arg1: string) => void; send: (arg0: string | null) => void }) {
    try {
      // Construct request URL
      const url = new URL(request.url, `http://${request.headers.host}`);
      
      // Convert Fastify headers to standard Headers object
      const headers = new Headers();
      Object.entries(request.headers).forEach(([key, value]) => {
        if (value) headers.append(key, value.toString());
      });
      // Create Fetch API-compatible request
      const req = new Request(url.toString(), {
        method: request.method,
        headers,
        ...(request.body ? { body: JSON.stringify(request.body) } : {}),
      });
      // Process authentication request
      const response = await auth.handler(req);
      // Forward response to client
      reply.status(response.status);
      response.headers.forEach((value, key) => reply.header(key, value));
      reply.send(response.body ? await response.text() : null);
    } catch (error) {
      app.log.error("Authentication Error:", error);
      reply.status(500).send({ 
        error: "Internal authentication error",
        code: "AUTH_FAILURE"
      });
    }
  }
});
app.listen({ port: Number(process.env.PORT) || 8081 })

