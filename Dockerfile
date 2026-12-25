FROM node:24-bookworm-slim AS web
WORKDIR /src
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY api/BugLens.csproj api/
RUN dotnet restore api
COPY api/ api/
COPY --from=web /src/api/wwwroot api/wwwroot
RUN dotnet publish api -c Release --no-restore -o /out

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /out .
ENV ASPNETCORE_HTTP_PORTS=8080 Storage=/data
RUN mkdir -p /data && chown $APP_UID /data
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet","BugLens.dll"]
