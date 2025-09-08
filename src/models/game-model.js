import { Player } from './player-model.js';

export class Game {
    players;
    currentPlayer;
    gameBoards;
    gameIsOnGoing;

    constructor() {
        this.players = [];
        this.currentPlayer = "X";
        this.gameBoards = Array(9).fill(null); // Quadrados do "tabuleiro" do jogo.
        this.gameIsOnGoing = true;
    }

    // Método que adiciona um jogador.

    addPlayer(symbol, ws) {
        this.players.push(new Player(symbol, ws));
    }

    // Método que remove um jogador.

    removePlayer(playerIndex) {
        this.players.splice(playerIndex, 1);
    }

    // Método que reseta o jogo.

    resetGame() {
        this.currentPlayer = "X";
        this.gameBoards = Array(9).fill(null);
        this.gameIsOnGoing = true;
    }

    // Função que verifica o estado atual do jogo e decide se ele deve prosseguir.
    
    verifyGameStats(playerSymbol) {
        const victoryPossibilities = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8], // Horizontais.
            [0, 3, 6], [1, 4, 7], [2, 5, 8], // Verticais.
            [0, 4, 8], [2, 4, 6] // Diagonais.
        ];

        return victoryPossibilities.some((possibility) => {
            return possibility.every((option) => this.gameBoards[option] === playerSymbol);
        });
    }
}
