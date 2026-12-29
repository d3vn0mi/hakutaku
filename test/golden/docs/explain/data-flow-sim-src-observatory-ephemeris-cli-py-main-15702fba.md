---
{
  "key": "data-flow-sim-src-observatory-ephemeris-cli-py-main-15702fba",
  "hash": "38a198daa1f8e5b67e602c772911561db42c1087540a066f62a8668f05c0aee1",
  "target": "observatory:sim/src/observatory/ephemeris/cli.py#main",
  "hops": [
    {
      "from": "observatory:sim/src/observatory/ephemeris/cli.py#main",
      "to": "observatory:sim/src/observatory/ephemeris/cli.py#print_table",
      "note": "The table command hands the body and the day count to print_table. MODEL-SENTINEL"
    },
    {
      "from": "observatory:sim/src/observatory/ephemeris/cli.py#print_table",
      "to": "observatory:sim/src/observatory/ephemeris/service.py#EphemerisService.where",
      "note": "Each day asks the service where the body is. MODEL-SENTINEL"
    },
    {
      "from": "observatory:sim/src/observatory/ephemeris/cli.py",
      "to": "observatory:sim/src/observatory/ephemeris/service.py",
      "note": "MODEL-SENTINEL ``` </blockquote> [x](javascript:alert(1)) --> <b>"
    },
    {
      "from": "observatory:sim/src/observatory/ephemeris/service.py#EphemerisService.where",
      "to": "observatory:sim/src/observatory/ephemeris/table.py",
      "note": "The service reads its tables. MODEL-SENTINEL"
    },
    {
      "from": "observatory:sim/src/observatory/ephemeris/cli.py#main",
      "to": "observatory:sim/src/observatory/ephemeris/gone.py",
      "note": "BAD-SENTINEL: this hop names a file the map does not hold."
    }
  ]
}
---
A table request runs from the console script through the service to its tables. MODEL-SENTINEL
