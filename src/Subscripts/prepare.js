#!/usr/bin/env node
"use strict";

const Path=require("path");
const FileSystem=require("fs");
const webpack=require("webpack");
const processDir=process.cwd();
const envIds=["dev","test","prod"];
const {getArgValue,mergeObjects}=require("./Utils.js");
const cacheDirPath=`${processDir}/node_modules/.cache/vritra-scripts/`;

module.exports=(args,options={})=>new Promise((resolve,reject)=>{
    const {withCypressConfig}=options;
    const env=getEnvObject(args,options),isProdEnv=(env.id==="prod");
    const vritraConfig=getVritraConfig(env,args,options);
    const defaultConfig=require("../Config/webpack.config.js")({env,config:vritraConfig});
    const cypressConfig=withCypressConfig&&getCypressConfig(env,vritraConfig,args);
    if(!FileSystem.existsSync(cacheDirPath)) FileSystem.mkdirSync(cacheDirPath,{recursive:true});
    resolve({
        ipaddress:(!isProdEnv)&&getLocalIpAddress(),
        webpackConfig:getWebPackConfig(defaultConfig,vritraConfig),
        cacheDirPath,env,cypressConfig,
    });
});

const getCypressConfig=(env,vritraConfig,args)=>{
    const {definitions}=vritraConfig,cypressEnv={...env};
    for(const key in definitions){
        const value=definitions[key];
        cypressEnv[key]=typeof(value)==="string"?value.replace(/^['"](.*)['"]$/,"$1"):value;
    }
    return {
        ...vritraConfig.cypress,
        env:cypressEnv,
        e2e:mergeObjects(vritraConfig.cypress?.e2e,{
            defaultBrowser:getArgValue("--browser",args),
        }),
    };
};

const getWebPackConfig=(defaultConfig,customConfig)=>{
    const config=defaultConfig;
    if(customConfig){
        const {plugins}=config;
        const {provide,definitions,ignore,copy}=customConfig;
        if(provide) plugins.unshift(new webpack.ProvidePlugin(provide));
        if(definitions) plugins.unshift(new webpack.DefinePlugin(definitions));
        if(Array.isArray(ignore)){
            const ignores=[];
            for(const value of ignore){
                let options;
                if(typeof(value)==="string"){
                    options={resourceRegExp:new RegExp(`^${value}$`)};
                } else {
                    options=value instanceof RegExp?{resourceRegExp:value}:value;
                }
                if(options) ignores.push(new webpack.IgnorePlugin(options));
            }
            plugins.unshift(...ignores);
        }
        handleOutputCopy(copy,config);
        [
            "cypress","html","copy",
            "definitions","provide","ignore",
        ].forEach(key=>{
            delete customConfig[key];
        });
        mergeObjects(config,customConfig);
    }
    return config;
}

const getVritraConfig=(env,args,options)=>{
    let customConfig;
    const configPath=`${processDir}/vritra.config.js`;
    const exists=FileSystem.existsSync(configPath);
    if(exists){
        const customConfigExport=require(configPath);
        customConfig=typeof(customConfigExport)==="function"?
            customConfigExport({env,webpack,args}):
            customConfigExport
        ;
    }
    if(!customConfig) customConfig={};

    const customPort=getCustomPort(args,options);
    if(customPort){
        let {devServer}=customConfig;
        if(!devServer) devServer=customConfig.devServer={};
        devServer.port=customPort;
    }

    return customConfig;
}

const getCustomPort=(args,options)=>{
    let customPort=getArgValue("--port",args);
    if(!customPort) customPort=options?.port;
    return customPort;
}

const getEnvObject=(args,options={})=>{
    let envId;
    const envarg=args.find(arg=>arg.startsWith("--env=")||arg.match(/^-(d|t|p)$/g));    
    if(envarg){
        if(envarg.length===2){
            const char=envarg[1];
            envId=envIds.find(id=>id.startsWith(char));
        } else {
            const value=envarg.substring(envarg.indexOf("=")+1);
            if(envIds.includes(value)) envId=value;
        }
    }
    if(!envId) envId=options.env||"dev";

    const isDevEnv=envId.startsWith("dev");
    const isTestEnv=envId.startsWith("test");
    const isProdEnv=envId.startsWith("prod");
    return {
        id:envId,
        name:(()=>{
            if(isTestEnv) return "testing";
            else if(isDevEnv) return "development";
            else return "production";
        })(),
        isDevEnv,isTestEnv,isProdEnv,
        isDevServer:Boolean(options?.isDevServer),
    }
}

const getLocalIpAddress=()=>{
    const os=require("node:os");
    const networkInterfaces=os.networkInterfaces();
    const wifiNetwork=networkInterfaces["Wi-Fi"]||networkInterfaces["en0"];
    const localIP=wifiNetwork?.find(({family})=>family?.toLowerCase()==="ipv4")?.address;
    return localIP;
}

const handleOutputCopy=(copy,config)=>{
    const {plugins}=config;
    const patterns=(it=>Array.isArray(it)?it:null)(copy?.patterns||copy);
    if(patterns){
        const copyConfig=config.output.copy;
        patterns.forEach(pattern=>{
            const {to}=pattern;
            if((typeof(to)==="string")&&!to.match(/(\/|\\)$/)){
                delete pattern.to;
                pattern.filename=to;
            }
            if(Path.extname(to).match(/^(\.(js|cjs|mjs|ts|cts|mts))$/i)){
                //Enables definitions usage inside copied js/ts files
                const {transform}=pattern;
                if(typeof(transform)==="function"){
                    pattern.transform=async (content,path)=>{
                        let result=transform(content,path);
                        if(result instanceof Promise) result=await result;
                        if(typeof(result)==="string") return injectValues(result,getDefinitions());
                        else if(typeof(result?.toString)==="function"){
                            return injectValues(result.toString(),getDefinitions());
                        }
                        else return result;
                    };
                }
                else pattern.transform=(content)=>{
                    return injectValues(content.toString(),getDefinitions());
                }
            };
            copyConfig.push(pattern);
        });
        let allDefinitions;
        const getDefinitions=()=>{
            if(!allDefinitions){
                const definePlugins=plugins.filter(it=>it instanceof webpack.DefinePlugin);
                allDefinitions=Object.assign({},...definePlugins.map(it=>it.definitions));
            }
            return allDefinitions;
        }
    }
}

const injectValues=(str,valueMap)=>{
    if(str&&valueMap){
        const keys=Object.keys(valueMap);
        if(keys.length){
            const regex=new RegExp(keys.map(key=>key.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|"),"g");
            str=str.replace(regex,(it)=>valueMap[it]);
        }
    }
    return str;
}
 