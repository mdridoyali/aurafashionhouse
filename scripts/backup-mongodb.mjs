// Run on a trusted backup host, never in a public Vercel function.
import {spawnSync} from "node:child_process";
import {mkdirSync, statSync, renameSync, unlinkSync} from "node:fs";
import {resolve, join} from "node:path";
const config=process.env.MONGODUMP_CONFIG;
const directory=process.env.AURA_BACKUP_DIR;
if(!config||!directory)throw Error("Set MONGODUMP_CONFIG and AURA_BACKUP_DIR first");
const dest=resolve(directory);mkdirSync(dest,{recursive:true,mode:0o700});
if(process.platform!=="win32" && (statSync(config).mode & 0o077))throw Error("Restrict backup configuration permissions (chmod 600)");
const filename=join(dest,`aura-${new Date().toISOString().replace(/[:.]/g,"-")}.archive.gz`);
const temp=filename+".partial";
process.umask(0o077);
const result=spawnSync("mongodump",["--config",resolve(config),"--archive="+temp,"--gzip"],{stdio:"inherit"});
if(result.error||result.status!==0){try{unlinkSync(temp)}catch{};throw Error("Backup failed; check database tools and access")}
renameSync(temp,filename);console.log("Backup saved:",filename);
