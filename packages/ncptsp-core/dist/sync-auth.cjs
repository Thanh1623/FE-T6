"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// ../../src/lib/sync/auth.ts
var auth_exports = {};
__export(auth_exports, {
  cronOnWorker: () => cronOnWorker,
  isAuthorized: () => isAuthorized
});
module.exports = __toCommonJS(auth_exports);
var import_node_crypto = require("node:crypto");
function isAuthorized(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && (0, import_node_crypto.timingSafeEqual)(got, want);
}
function cronOnWorker() {
  return process.env.CRON_ON_WORKER === "1";
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  cronOnWorker,
  isAuthorized
});
