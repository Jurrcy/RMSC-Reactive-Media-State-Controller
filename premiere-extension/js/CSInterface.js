/**
 * CSInterface.js - Adobe CEP JavaScript Interface
 * Minimal version for RMSC Panel
 * 
 * This is a simplified version of Adobe's CSInterface.
 * For full functionality, download from Adobe CEP-Resources.
 */

function CSInterface() { }

/**
 * Evaluates a JavaScript script in the ExtendScript context
 */
CSInterface.prototype.evalScript = function (script, callback) {
    if (callback === null || callback === undefined) {
        callback = function (result) { };
    }
    window.__adobe_cep__.evalScript(script, callback);
};

/**
 * Returns the API version
 */
CSInterface.prototype.getApiVersion = function () {
    return JSON.parse(window.__adobe_cep__.getApiVersion());
};

/**
 * Returns host environment information
 */
CSInterface.prototype.getHostEnvironment = function () {
    return JSON.parse(window.__adobe_cep__.getHostEnvironment());
};

/**
 * Returns system path
 */
CSInterface.prototype.getSystemPath = function (pathType) {
    return window.__adobe_cep__.getSystemPath(pathType);
};

/**
 * Opens a URL in the default browser
 */
CSInterface.prototype.openURLInDefaultBrowser = function (url) {
    window.cep.util.openURLInDefaultBrowser(url);
};

/**
 * Sets script timeout
 */
CSInterface.prototype.setScriptTimeout = function (timeout) {
    return window.__adobe_cep__.setScriptTimeout(timeout);
};

/**
 * Closes this extension
 */
CSInterface.prototype.closeExtension = function () {
    window.__adobe_cep__.closeExtension();
};

/**
 * Request permission to open file dialogs
 */
CSInterface.prototype.requestOpenExtension = function (extensionId, params) {
    window.__adobe_cep__.requestOpenExtension(extensionId, params);
};

// Export for use
if (typeof module !== 'undefined') {
    module.exports = CSInterface;
}
