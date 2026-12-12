// Thin wrappers around the Salesforce CLI, used by the UI tests to
// look up, create and clean up records in the target org.
const { execFileSync } = require("node:child_process");

const TARGET_ORG = process.env.SF_TARGET_ORG || "cim-dev";

function sf(args) {
  const out = execFileSync(
    "sf",
    [...args, "--target-org", TARGET_ORG, "--json"],
    {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      // Playwright sets FORCE_COLOR; colour codes would break the JSON.
      env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" }
    }
  );
  // eslint-disable-next-line no-control-regex
  const parsed = JSON.parse(out.replace(/\u001b\[[0-9;]*m/g, ""));
  if (parsed.status !== 0) {
    throw new Error(`sf ${args.join(" ")} failed: ${parsed.message}`);
  }
  return parsed.result;
}

/** Returns a frontdoor URL that logs the browser in without a password. */
function frontdoorUrl() {
  return sf(["org", "open", "--url-only"]).url;
}

/** The org's base URL, e.g. https://xxx.my.salesforce.com */
function instanceUrl() {
  return sf(["org", "display"]).instanceUrl;
}

function query(soql) {
  return sf(["data", "query", "--query", soql]).records;
}

function queryOne(soql) {
  const records = query(soql);
  if (records.length !== 1) {
    throw new Error(`Expected 1 record, got ${records.length}: ${soql}`);
  }
  return records[0];
}

function count(soql) {
  return sf(["data", "query", "--query", soql]).totalSize;
}

/** values: { Field: 'value', ... } */
function createRecord(sobject, values) {
  const pairs = Object.entries(values).map(
    ([field, value]) => `${field}='${String(value).replace(/'/g, "\\'")}'`
  );
  return sf([
    "data",
    "create",
    "record",
    "--sobject",
    sobject,
    "--values",
    pairs.join(" ")
  ]).id;
}

function deleteRecord(sobject, id) {
  sf(["data", "delete", "record", "--sobject", sobject, "--record-id", id]);
}

module.exports = {
  TARGET_ORG,
  frontdoorUrl,
  instanceUrl,
  query,
  queryOne,
  count,
  createRecord,
  deleteRecord
};
