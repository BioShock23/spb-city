FROM rust:1.101-slim AS build
WORKDIR /server
COPY Cargo.toml Cargo.lock ./
COPY race-core race-core
COPY src src
COPY fields fields
ARG SERVER_FEATURES=""
RUN cargo build --release --locked --bin spb-server --features "$SERVER_FEATURES"

FROM debian:stable-slim
COPY --from=build /server/target/release/spb-server /usr/local/bin/
ENV ADDRESS=0.0.0.0:5190
EXPOSE 5190
USER nobody
CMD ["spb-server"]
