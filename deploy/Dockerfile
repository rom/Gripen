# Run with the matching restrictions:
#   docker run --read-only --cap-drop ALL --security-opt no-new-privileges \
#     -v gripen:/data -p 8080:8080 gripen
FROM golang:1.25 AS build
ARG VERSION=dev
WORKDIR /src
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -buildvcs=false -ldflags "-s -w -X main.version=${VERSION}" -o /gripen ./cmd/gripen && mkdir /data
FROM scratch
COPY --from=build /gripen /gripen
COPY --from=build --chown=65532:65532 /data /data
USER 65532:65532
VOLUME /data
EXPOSE 8080
HEALTHCHECK CMD ["/gripen", "-healthcheck", "-listen", "0.0.0.0"]
ENTRYPOINT ["/gripen", "-listen", "0.0.0.0", "-data-dir", "/data"]
