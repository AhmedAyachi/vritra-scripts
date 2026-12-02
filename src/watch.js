#!/usr/bin/env node
"use strict";

const Webpack=require("webpack");
const {Logger,prepare}=require("./Subscripts");

module.exports=(args)=>prepare([...args,"--env=dev"]).
then(options=>new Promise((resolve,reject)=>{
    const {webpackConfig,env}=options;
    Object.assign(webpackConfig.output,{
        filename:"[name].js",
    });
    const compiler=Webpack(webpackConfig);
    Logger.log(`Starting watch in ${env.name} mode ...`);
    let index=0;
    compiler.watch(webpackConfig.watchOptions,(error)=>{
        if(error) reject(error);
        else{
            if(index){
                const now=new Date(Date.now());
                const hours=now.getHours(),minutes=now.getMinutes(),seconds=now.getSeconds();
                const time=[hours,minutes,seconds].map(number=>number>9?number:("0"+number)).join(":");
                Logger.log(`${index}. www folder ${Logger.bold(Logger.okColor("successfully"))} updated at ${Logger.minorColor(time)}.`);
            } 
            else{
                Logger.log([
                    `${Logger.brandColor("Vritra")} is now watching your ${Logger.majorColor("src")} folder for changes.`,
                    `The ${Logger.majorColor("www")} folder content will get updated accordingly.`
                ]);
                resolve(options);
            }
            index++;
        }
    });
}));
