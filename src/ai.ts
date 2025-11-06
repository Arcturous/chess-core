import { Game } from "./game";
import { PieceColor, PieceType, Move as MoveType } from "./types";

export interface AIMove {
    from: string;
    to: string;
    promotion?: PieceType;
}

export class AIPlayer {
    level: number;
    color: PieceColor;

    constructor(color: PieceColor = "black", level: number = 1) {
        this.level = level;
        this.color = color;
    }

    chooseMove(game: Game): AIMove | null {
        const legalMoves = this.getAllLegalMoves(game, this.color);
        if (legalMoves.length === 0) return null;

        if (this.level === 1) {
            // Easy AI: random move
            return legalMoves[Math.floor(Math.random() * legalMoves.length)];
        }

        const depth = this.level === 2 ? 2 : 3;
        let bestMove: AIMove | null = null;
        let bestScore = -Infinity;

        for (const move of legalMoves) {
            const snapshot = game.getBoardState();
            game.move(move.from, move.to, move.promotion);

            const score = -this.minimax(game, depth - 1, -Infinity, Infinity, this.getOpponentColor());
            game.loadState(snapshot); // restore original state

            if (score > bestScore) {
                bestScore = score;
                bestMove = move;
            }
        }

        return bestMove;
    }

    private minimax(game: Game, depth: number, alpha: number, beta: number, currentColor: PieceColor): number {
        if (depth === 0 || game.isCheckmate(this.color) || game.isCheckmate(this.getOpponentColor())) {
            return this.evaluate(game);
        }

        let maxEval = -Infinity;
        const moves = this.getAllLegalMoves(game, currentColor);

        for (const move of moves) {
            const snapshot = game.getBoardState();
            game.move(move.from, move.to, move.promotion);
            const evalScore = -this.minimax(game, depth - 1, -beta, -alpha, this.getOpponentColorColor(currentColor));
            game.loadState(snapshot);

            maxEval = Math.max(maxEval, evalScore);
            alpha = Math.max(alpha, evalScore);
            if (alpha >= beta) break; // alpha-beta pruning
        }

        return maxEval;
    }

    private getAllLegalMoves(game: Game, color: PieceColor): AIMove[] {
        const boardState = game.getBoardState();
        const moves: AIMove[] = [];

        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = boardState[r][c];
                if (!piece || piece.color !== color) continue;

                const from = coordsToFileRank(r, c);
                for (let tr = 0; tr < 8; tr++) {
                    for (let tc = 0; tc < 8; tc++) {
                        const to = coordsToFileRank(tr, tc);
                        const snapshot = game.getBoardState();

                        // Only move if it's legal and doesn't leave king in check
                        if (game.move(from, to)) {
                            if (!game.isInCheck(color)) {
                                moves.push({ from, to });
                            }
                            game.loadState(snapshot);
                        }
                    }
                }
            }
        }

        return moves;
    }

    private evaluate(game: Game): number {
        const board = game.getBoardState();
        const values: Record<string, number> = {
            pawn: 1,
            knight: 3,
            bishop: 3,
            rook: 5,
            queen: 9,
            king: 1000
        };

        let score = 0;
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = board[r][c];
                if (!piece) continue;
                const val = values[piece.type] || 0;
                score += piece.color === this.color ? val : -val;
            }
        }
        return score;
    }

    private getOpponentColor(): PieceColor {
        return this.color === "white" ? "black" : "white";
    }

    private getOpponentColorColor(color: PieceColor): PieceColor {
        return color === "white" ? "black" : "white";
    }
}

// Helpers
function coordsToFileRank(row: number, col: number): string {
    const file = String.fromCharCode(97 + col);
    const rank = (8 - row).toString();
    return file + rank;
}
