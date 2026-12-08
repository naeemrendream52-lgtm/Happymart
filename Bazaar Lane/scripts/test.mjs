import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { closeSync, existsSync, mkdirSync, openSync, rmSync } from "node:fs";
import { resolve } from "node:path";
const token=randomBytes(6).toString("hex");
const file="test-"+token+".db";
const output=resolve("test-results","screenshots");
mkdirSync(output,{recursive:true});
const env={...process.env,RUST_LOG:process.env.RUST_LOG??"info",DATABASE_URL:"file:./"+file,SESSION_SECRET:randomBytes(32).toString("hex"),SITE_URL:"http://127.0.0.1:3201",STRIPE_TEST_SECRET_KEY:"",BAZAAR_SCREENSHOTS:output,
  S3_BUCKET:"bazaar-lane-test",S3_ENDPOINT:"http://127.0.0.1:3202",AWS_REGION:"us-east-1",
  AWS_PROFILE:"",AWS_ACCESS_KEY_ID:"bazaar-test",AWS_SECRET_ACCESS_KEY:"bazaar-test-secret",AWS_SESSION_TOKEN:""};
try {
  closeSync(openSync(resolve("prisma",file),"a"));
  for(const [script,...args] of [["node_modules/prisma/build/index.js","db","push","--skip-generate"],["prisma/seed.mjs"],["node_modules/@playwright/test/cli.js","test",...process.argv.slice(2)]]) {
    const child=spawnSync(process.execPath,[resolve(script),...args],{env,stdio:"inherit"});
    if(child.status!==0){process.exitCode=child.status??1;break;}
  }
} finally {
  for(const suffix of ["","-journal","-wal","-shm"]) {
    const path=resolve("prisma",file+suffix);
    if(existsSync(path)) rmSync(path);
  }
}
