export class Player {
    gameSymbol;
    webSocket;

    constructor(symbol, ws) {
        this.gameSymbol = symbol;
        this.webSocket = ws;
    }
}
