import "dotenv/config";

import Fastify from "fastify";
import z from "zod";

import fastifyApiReference from "@scalar/fastify-api-reference";
import fastifySwagger from "@fastify/swagger";

import {
  ZodTypeProvider,
  validatorCompiler,
  serializerCompiler,
  jsonSchemaTransform,
} from "fastify-type-provider-zod";

import fastifyCors from "@fastify/cors";

import { auth } from "./lib/auth";

const app = Fastify({
  logger: true,
});

app.setValidatorCompiler(validatorCompiler);
app.setSerializerCompiler(serializerCompiler);

async function start() {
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
    origin: ["http://localhost:3000"],
    credentials: true,
  });

  await app.register(fastifyApiReference, {
    routePrefix: "/docs",
    configuration: {
      sources: [
        {
          title: "Coach API",
          slug: "coach-api",
          url: "/swagger.json",
        },
        {
          title: "Bootcamp projeto treino API ",
          slug: "bootcamp-projeto -api",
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
      };
    },
  });

  app.route({
    method: ["GET", "POST"],
    url: "/api/auth/*",
    async handler(request: any, reply: any) {
      try {
        const url = new URL(request.url, `http://${request.headers.host}`);

        const headers = new Headers();

        Object.entries(request.headers).forEach(([key, value]) => {
          if (value) headers.append(key, value.toString());
        });

        const req = new Request(url.toString(), {
          method: request.method,
          headers,
          ...(request.body
            ? { body: JSON.stringify(request.body) }
            : {}),
        });

        const response = await auth.handler(req);

        reply.status(response.status);

        response.headers.forEach((value, key) =>
          reply.header(key, value)
        );

        reply.send(response.body ? await response.text() : null);
      } catch (error) {
        app.log.error("Authentication Error:", error);

        reply.status(500).send({
          error: "Internal authentication error",
          code: "AUTH_FAILURE",
        });
      }
    },
  });

  await app.listen({
    port: Number(process.env.PORT) || 8081,
  });
}

start();
