package main

import (
	"fmt"
	"os"
)

const version = "0.0.1-dev"

func main() {
	fmt.Fprintf(os.Stdout, "vexdb-server %s — distributed hybrid KV & vector storage engine\n", version)
	fmt.Fprintln(os.Stdout, "Status: Phase 1 storage core under active development. See docs/design-doc.md.")
}
