

/* const envData=Cypress.env();
for(const key in envData){
    globalThis[key]=envData[key];
}
["id","name"].forEach(key=>{ delete globalThis[key] }); */
const stopOnFail=Cypress.config("stopOnFail");
if(stopOnFail){
    let isStopping=false;
    beforeEach(function(){
        if(isStopping) this.skip();
    });
    afterEach(function onTestFail(){
        if(!Cypress.config("isInteractive")){
            const {currentTest}=this;
            if(currentTest&&currentTest.isFailed()){
                const maxRetryCount=currentTest._retries||0;
                const currentRetryCount=currentTest._currentRetry||0;
                if(currentRetryCount>=maxRetryCount){
                    isStopping=true;
                    Cypress.stop();
                }
            }
        }
    });
}

Cypress.Commands.add("grab",{prevSubject:"optional"},(subject,selector,options)=>{
    if(selector.includes(".")) selector=selector.split(" ").map(token=>{
        if(token.includes(".")){
            const parts=token.split(".").filter(Boolean);
            const prefix=token.startsWith(".")?"":(parts.splice(0,1)[0]||"");
            return prefix+parts.map(it=>{
                const seperator=it.match(/\[|>|#|:|~|\+/)?.index??-1;
                const exists=(seperator>=0);
                const className=exists?it.substring(0,seperator):it;
                return `[class*=${className}]`+(exists?it.substring(seperator):"");
            }).join("");
        } 
        else return token;
    }).join(" ");
    if(options&&("withinSubject" in options)) subject=options.withinSubject;    
    if(subject) return cy.wrap(subject).find(selector,options);
    else return cy.get(selector,options);
});

Cypress.Commands.add("longPress",{prevSubject:"optional"},(subject,selector,options)=>{
    const {duration=550,force=true}=options||{};
    (()=>{
        if(selector) return cy.get(selector);
        else return cy.wrap(subject[0]);
    })().as("LongPressStart").
    trigger("mousedown",{force}).
    wait(duration).
    trigger("mouseup",{force}).
    as("LongPressEnd");
});

Cypress.Commands.add("waitForRemoval",{prevSubject:"optional"},(subject,...args)=>{
    let selector=args.find(arg=>typeof(arg)==="string");
    const options=args.find(arg=>typeof(arg)==="object")||{};
    if(!selector&&subject) selector=subject.selector;
    if(selector){
        const {retryCount,timeout=60000,delay=50,interval=200}=options;
        if(delay) cy.wait(delay);
        const start=timeout&&Date.now();
        cy.window().as("waitForRemoval").then({timeout},(window)=>{
            const checkExistance=(tryIndex=0)=>new Cypress.Promise(resolve=>{
                if(!timeout||((Date.now()-start)<=timeout)){
                    const exists=Boolean(window.document.querySelector(selector));
                    if(exists){
                        if(!retryCount||(tryIndex<retryCount)){
                            setTimeout(()=>{
                                resolve(checkExistance(tryIndex+1));
                            },interval);
                        }
                        else throw `Max retry count (${retryCount}) reached`;
                    }
                    else resolve();
                }
                else throw `Timeout (${timeout+" ms"}) reached`;
            });
            return checkExistance().catch(message=>{
                message=`${message} and the element ${selector} still in the DOM`;
                return Cypress.Promise.reject(new Error(message));
            }); 
        });
    }
});
