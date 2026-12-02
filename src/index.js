#!/usr/bin/env node
"use strict";

const {logger}=require("./Subscripts");
const cmds=["start","test","build","watch","extract"];


new Promise((resolve,reject)=>{
    process.on("unhandledRejection",reject);
    const [cmdname,...args]=process.argv.slice(2);
    if(cmds.includes(cmdname)){
        const command=require("./"+cmdname+".js");
        resolve(command(args));
    } else {
        logger.log(`Available commands: ${cmds.join(", ")}`);
        reject({message:"No such command"});
    }
}).then(()=>{
    process.exit(0);
}).catch(error=>{
    if(error) logger.error(error.message||"unknown error");
    process.exit(1);
});
