# Build from the repository root, because the API depends on packages/shared:
#   docker build -f apps/api/Dockerfile -t backendmasters-api .

FROM node:24-alpine AS build
WORKDIR /repo
COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
RUN npm ci --workspace @backendmasters/api --workspace @backendmasters/shared --include-workspace-root
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN npm run build --workspace @backendmasters/shared \
  && npm run build --workspace @backendmasters/api \
  && npm prune --omit=dev --workspace @backendmasters/api --workspace @backendmasters/shared --include-workspace-root

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /repo

# AWS Lambda: the Lambda Web Adapter turns each invocation into an HTTP request to this server.
# Lambda starts it as an extension; anywhere else it never runs, so this image suits any host.
COPY --from=public.ecr.aws/awsguru/aws-lambda-adapter:1.1.0 /lambda-adapter /opt/extensions/lambda-adapter
# Both the server and the adapter read PORT.
ENV PORT=4000
# Ready once the port accepts connections. The health endpoint calls Supabase, which would slow
# every cold start.
ENV AWS_LWA_READINESS_CHECK_PROTOCOL=tcp
# Where the EventBridge schedule's events are posted. See ScheduledTasksController.
ENV AWS_LWA_PASS_THROUGH_PATH=/api/v1/internal/scheduled-tasks

COPY --from=build /repo/package.json ./
COPY --from=build /repo/node_modules ./node_modules
COPY --from=build /repo/packages/shared/package.json packages/shared/
COPY --from=build /repo/packages/shared/dist packages/shared/dist
COPY --from=build /repo/apps/api/package.json apps/api/
COPY --from=build /repo/apps/api/dist apps/api/dist
WORKDIR /repo/apps/api
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/main"]
