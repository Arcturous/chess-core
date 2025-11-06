import { Board } from "./board";
import { Piece, GameOptions, Move, PieceColor, PieceType } from "./types";

export class Game {
    private board: Board;
    private history: { state: (Piece | null)[][]; move?: Move }[] = [];
    private redoStack: { state: (Piece | null)[][]; move?: Move }[] = [];
    public vsAI: boolean;
    public aiLevel: number;

    constructor(options?: GameOptions) {
        this.board = new Board(options?.initialPosition);
        this.vsAI = options?.vsAI || false;
        this.aiLevel = options?.aiLevel || 1;
        this.saveState();
    }

    move(from: string, to: string, promotion?: PieceType): boolean {
        const piece = this.board.getPieceAt(from);
        if (!piece) return false;

        const success = this.board.movePiece(from, to, promotion);
        if (!success) return false;

        const move: Move = { from, to, piece };
        this.saveState(move);
        this.redoStack = [];
        return true;
    }

    getBoardState() {
        return this.board.getState();
    }

    loadState(state: (Piece | null)[][]) {
        this.board.loadState(state);
    }

    undo() {
        if (this.history.length > 1) {
            const last = this.history.pop()!;
            this.redoStack.push(last);
            const prev = this.history[this.history.length - 1];
            this.loadState(prev.state); // use Game.loadState
        }
    }

    redo() {
        const next = this.redoStack.pop();
        if (next) {
            this.loadState(next.state);
            this.history.push(next);
        }
    }

    isInCheck(color: PieceColor) {
        return this.board.isInCheck(color);
    }

    isCheckmate(color: PieceColor) {
        return this.board.isCheckmate(color);
    }

    private saveState(move?: Move) {
        this.history.push({ state: this.board.getState(), move });
    }
}
