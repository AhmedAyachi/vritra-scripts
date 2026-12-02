#!/usr/bin/env node
"use strict";

const FileSystem=require("fs");
const Webpack=require("webpack");
const WebpackDevServer=require("webpack-dev-server");
const build=require("./build");
const {getArgValue,isFreePort,Logger}=require("./Subscripts");
const phonegap=require("connect-phonegap");
const cordova=require("cordova-serve")();
const processDir=process.cwd();
const browserPlatformEntry=`${processDir}/platforms/browser/www`;


module.exports=(args,cmdops={})=>build(args,{
    env:"dev",
    ...cmdops,
    log:false,
    isDevServer:true,
}).then(data=>{
    const {env}=data,{log=true}=cmdops;
    if(FileSystem.existsSync(browserPlatformEntry)){
        const {webpackConfig}=data;
        Object.assign(webpackConfig.output,{
            clean:false,
            filename:"[name].js",
        });
        const {port}=webpackConfig.devServer;
        const noOpen=Boolean("noOpen" in cmdops?cmdops.noOpen:getArgValue("--no-open",args));
        if(noOpen) webpackConfig.devServer.open=false;
        return isFreePort(port).then(()=>{
            const {isDevEnv}=env;
            if(log){
                Logger.log(`Starting ${Logger.bold(isDevEnv?"Webpack":"Phonegap")} server in ${env.name} mode ...`);
            }
            return (isDevEnv?startWebPackServer:startPhonegapServer)(data,log);
        }).catch(error=>{
            if(log){
                Logger.error(error.message);
                if(error.portInUse){
                    Logger.log([
                        `use the ${Logger.majorColor("--port option")} to specify a different port.\n`,
                        `--port=<PORT_NUMBER>`,
                    ]);
                }
            }
        });
    } else {
        Logger.log([
            `Browser platform is required to run a ${env.name} server.`,
            `Try running: ${Logger.majorColor("cordova platform add browser")}`,
        ]);
        return Promise.reject();
    }
});

const startWebPackServer=(data,log)=>new Promise((resolve,reject)=>{
    const {webpackConfig,env,ipaddress}=data;
    const devServer=new WebpackDevServer(webpackConfig.devServer,Webpack(webpackConfig));
    devServer.startCallback(error=>{
        if(error) reject(error);
        else{
            if(log) Logger.logServerInfo({
                ipaddress,env,
                port:Logger.bold(devServer.options.port),
            });
            resolve(data);
        }
    });
});

const startPhonegapServer=(data,log)=>new Promise((resolve,reject)=>{
    const {webpackConfig,env,ipaddress}=data;
    webpackConfig.output.path=webpackConfig.devServer.static.directory;
    const compiler=Webpack(webpackConfig);
    compiler.watch(webpackConfig.watchOptions,(error)=>{
        if(error) reject(error);
        else{
            const {devServer}=webpackConfig,{port}=devServer;
            process.cwd=()=>processDir+"/platforms/browser/";
            phonegap.serve({...phonegapOptions,port}).once("complete",()=>{
                if(log) Logger.logServerInfo({ipaddress,port,env});
                if(devServer.open) cordova.launchBrowser({url:`http://localhost:${port}`});
            }).on("error",reject);
            process.cwd=()=>processDir;
            resolve(data);
        }
    });
}),phonegapOptions={
    browser:true,
    autoreload:true,
    proxy:true,
    livereload:false,
    connect:false,
    console:false,
    deploy:false,
    homepage:false,
    localtunnel:false,
    push:false,
    refresh:false,
};
