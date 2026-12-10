.PHONY: build test vet bench cluster clean

BIN_DIR := bin

build:
	@mkdir -p $(BIN_DIR)
	go build -o $(BIN_DIR)/vexdb-server ./cmd/vexdb-server
	go build -o $(BIN_DIR)/vexdb-cli ./cmd/vexdb-cli

test:
	go test -v -race ./...

vet:
	go vet ./...

bench:
	go test -bench=. -benchmem ./...

cluster:
	docker compose -f deploy/docker-compose.yml up

clean:
	rm -rf $(BIN_DIR)
