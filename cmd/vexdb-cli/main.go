package main

import (
	"fmt"
	"os"
)

const version = "0.0.1-dev"

func main() {
	fmt.Fprintf(os.Stdout, "vexdb-cli %s — interactive client for VexDB\n", version)
	fmt.Fprintln(os.Stdout, "Planned commands: PUT, GET, DELETE, SCAN, STATS")
}
