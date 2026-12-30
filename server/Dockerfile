FROM rust:1.101-slim AS build
WORKDIR /server
COPY Cargo.toml Cargo.lock ./
COPY src src
COPY fields fields
RUN cargo build --release --locked --bin spb-server

FROM debian:stable-slim
COPY --from=build /server/target/release/spb-server /usr/local/bin/
ENV ADDRESS=0.0.0.0:5190
EXPOSE 5190
USER nobody
CMD ["spb-server"]
