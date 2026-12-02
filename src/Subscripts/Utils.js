
const net=require("net");

module.exports={
    /**
     * @param key {string}
     * @param args {string[]}
     */
    getArgValue:(key,args)=>{
        const argIndex=args.findIndex(arg=>arg.startsWith(key));
        if(argIndex>=0){
            const arg=args[argIndex];
            if(arg.includes("=")) return arg.split("=").at(1);
            else return true;
        }
        else return undefined;
    },
    mergeObjects:function mergeObjects(item,value){
        if(item&&(typeof(item)==="object")){
            if(Array.isArray(item)){
                if(Array.isArray(value)) item.push(...value);
            }
            else if(value&&(typeof(value)==="object")){
                for(const key in value){
                    item[key]=mergeObjects(item[key],value[key]);
                }
            }
            return item;
        }
        else return value===undefined?item:value;
    },
    /**
     * 
     * @param {string} port
     * @returns {Promise<boolean>}
     */
    isFreePort:(port)=>new Promise((resolve,reject)=>{
        const server=net.createServer();
        server.once("error",(error)=>{
            error.portInUse=error.code==="EADDRINUSE";
            if(error.portInUse){
                error.message=`port ${port} is in use.`;
            }
            reject(error);
        });
        server.once("listening",()=>{
            server.close(error=>{
                resolve(!error);
            });
        });
        server.listen(port);
    }),
}
