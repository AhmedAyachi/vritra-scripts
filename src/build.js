#!/usr/bin/env node
"use strict";

const Webpack=require("webpack");
const {Logger,prepare}=require("./Subscripts");


module.exports=(args,cmdops)=>prepare(args,{
    env:"prod",
    ...cmdops,
}).then(options=>new Promise((resolve,reject)=>{
    const {webpackConfig,env}=options,{isProdEnv}=env;
    const {log=true}=cmdops||{};
    
    const compiler=Webpack(webpackConfig);
    compiler.run((error)=>{
        if(error) reject(error);
        else compiler.close(error=>{
            if(error) reject(error);
            else{
                if(log){
                    Logger.log([
                        `A${isProdEnv?"n optimized":""} ${env.name} build was created.`,
                        `The ${Logger.majorColor("www")} folder was ${Logger.bold(Logger.okColor("successfully"))} updated.`,
                    ]);
                    if(!isProdEnv){
                        Logger.log(Logger.getBuildNotice(env));
                    }
                }
                resolve(options);
            }
        });
    });
}));
