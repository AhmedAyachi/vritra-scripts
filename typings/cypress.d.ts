

declare const cy:Cypress.cy&Cypress.CyEventEmitter;

declare namespace Cypress {
    interface Chainable<Subject=any> {

        /**
         * Calls cy.get or cy.find depending on the presence of a subject.
         * 
         * When selecting a class, it matches any element whose className contains that value.
         * @example 
         * cy.grab(".menu .list li#value") <=> cy.get("[class*=menu] [class*=list] li#value")
         * cy.get(".menu").grab(".list li#value") <=> cy.get(".menu").find("[class*=list] li#value")
         * cy.get(".menu").grab(".list",{withinSubject:null}) <=> cy.get(".menu").get(".list")
         * @notice A custom command defined by vritra-scripts
         */
        grab(selector:string,options?:Partial<Loggable&Timeoutable&Withinable&Shadow>):Chainable<JQuery<HTMLElement>>;

        /**
         * Waits for an element to be removed from the DOM.
         * 
         * If the Timeout/retryCount (if set) is reached, an error is thrown.
         * 
         * If no selector is passed, the command uses the previous chain subject.
         * @param selector element query selector
         * @notice A custom command defined by vritra-scripts
         * @example //The examples below are equivalent
         * cy.waitForRemoval("#element-id",{timeout:5000});
         * cy.get("#element-id").waitForRemoval({timeout:5000});
         * @notice A custom command defined by vritra-scripts
         */
        waitForRemoval(selector?:string,options?:WaitForRemovalOptions):this;
        waitForRemoval(options?:WaitForRemovalOptions):this;

        /**
         * If no selector is passed, the command uses the previous chain subject.
         * @param selector 
         * @param options 
         * @notice A custom command defined by vritra-scripts
         */
        longPress(selector?:string,options?:LongPressOptions):this;
        longPress(options?:LongPressOptions):this;

        /**
         * Cache item getter.
         * A caching task that persists data across tests, sessions and specs.
         * @param event 
         * @notice A custom task defined by vritra-scripts
         */
        task<S=unknown>(event:"cache",key:string,options?:Partial<Loggable&Timeoutable>):Chainable<S>;
        /**
         * Cache item setter.
         * A caching task that persists data across tests and sessions.
         * @param setter [key,value]
         */
        task<S=unknown>(event:"cache",setter:[string,any],options?:Partial<Loggable&Timeoutable>):Chainable<S>;
    }
    
    type WaitForRemovalOptions={
        /**
        * Minimun waiting duration in ms.
        * @default 50
        */
        delay?:number,
        /**
         * Maximum waiting duration in ms.
         * Set to null to disable.
         * @default 60000
         */
        timeout?:number,
        /**
         * Duration between retries.
         * @default 200
         */
        interval?:number,
        /**
         * @default null
         */
        retryCount?:number,
    }

    type LongPressOptions={
        /**
         * @default true
         */
        force?:boolean,
        /**
         * @default 550
         */
        duration?:number,
    }

    interface cy {}
    interface Loggable {}
    interface Timeoutable {}
    interface CyEventEmitter {}
}
