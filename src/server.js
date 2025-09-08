import { createServer } from 'http';
import { readFile } from 'fs';
import { join } from 'path';
import { WebSocketServer } from "ws";
import { Game } from './models/game-model.js';

// Criando um servidor HTTP.

const httpServer = createServer((request, response) => {
    readFile(join("src", "pages", "index.html"), (error, data) => {
        if (error) {
            response.writeHead(500);
            return response.end("Erro ao carregar o arquivo HTML!");
        }

        response.writeHead(200, { "content-type": "text/html" });
        return response.end(data);
    });
});

// Criando um servidor WebSocket (WS).

const webSocketServer = new WebSocketServer({ server: httpServer });

// Gerenciador do jogo (Servidor/Back-End).

const gameManager = new Game();

// Função de envio de dados aos clientes do servidor WebSocket, simultaneamente.

function broadCast(message) {
    webSocketServer.clients.forEach(client => {
        if (client.readyState === client.OPEN) {
            client.send(JSON.stringify(message));
        }
    });
}

// Função que adiciona um cliente ao servidor WebSocket.

function addWebSocketClient(client) {
    if (gameManager.players.length < 2) {
        const playerSymbol = (gameManager.players.length === 0) ? "X" : "O";

        gameManager.addPlayer(playerSymbol, client);

        client.send(JSON.stringify({ type: "gameOpen", clientGameSymbol: playerSymbol }));
    }
    else {
        gameManager.addPlayer(null, client);

        client.send(JSON.stringify({ type: "gameOpen", clientGameSymbol: null }));
    }
}

// Função que define as variáveis de estado do jogo no ambiente do cliente.

function defineGameState(client) {
    client.send(JSON.stringify({
        type: "gameState",
        gameBoards: gameManager.gameBoards,
        currentPlayer: gameManager.currentPlayer,
        gameIsOnGoing: gameManager.gameIsOnGoing
    }));
}

// Eventos do servidor WebSocket (Servidor/Back-End).

webSocketServer.on("connection", (webSocket) => {
    // Salvando o estado inicial no ambiente do cliente que acabou de entrar no jogo.

    defineGameState(webSocket);

    // Salvando o cliente que acabou de entrar no jogo.
    
    addWebSocketClient(webSocket);

    // Eventos do cliente.

    webSocket.on("close", () => {
        // Obtendo o jogador que desconectou.
        const playerIndex = gameManager.players.findIndex((player) => player.webSocket === webSocket);

        if (playerIndex !== -1) {
            // Removendo o jogador.

            gameManager.removePlayer(playerIndex);

            gameManager.resetGame();

            broadCast({
                type: "gameOver",
                gameBoards: gameManager.gameBoards,
                currentPlayer: gameManager.currentPlayer,
                gameIsOnGoing: gameManager.gameIsOnGoing,
                reason: "disconnect"
            });

            broadCast({
                type: "gameState",
                gameBoards: gameManager.gameBoards,
                currentPlayer: gameManager.currentPlayer,
                gameIsOnGoing: gameManager.gameIsOnGoing
            });
        }
    })

    webSocket.on("message", (messageEventData) => {
        const eventData = JSON.parse(messageEventData);

        if (eventData.type === "restart") {
            gameManager.resetGame();

            broadCast({
                type: "gameState",
                gameBoards: gameManager.gameBoards,
                currentPlayer: gameManager.currentPlayer,
                gameIsOnGoing: gameManager.gameIsOnGoing
            });
        }

        if (!gameManager.gameIsOnGoing) {
            return;
        }

        if (eventData.type === "play") {
            const { boardOptionIndex, sentSymbol } = eventData;

            const player = gameManager.players.find((player) => player.webSocket === webSocket);

            if (!player || player.gameSymbol !== sentSymbol) {
                return;
            }
            
            if (sentSymbol === gameManager.currentPlayer && gameManager.gameBoards[boardOptionIndex] === null) {
                gameManager.gameBoards[boardOptionIndex] = sentSymbol;

                if (gameManager.verifyGameStats(player.gameSymbol)) { // Há um vencedor.
                    broadCast({
                        type: "gameOver",
                        winner: player.gameSymbol,
                        gameBoards: gameManager.gameBoards
                    });

                    gameManager.gameIsOnGoing = false;
                    gameManager.currentPlayer = null;
                }
                else if (gameManager.gameBoards.every((board) => board !== null)) { // Empate.
                    broadCast({
                        type: "gameOver",
                        winner: null,
                        gameBoards: gameManager.gameBoards
                    });

                    gameManager.gameIsOnGoing = false;
                    gameManager.currentPlayer = null;
                }
                else { // O jogo continua.
                    gameManager.currentPlayer = (gameManager.currentPlayer === "O") ? "X" : "O";

                    broadCast({
                        type: "play",
                        boardOptionIndex,
                        sentSymbol,
                        nextPlayer: gameManager.currentPlayer
                    });
                }
            }
        }
    });
});

// Disponibilizando o servidor HTTP.

httpServer.listen(3000, () => {
    console.log("O servidor HTTP está funcionando localmente na porta 3000 (http://localhost:3000).");
});
