# Load tests

Placeholder for future load and concurrency tests of the backend API.

Planned scope:

- **Concurrent reservations** – many clients trying to reserve the same item at once;
  verify that exactly one succeeds and the rest receive a conflict response.
- **TTL locks** – verify that expired locks are released and the item becomes available again.
- **Throughput / latency** – baseline measurements of the main read endpoints.

Tooling (e.g. k6 or autocannon) will be chosen when the reservation API exists.
Test results should be written to `load-tests/results/` (git-ignored).
