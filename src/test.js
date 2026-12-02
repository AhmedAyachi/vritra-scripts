

const Path=require("path");
const FileSystem=require("fs");
const cypress=require("cypress");
const start=require("./start");
const {Logger,getArgValue,mergeObjects,prepare,isFreePort}=require("./Subscripts");
const processDir=process.cwd();
const cypressConfigFileName="cypress.config.js";


module.exports=async function test(args,cmdops){
    const {port=50000}=cmdops||{};
    const freePort=await isFreePort(port).catch(()=>false);
    if(freePort) return prepare(args,{
        env:"test",
        isDevServer:true,port,
        withCypressConfig:true,
    }).then(options=>{
        const {env}=options;
        const config=getCypressConfig(options),{folderPath}=config;
        if(FileSystem.existsSync(folderPath)){
            const cypressConfigFileExists=FileSystem.existsSync(`${processDir}/${cypressConfigFileName}`);
            if(cypressConfigFileExists){
                Logger.log([
                    `A ${Logger.majorColor(cypressConfigFileName)} file exists.`,
                    `Please remove it or use the ${Logger.okColor("cypress")} property of the ${Logger.minorColor("vritra.config.js")} instead.`,
                ]);
                throw null;
            }
            else return start(args,{
                env:env.id,
                log:false,
                noOpen:true,
                port,
            }).then(()=>{
                const {cacheDirPath}=options;
                const cypressConfigFile=Path.resolve(cacheDirPath,cypressConfigFileName);
                config.e2e.supportFile=createCypressSupportFile(cacheDirPath,config);
                FileSystem.writeFileSync(cypressConfigFile,getCypressConfigFileContent(config));
                const withGUI=getArgValue("--gui",args);
                return (()=>{
                    const cypressOptions={
                        headless:true,
                        configFile:cypressConfigFile,
                    }
                    if(withGUI) return cypress.open(cypressOptions);
                    else {
                        const file=getArgValue("--file",args);
                        if(file) cypressOptions.spec=file;
                        return cypress.run(cypressOptions);
                    }
                })().then(results=>{
                    if(config.stopOnFail&&!withGUI){
                        if(results?.totalFailed>0){
                            process.exitCode=1;
                            Logger.log(`${Logger.brandColor("Failed:")} A test failed. Aborting remaining tests.`);
                        }
                    }
                }).catch(()=>{
                    process.exitCode=1;
                }).finally(()=>{
                    Logger.log(`Note: Tests ran in a ${Logger.majorColor(env.name)} environment.`);
                    process.exit();
                });
            });
        } else throw new Error("no such test folder: "+folderPath);
    }); else return test(args,{...cmdops,port:port+1});
};

const createCypressSupportFile=(location,config)=>{
    let supportFilePath=config.e2e.supportFile;
    if(!supportFilePath||FileSystem.existsSync(supportFilePath)){
        if(supportFilePath) supportFilePath=Path.resolve(process.cwd(),supportFilePath);
        const defaultPath=`${config.folderPath}/Setup.js`;
        if(FileSystem.existsSync(defaultPath)) supportFilePath=defaultPath;
        const defaultContent=FileSystem.readFileSync(Path.resolve(__dirname,"./Config/CypressSupportFile.js")).toString("utf8");
        const filePath=Path.resolve(location,"CypressSupportFile.js");
        FileSystem.writeFileSync(filePath,(supportFilePath?`import "${supportFilePath}";`:"")+"\n"+defaultContent);
        return filePath;
    }
    else throw new Error(`No such support file: ${supportFilePath}`);
}

const getCypressConfigFileContent=(config)=>{
    const {e2e}=config;
    return `
    module.exports={
        ...(${JSON.stringify({...config,e2e:undefined})}),
        e2e:{
            ...(${JSON.stringify(e2e)}),
            setupNodeEvents:(on,config)=>{
                const cache={};
                on("task",{
                    cache:(param)=>{
                        if(typeof(param)==="string") return cache[param]||null;
                        else if(Array.isArray(param)){
                            const [key,value]=param;
                            if(typeof(key)==="string"){
                                cache[key]=value;
                                return value;
                            }
                            else throw new Error("cach task: a setter key must be a string");
                        }
                        else throw new Error("the cache task supports either a string or an array as param");
                    },
                });
                return config;
            },
        },
    }`;
}

const getCypressConfig=({webpackConfig,cypressConfig})=>{
    const port=webpackConfig.devServer.port;
    const config=cypress.defineConfig(mergeObjects({        
        e2e:{
            video:false,
            baseUrl:`http://localhost:${port}/`,
            specPattern:`${processDir}/tst/**/*.test.js`,
            screenshotOnRunFailure:true,  
        },
    },cypressConfig));
    const {e2e}=config;
    config.folderPath=Path.resolve(processDir,e2e.specPattern.replace(/\/\*+\/[^\/]+\.js$/,""));
    return config;
}
