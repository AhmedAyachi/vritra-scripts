#!/usr/bin/env node
"use strict";

const {Logger}=require("./Subscripts");
const cmds=["start","test","build","watch","extract"];


new Promise((resolve,reject)=>{
    process.on("unhandledRejection",reject);
    const [cmdname,...args]=process.argv.slice(2);
    if(cmds.includes(cmdname)){
        const command=require("./"+cmdname+".js");
        resolve(command(args));
    } else {
        Logger.log(`Available commands: ${cmds.join(", ")}`);
        reject({message:"No such command"});
    }
}).catch(error=>{
    if(error) Logger.error(error.message||"unknown error");
    process.exit(1);
});
